/**
 * 英文打字引擎 —— 纯函数状态机。
 *
 * 口径全部来自 AGENTS.md §5.1,改行为先改规则:
 * - 第一个字符键才计时,页面打开不计时
 * - 连续 10 秒无输入暂停计时,暂停时长不计入 durationMs / KPS / 一致性
 * - 打错后光标继续前进并标红;严格模式不前进
 * - 退格允许,但历史提交错误永久保留(准确率按历史提交算)
 * - 大小写与标点严格匹配
 * - 超出目标长度的输入按错误按键计,光标不前进
 * - 每秒 1 个采样点;暂停段不产生采样,折线不出现空档
 *
 * 引擎不接触 DOM、不读时钟,所有时间来自事件里的 `t`。
 */

import { splitChars } from './text';
import type {
  CharStatus,
  EngineOptions,
  EngineState,
  InputEvent,
  Keystroke,
  SamplePoint,
} from './types';

/** 连续多久无输入触发暂停 */
export const IDLE_PAUSE_MS = 10_000;

/** 采样间隔:1 秒 1 点 */
export const SAMPLE_INTERVAL_MS = 1_000;

/** 创建一局引擎状态 */
export function createEngine(target: string, options: EngineOptions = {}): EngineState {
  const chars = splitChars(target);
  return {
    target,
    cursor: 0,
    status: chars.map((): CharStatus => 'idle'),
    composing: '',
    startedAt: null,
    endedAt: null,
    now: 0,
    limitMs: options.limitMs ?? null,
    strict: options.strict ?? false,
    speedDivisor: options.speedUnit === 'cpm' ? 1 : 5,
    equivalent: options.equivalent ?? null,
    keystrokes: [],
    pausedAt: null,
    pauseReason: null,
    pausedMs: 0,
    lastActivityAt: null,
    samples: [],
    lastSampleActiveMs: 0,
    consecutiveCorrect: 0,
  };
}

/** 已是否开始输入 */
export function isStarted(state: EngineState): boolean {
  return state.startedAt !== null;
}

/** 本局是否已结束 */
export function isFinished(state: EngineState): boolean {
  return state.endedAt !== null;
}

/** 本局是否正在计时(已开始、未结束、未暂停) */
export function isRunning(state: EngineState): boolean {
  return state.startedAt !== null && state.endedAt === null && state.pausedAt === null;
}

/**
 * 有效输入时长:排除已经结束的暂停与当前暂停。
 * 未开始为 0;结束后冻结在结束时刻。
 */
export function activeElapsedMs(state: EngineState, now = state.now): number {
  if (state.startedAt === null) return 0;
  const end = state.endedAt ?? state.pausedAt ?? Math.max(now, state.now);
  return Math.max(0, end - state.startedAt - state.pausedMs);
}

/** 切换严格模式。不重置进度,只影响之后的按键 */
export function setStrict(state: EngineState, strict: boolean): EngineState {
  return state.strict === strict ? state : { ...state, strict };
}

/**
 * 生成截至 activeLimit 的采样点。
 * 区间取 [上一个采样点, 边界),所以第一个字符键(activeT=0)也算进第 1 秒。
 * 暂停期间活动时间不增长,自然没有空档。
 */
function advanceSamples(state: EngineState, activeLimit: number): EngineState {
  if (state.startedAt === null) return state;

  const targetBoundary = Math.floor(activeLimit / SAMPLE_INTERVAL_MS) * SAMPLE_INTERVAL_MS;
  if (targetBoundary < state.lastSampleActiveMs + SAMPLE_INTERVAL_MS) return state;

  const newSamples: SamplePoint[] = [];
  let intervalStart = state.lastSampleActiveMs;
  let boundary = intervalStart + SAMPLE_INTERVAL_MS;

  while (boundary <= targetBoundary) {
    let netChars = 0;
    let rawChars = 0;

    for (const keystroke of state.keystrokes) {
      if (keystroke.activeT >= intervalStart && keystroke.activeT < boundary) {
        rawChars += 1;
        if (keystroke.correct) netChars += 1;
      }
    }

    let submitted = 0;
    let correct = 0;
    for (const keystroke of state.keystrokes) {
      if (keystroke.activeT < boundary) {
        submitted += 1;
        if (keystroke.correct) correct += 1;
      }
    }

    // 每秒区间:字符数 / 除数 × 60。英文按 5 字符 1 词,中文按 1 字符 1 字
    const perSecond = 60_000 / SAMPLE_INTERVAL_MS;
    newSamples.push({
      t: boundary,
      speed: (netChars * perSecond) / state.speedDivisor,
      rawSpeed: (rawChars * perSecond) / state.speedDivisor,
      accuracy: submitted > 0 ? (correct / submitted) * 100 : 100,
      kps: (rawChars * 1_000) / SAMPLE_INTERVAL_MS,
      errors: submitted - correct,
    });

    intervalStart = boundary;
    boundary += SAMPLE_INTERVAL_MS;
  }

  return {
    ...state,
    samples: [...state.samples, ...newSamples],
    lastSampleActiveMs: intervalStart,
  };
}

/** 在指定墙钟时刻暂停:先把采样补到暂停点,再记下暂停起点 */
function pauseAt(state: EngineState, wallTime: number, reason: 'idle' | 'manual'): EngineState {
  if (state.startedAt === null || state.pausedAt !== null || state.endedAt !== null) {
    return state;
  }

  const activeAtPause = Math.max(0, wallTime - state.startedAt - state.pausedMs);
  const sampled = advanceSamples(state, activeAtPause);

  return {
    ...sampled,
    now: wallTime,
    pausedAt: wallTime,
    pauseReason: reason,
  };
}

/** 恢复计时:把暂停期间从活动时间里扣掉 */
function resumeAt(state: EngineState, wallTime: number): EngineState {
  if (state.pausedAt === null) return state;

  const activeAtPause = Math.max(0, state.pausedAt - (state.startedAt ?? state.pausedAt) - state.pausedMs);
  const sampled = advanceSamples(state, activeAtPause);
  const pausedMs = state.pausedMs + Math.max(0, wallTime - state.pausedAt);

  return {
    ...sampled,
    now: wallTime,
    pausedAt: null,
    pauseReason: null,
    pausedMs,
  };
}

/** 空闲超过 10 秒则自动暂停。暂停点是「最后一次输入 + 10 秒」 */
function applyIdlePause(state: EngineState, wallTime: number): EngineState {
  if (state.startedAt === null || state.pausedAt !== null || state.endedAt !== null) {
    return state;
  }
  if (state.lastActivityAt === null) return state;
  if (wallTime - state.lastActivityAt < IDLE_PAUSE_MS) return state;

  return pauseAt(state, state.lastActivityAt + IDLE_PAUSE_MS, 'idle');
}

/**
 * 一次输入到来时:
 * - 若处于暂停,先恢复(暂停区间不计时)
 * - 若空闲已超过 10 秒但心跳没跑到,在「最后输入 + 10 秒」处补记暂停,再恢复
 */
function ensureInputActive(state: EngineState, wallTime: number): EngineState {
  if (state.startedAt === null) return state;

  if (state.pausedAt !== null) {
    return resumeAt(state, wallTime);
  }

  if (state.lastActivityAt !== null && wallTime - state.lastActivityAt >= IDLE_PAUSE_MS) {
    const paused = pauseAt(state, state.lastActivityAt + IDLE_PAUSE_MS, 'idle');
    return resumeAt(paused, wallTime);
  }

  return state;
}

/** 结束本局,并把 endedAt 落在精确的活动时间点上 */
function finishAt(state: EngineState, activeTime: number, wallTime: number): EngineState {
  const sampled = advanceSamples(state, activeTime);
  const startedAt = state.startedAt ?? wallTime;
  const endedAt = startedAt + state.pausedMs + activeTime;

  return {
    ...sampled,
    endedAt,
    now: endedAt,
    pausedAt: null,
    pauseReason: null,
  };
}

/** 提交一个字符 */
function submitChar(
  state: EngineState,
  ch: string,
  wallTime: number,
  activeTime: number,
): EngineState {
  const chars = splitChars(state.target);
  const total = chars.length;
  const overlong = state.cursor >= total;
  const expected = overlong ? '' : (chars[state.cursor] ?? '');
  const equivalent = state.strict ? null : state.equivalent;
  const correct =
    expected.length > 0 &&
    (ch === expected || (equivalent !== null && equivalent(expected, ch)));

  const keystroke: Keystroke = {
    t: wallTime,
    activeT: activeTime,
    index: Math.min(state.cursor, total),
    expected,
    actual: ch,
    correct,
  };

  const status = state.status.slice() as CharStatus[];
  let cursor = state.cursor;

  if (!overlong) {
    if (correct) {
      // 之前在这个位置打错过,现在改对 -> fixed(展示为绿,但历史错误仍计入准确率)
      status[cursor] = status[cursor] === 'wrong' ? 'fixed' : 'correct';
      cursor += 1;
    } else {
      status[cursor] = 'wrong';
      if (!state.strict) cursor += 1;
    }
  }

  const next: EngineState = {
    ...state,
    cursor,
    status,
    keystrokes: [...state.keystrokes, keystroke],
    lastActivityAt: wallTime,
    consecutiveCorrect: correct ? state.consecutiveCorrect + 1 : 0,
  };

  // 单词 / 短文模式:打满目标即结束。限时模式允许继续敲(超出部分按错误计),
  // 等活动时间走完由 tick 结束。
  if (next.limitMs === null && cursor >= total) {
    return finishAt(next, activeTime, wallTime);
  }

  return next;
}

/** 提交一段文本(中文输入法一次上屏多个字时用),逐字符计分 */
function submitText(state: EngineState, text: string, wallTime: number): EngineState {
  if (text.length === 0) return state;

  let current = ensureInputActive(state, wallTime);
  const activeTime = activeElapsedMs(current, wallTime);
  current = advanceSamples(current, activeTime);

  for (const ch of splitChars(text)) {
    current = submitChar(current, ch, wallTime, activeElapsedMs(current, wallTime));
    if (current.endedAt !== null) break;
  }

  return current;
}

/** 退格:回退一格并清掉显示状态;历史提交不动 */
function backspace(state: EngineState, wallTime: number): EngineState {
  const status = state.status.slice() as CharStatus[];

  // 严格模式下当前格标红但光标没前进,退格只清掉这个红标
  if (state.cursor < status.length && status[state.cursor] === 'wrong') {
    status[state.cursor] = 'idle';
    return {
      ...state,
      status,
      lastActivityAt: wallTime,
      consecutiveCorrect: 0,
    };
  }

  if (state.cursor === 0) {
    return { ...state, lastActivityAt: wallTime, consecutiveCorrect: 0 };
  }

  const cursor = state.cursor - 1;
  if (status[cursor] !== 'idle') {
    status[cursor] = 'idle';
  }

  return {
    ...state,
    cursor,
    status,
    lastActivityAt: wallTime,
    consecutiveCorrect: 0,
  };
}

/**
 * 状态机唯一入口。
 * 已结束的局忽略一切后续输入;未开始的局只有字符/上屏能启动计时。
 */
export function applyEvent(state: EngineState, event: InputEvent): EngineState {
  if (state.endedAt !== null) return state;

  const wallTime = Math.max(event.t, state.now);
  let next: EngineState = { ...state, now: wallTime };

  if (next.startedAt === null) {
    const startsTimer =
      event.type === 'char' || (event.type === 'commit' && event.text.length > 0);
    if (!startsTimer) return next;

    next = { ...next, startedAt: wallTime, lastActivityAt: wallTime };
  }

  // 限时先结算,超时之后到来的按键不再计入
  if (next.limitMs !== null && activeElapsedMs(next, wallTime) >= next.limitMs) {
    return finishAt(next, next.limitMs, wallTime);
  }

  switch (event.type) {
    case 'tick': {
      const active = applyIdlePause(next, wallTime);
      if (active.pausedAt !== null) return active;
      return advanceSamples(active, activeElapsedMs(active, wallTime));
    }
    case 'pause': {
      if (next.pausedAt !== null) {
        return { ...next, pauseReason: event.reason };
      }
      return pauseAt(next, wallTime, event.reason);
    }
    case 'resume': {
      return next.pausedAt === null ? next : resumeAt(next, wallTime);
    }
    case 'backspace': {
      let current = ensureInputActive(next, wallTime);
      current = advanceSamples(current, activeElapsedMs(current, wallTime));
      return backspace(current, wallTime);
    }
    case 'char': {
      const chars = splitChars(event.ch);
      if (chars.length !== 1) return next;
      return submitText(next, event.ch, wallTime);
    }
    case 'commit': {
      return submitText(next, event.text, wallTime);
    }
  }
}

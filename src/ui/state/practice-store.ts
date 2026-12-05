import { create } from 'zustand';

import { EN_ALL_WORDS } from '../../content';
import {
  activeElapsedMs,
  applyEvent,
  createEngine,
  isRunning,
  setStrict as withStrict,
} from '../../core/engine';
import { buildEndlessTarget, buildLevelTarget, getLevel, LEVELS } from '../../core/levels';
import { computeMetrics } from '../../core/metrics';
import { computeRating } from '../../core/rating';
import { buildSession } from '../../core/session';
import type {
  EngineState,
  InputEvent,
  PauseReason,
  PracticeConfig,
  PracticeRun,
  StarRating,
} from '../../core/types';
import { readPracticeConfig, writePracticeConfig } from '../../storage/prefs';
import { saveSession } from '../../storage/sessions';

/**
 * 练习状态。
 *
 * M1.1 起一局的来源是「关卡」或「无尽」,不再有单词/限时档位。
 * 状态留在 Zustand 里:去设置页会卸载 PracticePage,回来这一局不丢。
 * M2 起一局结束会自动存进 IndexedDB;关卡星级可从历史记录回填。
 */

interface BuiltRun {
  readonly run: PracticeRun;
  readonly target: string;
  readonly title: string;
  readonly engine: EngineState;
}

/** 按关卡 / 无尽生成一局 */
function createRun(run: PracticeRun, config: PracticeConfig): BuiltRun {
  let target: string;
  let title: string;

  if (run.kind === 'level') {
    target = buildLevelTarget(run.level, EN_ALL_WORDS);
    title = `第 ${run.level.id} 关`;
  } else {
    target = buildEndlessTarget(EN_ALL_WORDS, Math.random);
    title = '无尽模式';
  }

  return {
    run,
    target,
    title,
    engine: createEngine(target, {
      strict: config.strict,
      limitMs: null,
    }),
  };
}

function defaultRun(): PracticeRun {
  const level = LEVELS[0];
  if (!level) throw new Error('关卡定义为空,检查 core/levels.ts');
  return { kind: 'level', level };
}

interface PracticeStore {
  readonly config: PracticeConfig;
  /** 每重开一局 +1,用来重播文本淡入动画 */
  readonly sessionId: number;
  readonly run: PracticeRun;
  readonly target: string;
  readonly targetTitle: string;
  readonly engine: EngineState;
  readonly resultVisible: boolean;
  /** 打字页底部的半身角色是否显示;只存在于本次会话 */
  readonly companionVisible: boolean;
  /** 本次会话内拿到的关卡星级,按 levelId 索引;M2 起会从历史回填 */
  readonly levelStars: Readonly<Record<number, StarRating>>;
  readonly toast: string | null;
  readonly toastNonce: number;

  readonly startLevel: (levelId: number) => void;
  readonly startEndless: () => void;
  /** 重开当前文本(同一段),Tab 与工具栏都用它 */
  readonly restart: (now: number) => void;
  /** 无尽模式换一组新文本 */
  readonly nextEndless: () => void;
  readonly dispatch: (event: InputEvent) => void;
  readonly tick: (now: number) => void;
  readonly pause: (now: number, reason: PauseReason) => void;
  readonly setStrict: (strict: boolean) => void;
  readonly recordLevelStars: (levelId: number, stars: StarRating) => void;
  /** 从历史记录回填每关最高星级,不覆盖本次会话里更高的星 */
  readonly hydrateLevelStars: (stars: Readonly<Record<number, StarRating>>) => void;
  /** 等本局存档落库;结果页打开前用它避免读到旧数据 */
  readonly awaitPendingSave: () => Promise<void>;
  readonly toggleCompanion: () => void;
  readonly dismissResult: () => void;
  readonly showToast: (message: string) => void;
}

let toastTimer: number | null = null;
/** 正在写入 IndexedDB 的那一局;结果页读历史前先等它 */
let pendingSave: Promise<void> | null = null;
/**
 * 本局第一个字符键按下的墙钟时间。
 * 引擎内部的 startedAt 是 performance.now,不能直接当历史记录时间。
 */
let runStartedAt: number | null = null;

/** 生成记录 id。浏览器支持 randomUUID 时优先用它 */
function createSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function clearToastLater(): void {
  if (toastTimer !== null) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    usePracticeStore.setState({ toast: null });
    toastTimer = null;
  }, 1_800);
}

const initialConfig = readPracticeConfig();
const initialSession = createRun(defaultRun(), initialConfig);

export const usePracticeStore = create<PracticeStore>((set, get) => {
  /**
   * 本局刚刚结束:计算指标与评级,组装 Session 并异步落库。
   * 保存失败只提示一次,不阻塞结算层;结果页读历史前会等这个 Promise。
   */
  const persistFinishedRun = (engine: EngineState): void => {
    const state = get();
    const metrics = computeMetrics(engine);
    const levelIndex = state.run.kind === 'level' ? state.run.level.id : null;
    const rating = computeRating({
      speed: metrics.netWpm,
      accuracy: metrics.accuracy,
      durationMs: metrics.durationMs,
      levelIndex,
    });

    const endedAt = Date.now();
    const startedAt = runStartedAt ?? endedAt - metrics.durationMs;

    const session = buildSession({
      id: createSessionId(),
      engine,
      metrics,
      rating,
      run: state.run,
      language: 'en',
      startedAt,
      endedAt,
    });

    pendingSave = saveSession(session)
      .catch((error: unknown) => {
        console.error('保存练习记录失败', error);
        get().showToast('成绩保存失败，请检查浏览器存储权限');
      })
      .finally(() => {
        pendingSave = null;
      });
  };

  /** 写引擎状态,并在本局刚刚结束时打开结算层 + 存档 */
  const commitEngine = (engine: EngineState): void => {
    if (engine === get().engine) return;
    const justFinished = get().engine.endedAt === null && engine.endedAt !== null;
    set(justFinished ? { engine, resultVisible: true } : { engine });

    if (justFinished) {
      persistFinishedRun(engine);
    }
  };

  return {
    config: initialConfig,
    sessionId: 1,
    run: initialSession.run,
    target: initialSession.target,
    targetTitle: initialSession.title,
    engine: initialSession.engine,
    resultVisible: false,
    companionVisible: true,
    levelStars: {},
    toast: null,
    toastNonce: 0,

    startLevel: (levelId) => {
      const level = getLevel(levelId);
      if (!level) return;
      const state = get();
      const built = createRun({ kind: 'level', level }, state.config);
      runStartedAt = null;
      set({
        run: built.run,
        target: built.target,
        targetTitle: built.title,
        engine: built.engine,
        sessionId: state.sessionId + 1,
        resultVisible: false,
      });
    },

    startEndless: () => {
      const state = get();
      const built = createRun({ kind: 'endless' }, state.config);
      runStartedAt = null;
      set({
        run: built.run,
        target: built.target,
        targetTitle: built.title,
        engine: built.engine,
        sessionId: state.sessionId + 1,
        resultVisible: false,
      });
    },

    restart: (now) => {
      const state = get();
      const duration = activeElapsedMs(state.engine, now);

      runStartedAt = null;
      set({
        engine: createEngine(state.target, {
          strict: state.config.strict,
          limitMs: null,
        }),
        sessionId: state.sessionId + 1,
        resultVisible: false,
      });

      // §9.5:本局超过 5 秒才提示,免得高频操作一直闪
      if (duration > 5_000) get().showToast('已重新开始');
    },

    nextEndless: () => {
      const state = get();
      if (state.run.kind !== 'endless') return;
      const built = createRun({ kind: 'endless' }, state.config);
      runStartedAt = null;
      set({
        run: built.run,
        target: built.target,
        targetTitle: built.title,
        engine: built.engine,
        sessionId: state.sessionId + 1,
        resultVisible: false,
      });
    },

    dispatch: (event) => {
      const state = get();

      // 第一个字符键按下时记墙钟时间,历史列表用它显示日期
      if (event.type === 'char' && state.engine.startedAt === null && runStartedAt === null) {
        runStartedAt = Date.now();
      }

      commitEngine(applyEvent(state.engine, event));
    },

    tick: (now) => {
      const state = get();
      if (!isRunning(state.engine)) return;
      commitEngine(applyEvent(state.engine, { type: 'tick', t: now }));
    },

    pause: (now, reason) => {
      const state = get();
      if (
        state.engine.startedAt === null ||
        state.engine.endedAt !== null ||
        state.engine.pausedAt !== null
      ) {
        return;
      }
      set({ engine: applyEvent(state.engine, { type: 'pause', t: now, reason }) });
    },

    setStrict: (strict) => {
      const state = get();
      if (state.config.strict === strict) return;

      const config: PracticeConfig = { ...state.config, strict };
      writePracticeConfig(config);
      set({
        config,
        engine: withStrict(state.engine, strict),
      });
    },

    recordLevelStars: (levelId, stars) => {
      const state = get();
      const previous = state.levelStars[levelId] ?? 0;
      if (stars <= previous) return;
      set({
        levelStars: {
          ...state.levelStars,
          [levelId]: stars,
        },
      });
    },

    hydrateLevelStars: (stars) => {
      const merged: Record<number, StarRating> = { ...get().levelStars };
      for (const [rawId, value] of Object.entries(stars)) {
        const levelId = Number(rawId);
        if (!Number.isInteger(levelId) || levelId <= 0) continue;
        if (value > (merged[levelId] ?? 0)) {
          merged[levelId] = value;
        }
      }
      set({ levelStars: merged });
    },

    awaitPendingSave: async () => {
      const pending = pendingSave;
      if (pending !== null) await pending;
    },

    toggleCompanion: () => {
      set({ companionVisible: !get().companionVisible });
    },

    dismissResult: () => {
      set({ resultVisible: false });
    },

    showToast: (message) => {
      set({ toast: message, toastNonce: get().toastNonce + 1 });
      clearToastLater();
    },
  };
});

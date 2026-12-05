import { describe, expect, it } from 'vitest';

import {
  activeElapsedMs,
  applyEvent,
  createEngine,
  isFinished,
  isRunning,
  setStrict,
  IDLE_PAUSE_MS,
} from './engine';
import type { EngineState } from './types';

/** 连续输入一串字符,每个字符用同一个时间戳 */
function typeText(state: EngineState, text: string, t: number): EngineState {
  let next = state;
  for (const ch of text) {
    next = applyEvent(next, { type: 'char', ch, t });
  }
  return next;
}

describe('createEngine', () => {
  it('生成与目标等长的 idle 状态,且未开始计时', () => {
    const engine = createEngine('hello');
    expect(engine.target).toBe('hello');
    expect(engine.status).toEqual(['idle', 'idle', 'idle', 'idle', 'idle']);
    expect(engine.cursor).toBe(0);
    expect(engine.startedAt).toBeNull();
    expect(engine.endedAt).toBeNull();
    expect(isRunning(engine)).toBe(false);
  });

  it('页面打开后的 tick 不启动计时', () => {
    const engine = applyEvent(createEngine('hello'), { type: 'tick', t: 5_000 });
    expect(engine.startedAt).toBeNull();
    expect(activeElapsedMs(engine)).toBe(0);
  });
});

describe('字符判定', () => {
  it('第一个字符键才开始计时', () => {
    const engine = applyEvent(createEngine('hello'), { type: 'char', ch: 'h', t: 1_000 });
    expect(engine.startedAt).toBe(1_000);
    expect(engine.status[0]).toBe('correct');
    expect(engine.cursor).toBe(1);
  });

  it('打错后光标继续前进并标红(默认非严格模式)', () => {
    const engine = applyEvent(createEngine('abc'), { type: 'char', ch: 'x', t: 0 });
    expect(engine.status[0]).toBe('wrong');
    expect(engine.cursor).toBe(1);
  });

  it('严格模式下打错不前进,下一次改对后标记为 fixed', () => {
    let engine = createEngine('abc', { strict: true });
    engine = applyEvent(engine, { type: 'char', ch: 'x', t: 0 });
    expect(engine.cursor).toBe(0);
    expect(engine.status[0]).toBe('wrong');

    engine = applyEvent(engine, { type: 'char', ch: 'a', t: 100 });
    expect(engine.cursor).toBe(1);
    expect(engine.status[0]).toBe('fixed');
  });

  it('严格模式下退格先清掉当前格的红标', () => {
    let engine = createEngine('abc', { strict: true });
    engine = applyEvent(engine, { type: 'char', ch: 'x', t: 0 });
    engine = applyEvent(engine, { type: 'backspace', t: 100 });
    expect(engine.cursor).toBe(0);
    expect(engine.status[0]).toBe('idle');
  });

  it('英文首字母大写打错算错', () => {
    const engine = applyEvent(createEngine('Hello'), { type: 'char', ch: 'h', t: 0 });
    expect(engine.status[0]).toBe('wrong');
    expect(engine.keystrokes[0]?.correct).toBe(false);
  });

  it('标点严格匹配', () => {
    const engine = applyEvent(createEngine('a,b'), { type: 'char', ch: 'a', t: 0 });
    const wrong = applyEvent(engine, { type: 'char', ch: '.', t: 1 });
    expect(wrong.status[1]).toBe('wrong');
  });

  it('一次上屏多个字按字符逐个计分(M3 预留)', () => {
    const engine = applyEvent(createEngine('你好世界'), {
      type: 'commit',
      text: '你号',
      t: 0,
    });
    expect(engine.cursor).toBe(2);
    expect(engine.status[0]).toBe('correct');
    expect(engine.status[1]).toBe('wrong');
    expect(engine.keystrokes).toHaveLength(2);
  });

  it('超过目标长度按错误键计,光标不动(限时模式)', () => {
    let engine = createEngine('ab', { limitMs: 15_000 });
    engine = typeText(engine, 'ab', 0);
    expect(engine.cursor).toBe(2);

    engine = applyEvent(engine, { type: 'char', ch: 'x', t: 100 });
    expect(engine.cursor).toBe(2);
    expect(engine.keystrokes).toHaveLength(3);
    expect(engine.keystrokes[2]?.correct).toBe(false);
    expect(engine.keystrokes[2]?.expected).toBe('');
  });
});

describe('完成与计时', () => {
  it('单词模式打满目标即结束,后续输入被忽略', () => {
    let engine = createEngine('ab');
    engine = typeText(engine, 'a', 0);
    expect(isFinished(engine)).toBe(false);
    engine = typeText(engine, 'b', 1_000);
    expect(isFinished(engine)).toBe(true);
    expect(engine.endedAt).toBe(1_000);
    expect(activeElapsedMs(engine)).toBe(1_000);

    const after = applyEvent(engine, { type: 'char', ch: 'x', t: 2_000 });
    expect(after).toBe(engine);
  });

  it('限时模式到点结束,结束时间为精确上限', () => {
    let engine = createEngine('a'.repeat(100), { limitMs: 15_000 });
    engine = typeText(engine, 'a', 1_000);
    engine = applyEvent(engine, { type: 'tick', t: 16_000 });

    expect(isFinished(engine)).toBe(true);
    expect(engine.endedAt).toBe(16_000);
    expect(activeElapsedMs(engine)).toBe(15_000);
    expect(engine.samples.map((sample) => sample.t)).toEqual([
      1_000, 2_000, 3_000, 4_000, 5_000, 6_000, 7_000, 8_000, 9_000, 10_000, 11_000, 12_000,
      13_000, 14_000, 15_000,
    ]);
  });

  it('超时之后到来的按键不再计入', () => {
    let engine = createEngine('a'.repeat(100), { limitMs: 1_000 });
    engine = typeText(engine, 'a', 0);
    engine = applyEvent(engine, { type: 'tick', t: 5_000 });
    const cursor = engine.cursor;
    engine = applyEvent(engine, { type: 'char', ch: 'a', t: 6_000 });
    expect(engine.cursor).toBe(cursor);
    expect(engine.keystrokes).toHaveLength(1);
  });
});

describe('空闲暂停(§5.1)', () => {
  it('连续 10 秒无输入暂停,再次输入恢复,暂停时长不计入成绩', () => {
    let engine = createEngine('abcdefghij');
    engine = typeText(engine, 'a', 1_000);

    // 还没到 10 秒
    engine = applyEvent(engine, { type: 'tick', t: 10_999 });
    expect(engine.pausedAt).toBeNull();

    engine = applyEvent(engine, { type: 'tick', t: 11_000 });
    expect(engine.pausedAt).toBe(11_000);
    expect(engine.pauseReason).toBe('idle');
    expect(activeElapsedMs(engine)).toBe(10_000);

    // 墙钟过了 20 秒,但暂停的 10 秒不计
    engine = typeText(engine, 'b', 21_000);
    expect(engine.pausedAt).toBeNull();
    expect(activeElapsedMs(engine)).toBe(10_000);

    engine = typeText(engine, 'cdefghij', 21_000);
    expect(isFinished(engine)).toBe(true);
    expect(activeElapsedMs(engine)).toBe(10_000);
  });

  it('心跳没跑到时,下一次输入按「最后输入 + 10 秒」补记暂停', () => {
    let engine = createEngine('ab');
    engine = typeText(engine, 'a', 0);

    // 20 秒后才有下一次输入
    engine = typeText(engine, 'b', 20_000);
    expect(isFinished(engine)).toBe(true);
    // 活动时间 = 0 到 10 秒;10 到 20 秒是暂停
    expect(activeElapsedMs(engine)).toBe(10_000);
  });

  it('手动暂停同样不计时', () => {
    let engine = createEngine('ab');
    engine = typeText(engine, 'a', 0);
    engine = applyEvent(engine, { type: 'pause', t: 1_000, reason: 'manual' });
    expect(engine.pauseReason).toBe('manual');
    expect(activeElapsedMs(engine)).toBe(1_000);

    engine = typeText(engine, 'b', 21_000);
    expect(isFinished(engine)).toBe(true);
    expect(activeElapsedMs(engine)).toBe(1_000);
  });

  it('未开始时暂停事件被忽略', () => {
    const engine = applyEvent(createEngine('abc'), {
      type: 'pause',
      t: 1_000,
      reason: 'manual',
    });
    expect(engine.pausedAt).toBeNull();
    expect(engine.startedAt).toBeNull();
  });

  it('IDLE_PAUSE_MS 是规则里的 10 秒', () => {
    expect(IDLE_PAUSE_MS).toBe(10_000);
  });
});

describe('每秒采样(§8.2)', () => {
  it('1 秒 1 点:第一秒 5 个正确字符 => 60 WPM / 5 KPS', () => {
    let engine = createEngine('abcdefghij');
    engine = typeText(engine, 'abcde', 0);
    engine = applyEvent(engine, { type: 'tick', t: 1_000 });

    expect(engine.samples).toHaveLength(1);
    const sample = engine.samples[0];
    expect(sample?.t).toBe(1_000);
    expect(sample?.speed).toBe(60);
    expect(sample?.rawSpeed).toBe(60);
    expect(sample?.kps).toBe(5);
    expect(sample?.accuracy).toBe(100);
    expect(sample?.errors).toBe(0);
  });

  it('暂停不产生采样点,恢复后按活动时间接着排', () => {
    let engine = createEngine('abcdefghij');
    engine = typeText(engine, 'a', 0);
    engine = applyEvent(engine, { type: 'tick', t: 1_000 });
    engine = applyEvent(engine, { type: 'pause', t: 1_500, reason: 'manual' });

    // 暂停期间心跳不采样
    engine = applyEvent(engine, { type: 'tick', t: 5_000 });
    expect(engine.samples).toHaveLength(1);

    // 恢复后活动时间从 1.5 秒继续
    engine = typeText(engine, 'b', 5_500);
    engine = applyEvent(engine, { type: 'tick', t: 6_500 });
    expect(engine.samples.map((sample) => sample.t)).toEqual([1_000, 2_000]);
  });

  it('采样点准确率按历史提交累计', () => {
    let engine = createEngine('abcdefghij');
    engine = typeText(engine, 'abx', 0);
    engine = applyEvent(engine, { type: 'tick', t: 1_000 });

    const sample = engine.samples[0];
    expect(sample?.speed).toBe(24); // 2 个正确 * 12
    expect(sample?.rawSpeed).toBe(36); // 3 个提交 * 12
    expect(sample?.accuracy).toBeCloseTo(66.6667, 3);
    expect(sample?.errors).toBe(1);
  });
});

describe('setStrict', () => {
  it('只改严格模式,不动进度', () => {
    let engine = createEngine('abc');
    engine = typeText(engine, 'a', 0);
    const next = setStrict(engine, true);
    expect(next.strict).toBe(true);
    expect(next.cursor).toBe(1);
    expect(next.status).toEqual(engine.status);
  });
});

describe('中文标点等价(§7.1)', () => {
  const equivalent = (expected: string, actual: string): boolean =>
    expected === '，' ? actual === ',' : expected === actual;

  it('非严格模式下「，」与「,」视为同一个字符', () => {
    let engine = createEngine('你，好', { equivalent });
    engine = applyEvent(engine, { type: 'commit', text: '你', t: 0 });
    engine = applyEvent(engine, { type: 'char', ch: ',', t: 100 });
    expect(engine.status[1]).toBe('correct');
    expect(engine.keystrokes[1]?.correct).toBe(true);
  });

  it('严格模式逐字节比较,不接受半角标点', () => {
    let engine = createEngine('你，好', { equivalent, strict: true });
    engine = applyEvent(engine, { type: 'commit', text: '你', t: 0 });
    engine = applyEvent(engine, { type: 'char', ch: ',', t: 100 });
    expect(engine.status[1]).toBe('wrong');
    expect(engine.keystrokes[1]?.correct).toBe(false);
  });

  it('汉字不会因为等价函数被放行', () => {
    let engine = createEngine('你好', { equivalent });
    engine = applyEvent(engine, { type: 'char', ch: 'n', t: 0 });
    expect(engine.status[0]).toBe('wrong');
  });
});

describe('Keystroke.index', () => {
  it('记录每次提交对应的目标下标', () => {
    let engine = createEngine('abc');
    engine = typeText(engine, 'a', 0);
    engine = typeText(engine, 'x', 100);
    engine = applyEvent(engine, { type: 'backspace', t: 200 });
    engine = typeText(engine, 'b', 300);

    expect(engine.keystrokes.map((keystroke) => keystroke.index)).toEqual([0, 1, 1]);
  });

  it('超长输入的 index 等于目标长度', () => {
    let engine = createEngine('ab', { limitMs: 15_000 });
    engine = typeText(engine, 'abx', 0);
    expect(engine.keystrokes[2]?.index).toBe(2);
  });
});

describe('中文采样按字(cpm)', () => {
  it('每秒 4 个字 => 240 字/分,而不是除以 5', () => {
    let engine = createEngine('你好世界', { limitMs: 15_000, speedUnit: 'cpm' });
    engine = applyEvent(engine, { type: 'commit', text: '你好世界', t: 0 });
    engine = applyEvent(engine, { type: 'tick', t: 1_000 });

    const sample = engine.samples[0];
    expect(sample?.speed).toBe(240);
    expect(sample?.rawSpeed).toBe(240);
    expect(sample?.kps).toBe(4);
  });
});

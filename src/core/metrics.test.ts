import { describe, expect, it } from 'vitest';

import { applyEvent, createEngine } from './engine';
import { computeConsistency, computeMetrics, CONSISTENCY_MIN_SAMPLES } from './metrics';
import { annotateChinese, buildZhTarget } from './zh';
import type { EngineState, SamplePoint } from './types';

function typeText(state: EngineState, text: string, t: number): EngineState {
  let next = state;
  for (const ch of text) {
    next = applyEvent(next, { type: 'char', ch, t });
  }
  return next;
}

/** 构造一致性测试用的采样点,只关心 speed */
function samplesWithSpeeds(speeds: readonly number[]): SamplePoint[] {
  return speeds.map((speed, index) => ({
    t: (index + 1) * 1_000,
    speed,
    rawSpeed: speed,
    accuracy: 100,
    kps: 0,
    errors: 0,
  }));
}

describe('computeMetrics 基础口径', () => {
  it('5 个字符用 4 秒:净/原始 WPM 15,KPS 1.25', () => {
    let engine = createEngine('hello');
    const times = [0, 1_000, 2_000, 3_000, 4_000];
    'hello'.split('').forEach((ch, index) => {
      engine = typeText(engine, ch, times[index] ?? 0);
    });

    const metrics = computeMetrics(engine);
    expect(metrics.durationMs).toBe(4_000);
    expect(metrics.correctChars).toBe(5);
    expect(metrics.submittedChars).toBe(5);
    expect(metrics.netWpm).toBeCloseTo(15, 6);
    expect(metrics.rawWpm).toBeCloseTo(15, 6);
    expect(metrics.accuracy).toBe(100);
    expect(metrics.kps).toBeCloseTo(1.25, 6);
    expect(metrics.consistency).toBeNull();
  });

  it('退格改正后:净 WPM 用最终文本,原始 WPM 与准确率保留历史错误', () => {
    let engine = createEngine('abcd');
    engine = typeText(engine, 'a', 0);
    engine = typeText(engine, 'x', 1_000);
    engine = applyEvent(engine, { type: 'backspace', t: 2_000 });
    engine = typeText(engine, 'b', 3_000);
    engine = typeText(engine, 'c', 4_000);
    engine = typeText(engine, 'd', 5_000);

    const metrics = computeMetrics(engine);
    expect(metrics.durationMs).toBe(5_000);
    expect(metrics.correctChars).toBe(4);
    expect(metrics.submittedChars).toBe(5); // a x b c d
    expect(metrics.correctSubmissions).toBe(4);
    expect(metrics.errors).toBe(1);
    expect(metrics.netWpm).toBeCloseTo(9.6, 6);
    expect(metrics.rawWpm).toBeCloseTo(12, 6);
    expect(metrics.accuracy).toBeCloseTo(80, 6);
    expect(metrics.kps).toBeCloseTo(1, 6); // 5 次提交 / 5 秒;退格不算
  });

  it('未打满时只用已输入的正确字符算净 WPM', () => {
    let engine = createEngine('abcdef');
    engine = typeText(engine, 'ab', 0);
    // 2 秒时统计
    engine = applyEvent(engine, { type: 'tick', t: 2_000 });

    const metrics = computeMetrics(engine);
    expect(metrics.correctChars).toBe(2);
    expect(metrics.typedChars).toBe(2);
    expect(metrics.netWpm).toBeCloseTo(12, 6); // 2/5 / (2/60)
  });

  it('空闲暂停时长不计入 durationMs 与 KPS', () => {
    let engine = createEngine('abcdefghij');
    engine = typeText(engine, 'a', 0);
    engine = applyEvent(engine, { type: 'tick', t: 11_000 });
    engine = typeText(engine, 'b', 21_000);

    const metrics = computeMetrics(engine);
    expect(metrics.durationMs).toBe(10_000);
    expect(metrics.kps).toBeCloseTo(0.2, 6); // 2 次提交 / 10 秒
    expect(metrics.netWpm).toBeCloseTo(2.4, 6);
  });

  it('超长输入按错误提交计,但不算正确字符', () => {
    let engine = createEngine('ab', { limitMs: 15_000 });
    engine = typeText(engine, 'ab', 0);
    engine = typeText(engine, 'x', 100);
    engine = applyEvent(engine, { type: 'tick', t: 15_000 });

    const metrics = computeMetrics(engine);
    expect(metrics.correctChars).toBe(2);
    expect(metrics.submittedChars).toBe(3);
    expect(metrics.accuracy).toBeCloseTo(66.6667, 3);
    expect(metrics.netWpm).toBeCloseTo(1.6, 6);
    expect(metrics.rawWpm).toBeCloseTo(2.4, 6);
  });
});

describe('中文指标(§8 中文按字/分)', () => {
  const annotated = annotateChinese('你好，世界', 'nǐ hǎo shì jiè');
  const hanzi = buildZhTarget(annotated, 'hanzi');
  const pinyin = buildZhTarget(annotated, 'pinyin');

  it('汉字模式:上屏 2 个字 / 4 秒 = 30 字/分,标点不进分母', () => {
    let engine = createEngine(hanzi.target);
    engine = applyEvent(engine, { type: 'commit', text: '你好', t: 0 });
    engine = applyEvent(engine, { type: 'tick', t: 4_000 });

    const metrics = computeMetrics(engine, { language: 'zh', units: hanzi.units });
    expect(metrics.durationMs).toBe(4_000);
    expect(metrics.correctChars).toBe(2);
    expect(metrics.typedChars).toBe(2);
    expect(metrics.submittedChars).toBe(2);
    expect(metrics.submittedUnits).toBe(2);
    expect(metrics.netWpm).toBeCloseTo(30, 6);
    expect(metrics.rawWpm).toBeCloseTo(30, 6);
    expect(metrics.accuracy).toBe(100);
    expect(metrics.kps).toBeCloseTo(0.5, 6);
  });

  it('拼音模式:一个音节算一个字,字母只进准确率与 KPS', () => {
    let engine = createEngine(pinyin.target, { speedUnit: 'cpm' });
    engine = typeText(engine, 'nihao', 0);
    engine = applyEvent(engine, { type: 'tick', t: 4_000 });

    const metrics = computeMetrics(engine, { language: 'zh', units: pinyin.units });
    expect(metrics.correctChars).toBe(2);
    expect(metrics.submittedChars).toBe(5);
    expect(metrics.submittedUnits).toBe(2);
    expect(metrics.netWpm).toBeCloseTo(30, 6);
    expect(metrics.rawWpm).toBeCloseTo(30, 6);
    expect(metrics.accuracy).toBe(100);
    expect(metrics.kps).toBeCloseTo(1.25, 6);
  });

  it('标点不算「字」:提交 2 字 + 1 个标点,分母仍是 2 字', () => {
    let engine = createEngine(hanzi.target);
    engine = applyEvent(engine, { type: 'commit', text: '你好', t: 0 });
    engine = applyEvent(engine, { type: 'commit', text: '，', t: 100 });
    engine = applyEvent(engine, { type: 'tick', t: 4_000 });

    const metrics = computeMetrics(engine, { language: 'zh', units: hanzi.units });
    expect(metrics.correctChars).toBe(2);
    expect(metrics.typedChars).toBe(2);
    expect(metrics.submittedChars).toBe(3);
    expect(metrics.submittedUnits).toBe(2);
    expect(metrics.netWpm).toBeCloseTo(30, 6);
    expect(metrics.rawWpm).toBeCloseTo(30, 6);
  });

  it('拼音打错字母时整字不算正确,历史提交仍计数', () => {
    let engine = createEngine(pinyin.target);
    engine = typeText(engine, 'nix', 0); // 你 对,好 错
    engine = applyEvent(engine, { type: 'tick', t: 4_000 });

    const metrics = computeMetrics(engine, { language: 'zh', units: pinyin.units });
    expect(metrics.correctChars).toBe(1);
    expect(metrics.submittedChars).toBe(3);
    expect(metrics.submittedUnits).toBe(2);
    expect(metrics.netWpm).toBeCloseTo(15, 6);
    expect(metrics.rawWpm).toBeCloseTo(30, 6);
    expect(metrics.accuracy).toBeCloseTo(66.6667, 3);
  });
});

describe('computeConsistency(§5.1)', () => {
  it('不足 10 个采样点返回 null(界面显示「—」)', () => {
    expect(computeConsistency([])).toBeNull();
    expect(computeConsistency(samplesWithSpeeds(Array.from({ length: 9 }, () => 60)))).toBeNull();
    expect(CONSISTENCY_MIN_SAMPLES).toBe(10);
  });

  it('每秒钟速度完全一致 => 100', () => {
    const samples = samplesWithSpeeds(Array.from({ length: 10 }, () => 60));
    expect(computeConsistency(samples)).toBe(100);
  });

  it('0 / 120 交替 => 0', () => {
    const speeds = Array.from({ length: 10 }, (_, index) => (index % 2 === 0 ? 0 : 120));
    expect(computeConsistency(samplesWithSpeeds(speeds))).toBeCloseTo(0, 6);
  });

  it('全为 0 时返回 0,不出现除零', () => {
    expect(computeConsistency(samplesWithSpeeds(Array.from({ length: 10 }, () => 0)))).toBe(0);
  });

  it('变异系数大于 1 时钳制到 0', () => {
    const speeds = [...Array.from({ length: 9 }, () => 0), 1_000];
    expect(computeConsistency(samplesWithSpeeds(speeds))).toBe(0);
  });

  it('结果不会超过 100', () => {
    const speeds = Array.from({ length: 10 }, (_, index) => 100 + index * 0.000001);
    const value = computeConsistency(samplesWithSpeeds(speeds));
    expect(value).not.toBeNull();
    expect(value).toBeLessThanOrEqual(100);
  });
});

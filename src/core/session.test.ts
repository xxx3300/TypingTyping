import { describe, expect, it } from 'vitest';

import { applyEvent, createEngine } from './engine';
import { computeMetrics } from './metrics';
import { buildSession } from './session';
import type { RatingResult } from './types';

const rating: RatingResult = {
  stars: 4,
  score: 70,
  speedScore: 60,
  accuracyScore: 80,
  targetSpeed: 100,
  tooShort: false,
};

describe('buildSession', () => {
  it('把关卡局组装成带 levelId 的 Session', () => {
    let engine = createEngine('abc');
    engine = applyEvent(engine, { type: 'char', ch: 'a', t: 1_000 });
    engine = applyEvent(engine, { type: 'char', ch: 'b', t: 1_100 });
    engine = applyEvent(engine, { type: 'char', ch: 'c', t: 1_200 });
    const metrics = computeMetrics(engine);

    const session = buildSession({
      id: 's-1',
      engine,
      metrics,
      rating,
      run: { kind: 'level', level: { id: 3, language: 'en', unitCount: 30, seed: 1 } },
      language: 'en',
      startedAt: 1_000,
      endedAt: 21_000,
    });

    expect(session.id).toBe('s-1');
    expect(session.runKind).toBe('level');
    expect(session.levelId).toBe(3);
    expect(session.startedAt).toBe(1_000);
    expect(session.endedAt).toBe(21_000);
    expect(session.durationMs).toBe(metrics.durationMs);
    expect(session.textLength).toBe(3);
    expect(session.correctChars).toBe(3);
    expect(session.typedChars).toBe(3);
    expect(session.submittedChars).toBe(3);
    expect(session.errors).toBe(0);
    expect(session.wpm).toBe(metrics.netWpm);
    expect(session.rawWpm).toBe(metrics.rawWpm);
    expect(session.accuracy).toBe(100);
    expect(session.consistency).toBeNull();
    expect(session.kps).toBe(metrics.kps);
    expect(session.stars).toBe(4);
    expect(session.score).toBe(70);
    expect(session.samples).toBe(engine.samples);
    expect(session.errorsByKey).toEqual({});
  });

  it('无尽局不带 levelId', () => {
    const engine = createEngine('ab');
    const metrics = computeMetrics(engine);

    const session = buildSession({
      id: 's-2',
      engine,
      metrics,
      rating,
      run: { kind: 'endless', language: 'en' },
      language: 'en',
      startedAt: 5_000,
      endedAt: 9_999,
    });

    expect(session.runKind).toBe('endless');
    expect(session.levelId).toBeUndefined();
  });

  it('墙钟时间由调用方传入,不使用引擎的 performance.now', () => {
    const engine = createEngine('abc');
    const metrics = computeMetrics(engine);

    const session = buildSession({
      id: 's-3',
      engine,
      metrics,
      rating,
      run: { kind: 'endless', language: 'en' },
      language: 'en',
      startedAt: 1_760_000_000_000,
      endedAt: 1_760_000_020_000,
    });

    expect(session.startedAt).toBe(1_760_000_000_000);
    expect(session.endedAt).toBe(1_760_000_020_000);
  });
});

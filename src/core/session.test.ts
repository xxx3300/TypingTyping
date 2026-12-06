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
      run: {
        kind: 'level',
        level: {
          id: 3,
          language: 'en',
          chapterId: 'en-01',
          chapterTitle: 'Pride',
          chapterAuthor: 'Jane Austen',
          chapterSource: 'Project Gutenberg #1342',
          title: 'Pride 3',
          author: 'Jane Austen',
          source: 'Project Gutenberg #1342',
          text: 'abc',
        },
      },
      language: 'en',
      startedAt: 1_000,
      endedAt: 21_000,
    });

    expect(session.id).toBe('s-1');
    expect(session.runKind).toBe('level');
    expect(session.levelId).toBe(3);
    expect(session.contentId).toBe('levels-m6-2026-12');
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

  it('自定义文本局不带 levelId，并记录当前文本标识', () => {
    const engine = createEngine('ab');
    const metrics = computeMetrics(engine);

    const session = buildSession({
      id: 's-2',
      engine,
      metrics,
      rating,
      run: { kind: 'custom', language: 'en', text: 'ab', contentId: 'en-abc' },
      language: 'en',
      startedAt: 5_000,
      endedAt: 9_999,
    });

    expect(session.runKind).toBe('custom');
    expect(session.levelId).toBeUndefined();
    expect(session.contentId).toBe('en-abc');
  });

  it('专项局记录 drillId 与文本 id,不带 levelId', () => {
    const engine = createEngine('xie');
    const metrics = computeMetrics(engine);

    const session = buildSession({
      id: 's-drill',
      engine,
      metrics,
      rating,
      run: {
        kind: 'drill',
        language: 'zh',
        groupId: 'zh-final-ie-ei',
        textId: 'drill-zh-final-ie-ei-1',
        text: 'xie',
      },
      language: 'zh',
      startedAt: 5_000,
      endedAt: 9_999,
    });

    expect(session.runKind).toBe('drill');
    expect(session.drillId).toBe('zh-final-ie-ei');
    expect(session.contentId).toBe('drill-zh-final-ie-ei-1');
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
      run: { kind: 'custom', language: 'en', text: 'abc', contentId: 'en-def' },
      language: 'en',
      startedAt: 1_760_000_000_000,
      endedAt: 1_760_000_020_000,
    });

    expect(session.startedAt).toBe(1_760_000_000_000);
    expect(session.endedAt).toBe(1_760_000_020_000);
  });
});

import { describe, expect, it } from 'vitest';

import type { Session, StarRating } from './types';
import {
  bestStarsByLevel,
  countsForPersonalBest,
  isPersonalBest,
  sessionBucketKey,
  summarizePersonalBest,
} from './history';

let nextId = 1;

function makeSession(overrides: Partial<Session> = {}): Session {
  const id = overrides.id ?? `s-${nextId++}`;
  return {
    id,
    startedAt: 1_000,
    endedAt: 61_000,
    language: 'en',
    runKind: 'level',
    levelId: 1,
    durationMs: 60_000,
    textLength: 200,
    correctChars: 200,
    typedChars: 200,
    submittedChars: 200,
    errors: 0,
    wpm: 60,
    rawWpm: 60,
    accuracy: 100,
    consistency: 90,
    kps: 4,
    errorsByKey: {},
    stars: 5,
    score: 100,
    samples: [],
    ...overrides,
  };
}

describe('sessionBucketKey', () => {
  it('关卡按语言 + levelId 分桶', () => {
    expect(sessionBucketKey(makeSession({ levelId: 3 }))).toBe('level:en:3');
    expect(sessionBucketKey(makeSession({ language: 'zh', levelId: 3 }))).toBe('level:zh:3');
  });

  it('无尽按语言分桶（旧记录）', () => {
    expect(sessionBucketKey(makeSession({ runKind: 'endless' }))).toBe('endless:en');
    expect(sessionBucketKey(makeSession({ language: 'zh', runKind: 'endless' }))).toBe(
      'endless:zh',
    );
  });

  it('自定义文本按语言 + 当前文本标识分桶', () => {
    expect(
      sessionBucketKey(
        makeSession({ runKind: 'custom', contentId: 'en-abc' }),
      ),
    ).toBe('custom:en:en-abc');
    expect(
      sessionBucketKey(
        makeSession({ language: 'zh', runKind: 'custom', contentId: 'zh-def' }),
      ),
    ).toBe('custom:zh:zh-def');
  });

  it('专项按语言 + 分组 id 分桶', () => {
    expect(
      sessionBucketKey(
        makeSession({ language: 'zh', runKind: 'drill', drillId: 'zh-final-ie-ei' }),
      ),
    ).toBe('drill:zh:zh-final-ie-ei');
  });
});

describe('countsForPersonalBest', () => {
  it('只有有评级的局参与 PB', () => {
    expect(countsForPersonalBest(makeSession({ stars: 3 }))).toBe(true);
    expect(countsForPersonalBest(makeSession({ stars: null, score: null }))).toBe(false);
  });
});

describe('summarizePersonalBest', () => {
  it('空桶返回 null', () => {
    expect(summarizePersonalBest([])).toBeNull();
  });

  it('排除局太短的记录', () => {
    const best = summarizePersonalBest([
      makeSession({ wpm: 200, accuracy: 100, stars: null, score: null }),
    ]);

    expect(best).toBeNull();
  });

  it('分别取最高速度 / 准确率 / KPS / 星级 / 一致性', () => {
    const best = summarizePersonalBest([
      makeSession({ id: 'fast', wpm: 80, accuracy: 95, kps: 4.5, stars: 4, score: 70, consistency: 70 }),
      makeSession({ id: 'accurate', wpm: 60, accuracy: 100, kps: 3.5, stars: 5, score: 90, consistency: 95 }),
    ]);

    expect(best).not.toBeNull();
    expect(best?.sessions).toBe(2);
    expect(best?.bestWpm).toBe(80);
    expect(best?.bestSessionId).toBe('fast');
    expect(best?.bestAccuracy).toBe(100);
    expect(best?.bestKps).toBe(4.5);
    expect(best?.bestStars).toBe(5);
    expect(best?.bestScore).toBe(90);
    expect(best?.bestConsistency).toBe(95);
  });

  it('一致性全为 null 时保持 null', () => {
    const best = summarizePersonalBest([
      makeSession({ id: 'a', consistency: null }),
      makeSession({ id: 'b', consistency: null }),
    ]);

    expect(best?.bestConsistency).toBeNull();
  });
});

describe('isPersonalBest', () => {
  it('第一局有评级的记录就是 PB', () => {
    const session = makeSession({ id: 'only' });
    expect(isPersonalBest(session, [session])).toBe(true);
  });

  it('无评级的局永远不是 PB', () => {
    const session = makeSession({ id: 'short', stars: null, score: null, wpm: 300 });
    expect(isPersonalBest(session, [session])).toBe(false);
  });

  it('只和同一桶里的有评级记录比较', () => {
    const current = makeSession({ id: 'now', wpm: 70 });
    const fasterOtherLevel = makeSession({ id: 'other', wpm: 99, levelId: 2 });
    const slowerSameLevel = makeSession({ id: 'old', wpm: 60, levelId: 1 });

    expect(isPersonalBest(current, [current, fasterOtherLevel, slowerSameLevel])).toBe(true);
  });

  it('没有超过历史最高速度就不算新纪录', () => {
    const current = makeSession({ id: 'now', wpm: 60 });
    const previous = makeSession({ id: 'old', wpm: 70 });

    expect(isPersonalBest(current, [current, previous])).toBe(false);
  });

  it('局太短的对手不影响 PB', () => {
    const current = makeSession({ id: 'now', wpm: 50 });
    const shortButFast = makeSession({ id: 'short', wpm: 200, stars: null, score: null });

    expect(isPersonalBest(current, [current, shortButFast])).toBe(true);
  });

  it('专项成绩永远不算 PB', () => {
    const drill = makeSession({ id: 'drill', runKind: 'drill', drillId: 'en-pair-th-ht' });
    expect(isPersonalBest(drill, [drill])).toBe(false);
  });
});

describe('bestStarsByLevel', () => {
  it('每关取最高星级,忽略无尽与局太短', () => {
    const stars = bestStarsByLevel([
      makeSession({ id: 'l1-a', levelId: 1, stars: 3 }),
      makeSession({ id: 'l1-b', levelId: 1, stars: 5 }),
      makeSession({ id: 'l2-a', levelId: 2, stars: 4 }),
      makeSession({ id: 'short', levelId: 3, stars: null, score: null }),
      makeSession({ id: 'endless', runKind: 'endless', levelId: undefined, stars: 5 }),
    ]);

    expect(stars).toEqual({ 1: 5, 2: 4 } satisfies Record<number, StarRating>);
  });

  it('按语言过滤,中英同号关卡不串星', () => {
    const sessions = [
      makeSession({ id: 'en-1', language: 'en', levelId: 1, stars: 5 }),
      makeSession({ id: 'zh-1', language: 'zh', levelId: 1, stars: 3 }),
      makeSession({ id: 'zh-2', language: 'zh', levelId: 2, stars: 4 }),
    ];

    expect(bestStarsByLevel(sessions, 'en')).toEqual({ 1: 5 });
    expect(bestStarsByLevel(sessions, 'zh')).toEqual({ 1: 3, 2: 4 });
  });
});

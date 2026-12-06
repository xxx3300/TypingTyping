import { describe, expect, it } from 'vitest';

import type { Session } from './types';
import { LEVEL_CONTENT_ID } from './levels';
import {
  buildDailyStats,
  buildPersonalBestBoards,
  buildPracticeStreak,
  heatmapLevel,
  summarizePractice,
} from './stats';

let nextId = 1;

/** 2026-12-05 12:00 本地时间,测试统一以它为「今天」 */
const NOW = new Date(2026, 11, 5, 12, 0, 0).getTime();

/** 相对今天 offset 天的本地时间 */
function atDay(offset: number, hour = 10): number {
  return new Date(2026, 11, 5 + offset, hour, 0, 0).getTime();
}

function makeSession(overrides: Partial<Session> = {}): Session {
  const id = overrides.id ?? `s-${nextId++}`;
  return {
    id,
    startedAt: NOW - 60_000,
    endedAt: NOW,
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
    contentId: LEVEL_CONTENT_ID,
    ...overrides,
  };
}

describe('buildDailyStats', () => {
  it('返回连续 days 个日历日,从旧到新,含今天', () => {
    const stats = buildDailyStats([], 7, NOW);

    expect(stats).toHaveLength(7);
    expect(stats[0]?.date).toBe('2026-11-29');
    expect(stats[6]?.date).toBe('2026-12-05');
    expect(stats[6]?.weekday).toBe(6);
  });

  it('统计当天记录数、时长与有评级局数', () => {
    const stats = buildDailyStats(
      [
        makeSession({ startedAt: atDay(0), durationMs: 30_000 }),
        makeSession({ startedAt: atDay(0), durationMs: 45_000, stars: null, score: null }),
      ],
      1,
      NOW,
    );

    expect(stats[0]?.sessions).toBe(2);
    expect(stats[0]?.ratedSessions).toBe(1);
    expect(stats[0]?.practiceMs).toBe(75_000);
  });

  it('日均净速度只算有评级的局', () => {
    const stats = buildDailyStats(
      [
        makeSession({ startedAt: atDay(0), wpm: 40 }),
        makeSession({ startedAt: atDay(0), wpm: 60 }),
        // 2 秒的爆发局:不进日均
        makeSession({ startedAt: atDay(0), wpm: 300, stars: null, score: null }),
      ],
      1,
      NOW,
    );

    expect(stats[0]?.averageSpeed).toBe(50);
  });

  it('按语言过滤,中英不混算', () => {
    const sessions = [
      makeSession({ startedAt: atDay(0), language: 'en', wpm: 40 }),
      makeSession({ startedAt: atDay(0), language: 'zh', wpm: 80 }),
    ];

    expect(buildDailyStats(sessions, 1, NOW, 'en')[0]?.averageSpeed).toBe(40);
    expect(buildDailyStats(sessions, 1, NOW, 'zh')[0]?.averageSpeed).toBe(80);
    expect(buildDailyStats(sessions, 1, NOW)[0]?.averageSpeed).toBe(60);
  });

  it('7 日滑动平均会回看范围之前的 6 天', () => {
    const sessions = [
      makeSession({ startedAt: atDay(-7), wpm: 10 }),
      makeSession({ startedAt: atDay(-6), wpm: 20 }),
      makeSession({ startedAt: atDay(-5), wpm: 30 }),
      makeSession({ startedAt: atDay(-4), wpm: 40 }),
      makeSession({ startedAt: atDay(-3), wpm: 50 }),
      makeSession({ startedAt: atDay(-2), wpm: 60 }),
      makeSession({ startedAt: atDay(-1), wpm: 70 }),
      makeSession({ startedAt: atDay(0), wpm: 80 }),
    ];

    const stats = buildDailyStats(sessions, 1, NOW);

    expect(stats[0]?.averageSpeed).toBe(80);
    // 窗口是 -6 到 0,不含 -7
    expect(stats[0]?.movingAverageSpeed).toBe(50);
  });

  it('滑动平均跳过没有数据的日期,不把空档当 0', () => {
    const sessions = [
      makeSession({ startedAt: atDay(-3), wpm: 40 }),
      makeSession({ startedAt: atDay(0), wpm: 80 }),
    ];

    const stats = buildDailyStats(sessions, 1, NOW);

    expect(stats[0]?.movingAverageSpeed).toBe(60);
  });

  it('只有局太短的日期日均与滑动平均都是 null', () => {
    const stats = buildDailyStats(
      [
        makeSession({ startedAt: atDay(-1), wpm: 300, stars: null, score: null }),
        makeSession({ startedAt: atDay(0), wpm: 400, stars: null, score: null }),
      ],
      2,
      NOW,
    );

    expect(stats[1]?.averageSpeed).toBeNull();
    expect(stats[1]?.movingAverageSpeed).toBeNull();
  });

  it('范围外的记录不计入', () => {
    const stats = buildDailyStats([makeSession({ startedAt: atDay(-8), wpm: 99 })], 7, NOW);

    expect(stats.every((day) => day.sessions === 0)).toBe(true);
  });
});

describe('buildPracticeStreak', () => {
  it('今天、昨天、前天都练过时连续 3 天', () => {
    const streak = buildPracticeStreak(
      [
        makeSession({ startedAt: atDay(0) }),
        makeSession({ startedAt: atDay(-1) }),
        makeSession({ startedAt: atDay(-2) }),
        // 同一天多局不重复计数
        makeSession({ startedAt: atDay(-2, 18) }),
      ],
      NOW,
    );

    expect(streak.current).toBe(3);
    expect(streak.longest).toBe(3);
    expect(streak.lastPracticedOn).toBe('2026-12-05');
  });

  it('今天没练但昨天练了,仍从昨天往前数', () => {
    const streak = buildPracticeStreak(
      [
        makeSession({ startedAt: atDay(-1) }),
        makeSession({ startedAt: atDay(-2) }),
      ],
      NOW,
    );

    expect(streak.current).toBe(2);
  });

  it('断了两天以上时当前连续为 0', () => {
    const streak = buildPracticeStreak(
      [makeSession({ startedAt: atDay(-2) }), makeSession({ startedAt: atDay(-3) })],
      NOW,
    );

    expect(streak.current).toBe(0);
    expect(streak.longest).toBe(2);
  });

  it('最长连续取历史最大的一段', () => {
    const streak = buildPracticeStreak(
      [
        makeSession({ startedAt: atDay(-6) }),
        makeSession({ startedAt: atDay(-5) }),
        makeSession({ startedAt: atDay(-4) }),
        makeSession({ startedAt: atDay(-2) }),
        makeSession({ startedAt: atDay(-1) }),
      ],
      NOW,
    );

    expect(streak.current).toBe(2);
    expect(streak.longest).toBe(3);
  });

  it('没有记录时全为 0', () => {
    expect(buildPracticeStreak([], NOW)).toEqual({
      current: 0,
      longest: 0,
      lastPracticedOn: null,
    });
  });
});

describe('heatmapLevel', () => {
  it('按 5 / 15 / 30 分钟分成 5 档', () => {
    expect(heatmapLevel(0)).toBe(0);
    expect(heatmapLevel(1_000)).toBe(1);
    expect(heatmapLevel(5 * 60_000 - 1)).toBe(1);
    expect(heatmapLevel(5 * 60_000)).toBe(2);
    expect(heatmapLevel(15 * 60_000)).toBe(3);
    expect(heatmapLevel(30 * 60_000)).toBe(4);
  });
});

describe('summarizePractice', () => {
  it('汇总记录数、总时长、有评级局数与练习天数', () => {
    const summary = summarizePractice([
      makeSession({ startedAt: atDay(0), durationMs: 60_000 }),
      makeSession({ startedAt: atDay(0), durationMs: 90_000, stars: null, score: null }),
      makeSession({ startedAt: atDay(-3), durationMs: 30_000 }),
    ]);

    expect(summary.totalSessions).toBe(3);
    expect(summary.totalPracticeMs).toBe(180_000);
    expect(summary.ratedSessions).toBe(2);
    expect(summary.practiceDays).toBe(2);
  });
});

describe('buildPersonalBestBoards', () => {
  const sessions: readonly Session[] = [
    makeSession({ id: 'en-l1-a', language: 'en', levelId: 1, wpm: 60 }),
    makeSession({ id: 'en-l1-b', language: 'en', levelId: 1, wpm: 70 }),
    makeSession({ id: 'en-l2', language: 'en', levelId: 2, wpm: 50 }),
    makeSession({ id: 'en-endless', language: 'en', runKind: 'endless', wpm: 80 }),
    makeSession({
      id: 'en-custom',
      language: 'en',
      runKind: 'custom',
      wpm: 85,
      contentId: 'en-current',
    }),
    makeSession({
      id: 'zh-custom',
      language: 'zh',
      runKind: 'custom',
      wpm: 45,
      contentId: 'zh-current',
    }),
    makeSession({
      id: 'en-short',
      language: 'en',
      levelId: 1,
      wpm: 300,
      stars: null,
      score: null,
    }),
    makeSession({ id: 'zh-l1', language: 'zh', levelId: 1, wpm: 90 }),
    makeSession({ id: 'zh-endless', language: 'zh', runKind: 'endless', wpm: 40 }),
    makeSession({ id: 'zh-short', language: 'zh', wpm: 400, stars: null, score: null }),
  ];

  it('中英分开,当前文本与关卡也分开', () => {
    const [en, zh] = buildPersonalBestBoards(sessions, { en: 'en-current' });

    expect(en?.language).toBe('en');
    expect(en?.ratedSessions).toBe(5);
    expect(en?.custom?.bestWpm).toBe(85);
    expect(en?.levels.map((level) => level.levelId)).toEqual([1, 2]);
    expect(en?.levels[0]?.best.bestWpm).toBe(70);
    expect(en?.levels[1]?.best.bestWpm).toBe(50);

    expect(zh?.language).toBe('zh');
    expect(zh?.ratedSessions).toBe(3);
    // 当前文本是英文，中文卡不混用英文文本的 PB
    expect(zh?.custom).toBeNull();
    expect(zh?.levels).toEqual([
      { levelId: 1, best: expect.objectContaining({ bestWpm: 90 }) },
    ]);
  });

  it('专项记录不进 PB 榜(单独统计,§10.3)', () => {
    const drill = makeSession({
      id: 'zh-drill',
      language: 'zh',
      runKind: 'drill',
      drillId: 'zh-final-ie-ei',
      wpm: 200,
    });
    const [, zh] = buildPersonalBestBoards([drill], {});

    expect(zh?.levels).toEqual([]);
    expect(zh?.custom).toBeNull();
    expect(zh?.endless).toBeNull();
  });

  it('文本更新后内容标识变化,当前文本 PB 清零', () => {
    const [en] = buildPersonalBestBoards(sessions, { en: 'en-new-text' });

    expect(en?.custom).toBeNull();
  });

  it('局太短的记录不进 PB', () => {
    const [en] = buildPersonalBestBoards(sessions, { en: 'en-current' });

    expect(en?.levels[0]?.best.bestWpm).toBe(70);
    expect(en?.custom?.bestWpm).toBe(85);
  });

  it('没有记录的语言返回空榜', () => {
    const [en, zh] = buildPersonalBestBoards([]);

    expect(en).toEqual({
      language: 'en',
      ratedSessions: 0,
      custom: null,
      endless: null,
      levels: [],
    });
    expect(zh).toEqual({
      language: 'zh',
      ratedSessions: 0,
      custom: null,
      endless: null,
      levels: [],
    });
  });
});

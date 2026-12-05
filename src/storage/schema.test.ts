import { describe, expect, it } from 'vitest';

import type { Session } from '../core/types';
import { migrateSessionV1, migrateSessions, SCHEMA_VERSION } from './schema';

const legacyRow = {
  id: 'old-1',
  startedAt: 1_000,
  mode: 'text',
  language: 'en',
  durationMs: 60_000,
  textLength: 300,
  correctChars: 250,
  incorrectChars: 10,
  wpm: 50,
  rawWpm: 52,
  accuracy: 96,
  consistency: 88,
  errorsByKey: { a: 2 },
  contentId: 'legacy-text',
} as const;

describe('SCHEMA_VERSION', () => {
  it('当前是 v2', () => {
    expect(SCHEMA_VERSION).toBe(2);
  });
});

describe('migrateSessionV1', () => {
  it('把旧 mode 记录迁移成 endless,并补齐新字段', () => {
    const session = migrateSessionV1(legacyRow);

    expect(session.runKind).toBe('endless');
    expect(session.startedAt).toBe(1_000);
    expect(session.endedAt).toBe(61_000);
    expect(session.language).toBe('en');
    expect(session.textLength).toBe(300);
    expect(session.correctChars).toBe(250);
    expect(session.typedChars).toBe(260);
    expect(session.submittedChars).toBe(260);
    expect(session.errors).toBe(10);
    expect(session.kps).toBeCloseTo(260 / 60, 6);
    expect(session.consistency).toBe(88);
    expect(session.samples).toEqual([]);
    expect(session.contentId).toBe('legacy-text');
    expect(session.errorsByKey).toEqual({ a: 2 });
  });

  it('按 §8.3 重新计算旧记录的星级与综合分', () => {
    const session = migrateSessionV1(legacyRow);

    // 50 WPM / 96% / 60 秒:速度分 50,准确分 80,综合 65 → 4 星
    expect(session.score).toBe(65);
    expect(session.stars).toBe(4);
  });

  it('局太短的旧记录不给评级', () => {
    const session = migrateSessionV1({ ...legacyRow, durationMs: 5_000 });

    expect(session.stars).toBeNull();
    expect(session.score).toBeNull();
  });

  it('缺字段的脏数据也能迁移,不抛错', () => {
    const session = migrateSessionV1({});

    expect(session.runKind).toBe('endless');
    expect(session.language).toBe('en');
    expect(session.durationMs).toBe(0);
    expect(session.stars).toBeNull();
    expect(session.id).toMatch(/^legacy-/);
  });

  it('一致性为空时保留 null', () => {
    const session = migrateSessionV1({ ...legacyRow, consistency: undefined });

    expect(session.consistency).toBeNull();
  });
});

describe('migrateSessions', () => {
  it('v1 → v2 批量迁移', () => {
    const rows = migrateSessions(1, [legacyRow, { ...legacyRow, id: 'old-2' }]);

    expect(rows).toHaveLength(2);
    expect(rows.every((row) => row.runKind === 'endless')).toBe(true);
  });

  it('v2 数据原样透传', () => {
    const session = {
      id: 'v2-1',
      startedAt: 1,
      endedAt: 2,
      language: 'en',
      runKind: 'level',
      levelId: 3,
      durationMs: 1_000,
      textLength: 10,
      correctChars: 10,
      typedChars: 10,
      submittedChars: 10,
      errors: 0,
      wpm: 60,
      rawWpm: 60,
      accuracy: 100,
      consistency: null,
      kps: 5,
      errorsByKey: {},
      stars: 5,
      score: 100,
      samples: [],
    } satisfies Session;

    const rows = migrateSessions(2, [session]);

    expect(rows[0]).toBe(session);
  });

  it('未知版本直接拒绝,不猜', () => {
    expect(() => migrateSessions(99, [])).toThrow(/不支持的数据库版本/);
  });
});

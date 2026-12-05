/**
 * IndexedDB schema 版本与迁移。
 *
 * 这里刻意不 import dexie:迁移核心是纯数据映射,可以在 node 环境直接单测。
 * db.ts 只负责把 migrateSessions 接到 Dexie 的 upgrade 回调上。
 *
 * v1 → v2:
 * - Session 去掉 mode,改为 runKind('level' | 'endless') + levelId
 * - 新增 endedAt / typedChars / submittedChars / errors / kps / stars / score / samples
 * - 索引从 [language+mode] 改为 [language+runKind] 与 [runKind+levelId]
 *
 * v2 → v3(M5):Session 新增可选 drillId,runKind 增加 'drill';
 * 字段是可选的,旧 v2 记录无需改写。
 *
 * M1 实际上没有写过 sessions 表,但迁移仍按「老数据可读」实现并单测,
 * 避免以后遇到早期测试数据直接报错。
 */

import { computeRating } from '../core/rating';
import type { Language, Session } from '../core/types';

/** 当前数据结构版本。改 Session 结构时递增 */
export const SCHEMA_VERSION = 3;

/**
 * v1 的 Session 形状(只用于迁移)。
 * 字段全部按「可能缺失/类型不对」处理,迁移不能因为一条脏数据整体失败。
 */
export interface LegacySessionV1 {
  readonly id?: unknown;
  readonly startedAt?: unknown;
  readonly mode?: unknown;
  readonly language?: unknown;
  readonly durationMs?: unknown;
  readonly textLength?: unknown;
  readonly correctChars?: unknown;
  readonly incorrectChars?: unknown;
  readonly wpm?: unknown;
  readonly rawWpm?: unknown;
  readonly accuracy?: unknown;
  readonly consistency?: unknown;
  readonly errorsByKey?: unknown;
  readonly contentId?: unknown;
}

function finite(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function nonNegative(value: unknown, fallback = 0): number {
  const parsed = finite(value);
  return parsed === null ? fallback : Math.max(0, parsed);
}

function sanitizeErrorsByKey(value: unknown): Readonly<Record<string, number>> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return {};

  const result: Record<string, number> = {};
  for (const [key, raw] of Object.entries(value)) {
    const count = finite(raw);
    if (count === null) continue;
    result[key] = Math.max(0, Math.round(count));
  }
  return result;
}

/** v1 的一条记录 → v2 的 Session。纯函数,不做 I/O */
export function migrateSessionV1(row: LegacySessionV1): Session {
  const startedAt = nonNegative(row.startedAt, 0);
  const durationMs = nonNegative(row.durationMs, 0);
  const textLength = Math.max(0, Math.round(nonNegative(row.textLength, 0)));
  const correctChars = Math.max(0, Math.round(nonNegative(row.correctChars, 0)));
  const incorrectChars = Math.max(0, Math.round(nonNegative(row.incorrectChars, 0)));
  const rawWpm = nonNegative(row.rawWpm, 0);
  const wpm = nonNegative(row.wpm, 0);
  const accuracy = clamp(nonNegative(row.accuracy, 100), 0, 100);
  const consistencyValue = finite(row.consistency);
  const consistency =
    consistencyValue === null ? null : clamp(consistencyValue, 0, 100);

  const minutes = durationMs / 60_000;
  // 老记录没有 submittedChars,只能由 rawWpm 反推;四舍五入后供准确率/PB 使用
  const submittedChars =
    minutes > 0 ? Math.max(0, Math.round(rawWpm * 5 * minutes)) : 0;
  const typedChars = Math.min(textLength, correctChars + incorrectChars);
  const kps = durationMs > 0 ? submittedChars / (durationMs / 1_000) : 0;

  const language: Language = row.language === 'zh' ? 'zh' : 'en';
  const rating = computeRating({
    speed: wpm,
    accuracy,
    durationMs,
    levelIndex: null,
  });

  const id =
    typeof row.id === 'string' && row.id.length > 0
      ? row.id
      : `legacy-${startedAt}-${Math.round(wpm * 1000)}`;

  return {
    id,
    startedAt,
    endedAt: startedAt + durationMs,
    language,
    runKind: 'endless',
    durationMs,
    textLength,
    correctChars,
    typedChars,
    submittedChars,
    errors: incorrectChars,
    wpm,
    rawWpm,
    accuracy,
    consistency,
    kps,
    errorsByKey: sanitizeErrorsByKey(row.errorsByKey),
    stars: rating.stars,
    score: rating.score,
    samples: [],
    contentId: typeof row.contentId === 'string' ? row.contentId : undefined,
  };
}

/**
 * 把某个版本的 sessions 迁移到当前版本。
 * v2 自身视为可信数据直接透传(写入方已经过类型检查)。
 */
export function migrateSessions(fromVersion: number, rows: readonly unknown[]): Session[] {
  // v2 与 v3 的 Session 形状兼容(v3 只多了可选 drillId),原样透传
  if (fromVersion >= 2 && fromVersion <= SCHEMA_VERSION) {
    return rows as Session[];
  }

  if (fromVersion === 1) {
    return rows.map((row) => migrateSessionV1(row as LegacySessionV1));
  }

  throw new Error(`不支持的数据库版本: ${String(fromVersion)}`);
}

/**
 * 闯关的通用规则（M6）。
 *
 * 正式关卡数据在 `src/content/levels.ts`；这里只放与语料无关的常量、
 * 新手村文本和解锁判断，保持 core 不依赖 content。
 */

import type { StarRating } from './types';

/** 中英各 1000 关（100 章 × 10 关） */
export const LEVEL_COUNT = 1000;

/**
 * 正式关卡语料版本。
 * 写进 Session.contentId，用于把旧版 20 关的成绩与新 300 关分开；
 * 版本变化时旧关卡星级不会错误地套到新文本上。
 */
export const LEVEL_CONTENT_ID = 'levels-m6-2026-12';

/** 每章固定 10 关 */
export const LEVELS_PER_CHAPTER = 10;

/** 新手村固定文本：中英入口共用同一篇，不参与关卡星级与 PB */
export const NEWBIE_TEXT =
  'the quick brown fox jumps over the lazy dog and keeps running through the quiet morning light';

/**
 * 关卡是否已解锁。
 *
 * 解锁只看是否完成上一关（≥1 星），不看星数；第 1 关永远开放。
 * 章节不需要单独判断：第 N 章第一关就是上一章最后一关的下一关。
 */
export function isLevelUnlocked(
  levelId: number,
  completedLevelIds: ReadonlySet<number>,
): boolean {
  if (levelId <= 1) return true;
  return completedLevelIds.has(levelId - 1);
}

/** 从「关卡 → 星级」表里取出已完成的关卡（有星即完成） */
export function completedLevelSet(
  starsByLevel: Readonly<Record<number, StarRating>>,
): ReadonlySet<number> {
  return new Set(
    Object.entries(starsByLevel)
      .filter(([, stars]) => stars > 0)
      .map(([rawId]) => Number(rawId)),
  );
}

/** 某一章的完成关数 */
export function completedInChapter(
  levelIds: readonly number[],
  completedLevelIds: ReadonlySet<number>,
): number {
  return levelIds.filter((id) => completedLevelIds.has(id)).length;
}

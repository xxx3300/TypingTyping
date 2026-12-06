import { describe, expect, it } from 'vitest';

import {
  completedInChapter,
  completedLevelSet,
  isLevelUnlocked,
  LEVEL_COUNT,
  LEVELS_PER_CHAPTER,
  NEWBIE_TEXT,
} from './levels';
import type { StarRating } from './types';

describe('关卡规则（M6）', () => {
  it('中英各 1000 关，每章 10 关', () => {
    expect(LEVEL_COUNT).toBe(1000);
    expect(LEVELS_PER_CHAPTER).toBe(10);
  });

  it('第 1 关永远解锁，其余看上一关是否完成', () => {
    const none = new Set<number>();
    expect(isLevelUnlocked(1, none)).toBe(true);
    expect(isLevelUnlocked(2, none)).toBe(false);

    expect(isLevelUnlocked(2, new Set([1]))).toBe(true);
    expect(isLevelUnlocked(11, new Set([10]))).toBe(true);
    expect(isLevelUnlocked(11, new Set([1, 2, 3]))).toBe(false);
  });

  it('星级 > 0 才算完成；缺省关卡不会解锁下一关', () => {
    const stars: Record<number, StarRating> = { 1: 5, 2: 1, 4: 3 };
    const completed = completedLevelSet(stars);
    expect(Array.from(completed)).toEqual([1, 2, 4]);
    expect(isLevelUnlocked(3, completed)).toBe(true);
    expect(isLevelUnlocked(6, completed)).toBe(false);
  });

  it('章节完成数只数本章的关卡', () => {
    const completed = new Set([1, 2, 3, 11, 12]);
    expect(completedInChapter([1, 2, 3, 4], completed)).toBe(3);
    expect(completedInChapter([11, 12, 13, 14], completed)).toBe(2);
    expect(completedInChapter([21, 22], completed)).toBe(0);
  });

  it('新手村文本仍是固定英文范文', () => {
    expect(NEWBIE_TEXT.length).toBeGreaterThan(50);
    expect(NEWBIE_TEXT).toMatch(/^[a-z ]+$/);
  });
});

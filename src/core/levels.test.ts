import { describe, expect, it } from 'vitest';

import {
  buildEndlessTarget,
  buildLevelTarget,
  ENDLESS_WORD_COUNT,
  getLevel,
  LEVEL_COUNT,
  LEVELS,
} from './levels';
import { createSeededRng } from './rng';

const POOL = Array.from({ length: 160 }, (_, index) => `word${index}`);

describe('LEVELS', () => {
  it('正好 20 关,序号从 1 连续到 20', () => {
    expect(LEVEL_COUNT).toBe(20);
    expect(LEVELS).toHaveLength(20);
    expect(LEVELS.map((level) => level.id)).toEqual(
      Array.from({ length: 20 }, (_, index) => index + 1),
    );
  });

  it('词数逐关递增', () => {
    for (let i = 1; i < LEVELS.length; i += 1) {
      const previous = LEVELS[i - 1];
      const current = LEVELS[i];
      expect(previous).toBeDefined();
      expect(current).toBeDefined();
      if (previous && current) {
        expect(current.wordCount).toBeGreaterThan(previous.wordCount);
      }
    }
  });

  it('每关 seed 唯一', () => {
    expect(new Set(LEVELS.map((level) => level.seed)).size).toBe(20);
  });

  it('getLevel 能按序号取到,越界返回 undefined', () => {
    expect(getLevel(1)?.id).toBe(1);
    expect(getLevel(20)?.id).toBe(20);
    expect(getLevel(0)).toBeUndefined();
    expect(getLevel(21)).toBeUndefined();
  });
});

describe('buildLevelTarget', () => {
  it('同一关每次生成同一段文本', () => {
    const level = getLevel(7);
    expect(level).toBeDefined();
    if (!level) return;

    expect(buildLevelTarget(level, POOL)).toBe(buildLevelTarget(level, POOL));
  });

  it('目标词数等于关卡定义,且相邻词不重复', () => {
    const level = getLevel(20);
    expect(level).toBeDefined();
    if (!level) return;

    const words = buildLevelTarget(level, POOL).split(' ');
    expect(words).toHaveLength(level.wordCount);
    for (let i = 1; i < words.length; i += 1) {
      expect(words[i]).not.toBe(words[i - 1]);
    }
  });

  it('不同关卡的目标不同', () => {
    const first = getLevel(1);
    const second = getLevel(2);
    expect(first).toBeDefined();
    expect(second).toBeDefined();
    if (!first || !second) return;

    expect(buildLevelTarget(first, POOL)).not.toBe(buildLevelTarget(second, POOL));
  });

  it('空词池返回空字符串', () => {
    const level = getLevel(1);
    expect(level).toBeDefined();
    if (!level) return;
    expect(buildLevelTarget(level, [])).toBe('');
  });
});

describe('buildEndlessTarget', () => {
  it('生成固定数量的词', () => {
    const target = buildEndlessTarget(POOL, createSeededRng(99));
    expect(target.split(' ')).toHaveLength(ENDLESS_WORD_COUNT);
  });

  it('随机源不同则文本不同', () => {
    const a = buildEndlessTarget(POOL, createSeededRng(1));
    const b = buildEndlessTarget(POOL, createSeededRng(2));
    expect(a).not.toBe(b);
  });
});

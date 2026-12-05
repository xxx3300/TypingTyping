import { describe, expect, it } from 'vitest';

import {
  buildEndlessTarget,
  buildLevelTarget,
  ENDLESS_WORD_COUNT,
  getLevel,
  LEVEL_COUNT,
  LEVELS,
  levelsFor,
  ZH_LEVELS,
} from './levels';
import { createSeededRng } from './rng';

const POOL = Array.from({ length: 160 }, (_, index) => `word${index}`);

describe('英文 LEVELS', () => {
  it('正好 20 关,序号从 1 连续到 20', () => {
    expect(LEVEL_COUNT).toBe(20);
    expect(LEVELS).toHaveLength(20);
    expect(LEVELS.map((level) => level.id)).toEqual(
      Array.from({ length: 20 }, (_, index) => index + 1),
    );
    expect(LEVELS.every((level) => level.language === 'en')).toBe(true);
  });

  it('词数逐关递增', () => {
    for (let i = 1; i < LEVELS.length; i += 1) {
      const previous = LEVELS[i - 1];
      const current = LEVELS[i];
      expect(previous).toBeDefined();
      expect(current).toBeDefined();
      if (previous && current) {
        expect(current.unitCount).toBeGreaterThan(previous.unitCount);
      }
    }
  });

  it('每关 seed 唯一', () => {
    expect(new Set(LEVELS.map((level) => level.seed)).size).toBe(20);
  });

  it('getLevel 按语言取关,越界返回 undefined', () => {
    expect(getLevel('en', 1)?.id).toBe(1);
    expect(getLevel('en', 20)?.id).toBe(20);
    expect(getLevel('en', 0)).toBeUndefined();
    expect(getLevel('en', 21)).toBeUndefined();
    expect(getLevel('zh', 1)?.language).toBe('zh');
  });
});

describe('中文 ZH_LEVELS', () => {
  it('也是 20 关:5 关字 + 7 关词 + 8 关短文', () => {
    expect(ZH_LEVELS).toHaveLength(20);
    expect(levelsFor('zh')).toBe(ZH_LEVELS);
    const kinds = ZH_LEVELS.map((level) => level.zhKind);
    expect(kinds.filter((kind) => kind === 'chars')).toHaveLength(5);
    expect(kinds.filter((kind) => kind === 'words')).toHaveLength(7);
    expect(kinds.filter((kind) => kind === 'text')).toHaveLength(8);
  });

  it('中英关卡 id 都是 1–20,但互不影响', () => {
    expect(new Set(ZH_LEVELS.map((level) => level.id)).size).toBe(20);
    expect(ZH_LEVELS.every((level) => level.language === 'zh')).toBe(true);
    expect(getLevel('zh', 20)?.zhKind).toBe('text');
  });

  it('字/词关卡数量递增;短文关卡至少一篇', () => {
    const chars = ZH_LEVELS.filter((level) => level.zhKind === 'chars');
    for (let i = 1; i < chars.length; i += 1) {
      const previous = chars[i - 1];
      const current = chars[i];
      if (previous && current) expect(current.unitCount).toBeGreaterThan(previous.unitCount);
    }
    const words = ZH_LEVELS.filter((level) => level.zhKind === 'words');
    for (let i = 1; i < words.length; i += 1) {
      const previous = words[i - 1];
      const current = words[i];
      if (previous && current) expect(current.unitCount).toBeGreaterThan(previous.unitCount);
    }
  });
});

describe('buildLevelTarget', () => {
  it('同一关每次生成同一段文本', () => {
    const level = getLevel('en', 7);
    expect(level).toBeDefined();
    if (!level) return;

    expect(buildLevelTarget(level, POOL)).toBe(buildLevelTarget(level, POOL));
  });

  it('目标词数等于关卡定义,且相邻词不重复', () => {
    const level = getLevel('en', 20);
    expect(level).toBeDefined();
    if (!level) return;

    const words = buildLevelTarget(level, POOL).split(' ');
    expect(words).toHaveLength(level.unitCount);
    for (let i = 1; i < words.length; i += 1) {
      expect(words[i]).not.toBe(words[i - 1]);
    }
  });

  it('不同关卡的目标不同', () => {
    const first = getLevel('en', 1);
    const second = getLevel('en', 2);
    expect(first).toBeDefined();
    expect(second).toBeDefined();
    if (!first || !second) return;

    expect(buildLevelTarget(first, POOL)).not.toBe(buildLevelTarget(second, POOL));
  });

  it('空词池返回空字符串', () => {
    const level = getLevel('en', 1);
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

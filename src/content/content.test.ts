import { describe, expect, it } from 'vitest';

import {
  CORPORA,
  EN_ALL_WORDS,
  EN_COMMON_WORDS,
  EN_EXTENDED_WORDS,
  EN_FUNCTION_WORDS,
  EN_TEXTS,
  getEnglishText,
} from './index';

describe('英文词表(§11.1 M1)', () => {
  it('常用 200 + 次常用 400 = 600 个不重复单词', () => {
    expect(EN_COMMON_WORDS).toHaveLength(200);
    expect(EN_EXTENDED_WORDS).toHaveLength(400);
    expect(EN_ALL_WORDS).toHaveLength(600);
    expect(new Set(EN_ALL_WORDS).size).toBe(600);
  });

  it('常用与次常用没有交集', () => {
    const extended = new Set(EN_EXTENDED_WORDS);
    const overlap = EN_COMMON_WORDS.filter((word) => extended.has(word));
    expect(overlap).toEqual([]);
  });

  it('功能词是常用词的子集,不是额外词条', () => {
    expect(EN_FUNCTION_WORDS.length).toBeGreaterThanOrEqual(50);
    const common = new Set(EN_COMMON_WORDS);
    expect(EN_FUNCTION_WORDS.every((word) => common.has(word))).toBe(true);
  });

  it('全部是小写英文单词,不含空格/标点/数字', () => {
    for (const word of EN_ALL_WORDS) {
      expect(word).toMatch(/^[a-z]+$/);
      expect(word.length).toBeGreaterThan(0);
    }
  });

  it('每个单词长度合理(方便打字,不塞超长词)', () => {
    for (const word of EN_ALL_WORDS) {
      expect(word.length).toBeLessThanOrEqual(16);
    }
  });
});

describe('英文短文(§11.1 M1)', () => {
  it('5 段,id 不重复', () => {
    expect(EN_TEXTS).toHaveLength(5);
    expect(new Set(EN_TEXTS.map((text) => text.id)).size).toBe(5);
  });

  it('每段 100-200 词,足够撑起长文本滚动', () => {
    for (const text of EN_TEXTS) {
      const words = text.text.split(' ').filter((word) => word.length > 0);
      expect(words.length).toBeGreaterThanOrEqual(100);
      expect(words.length).toBeLessThanOrEqual(200);
      expect(text.text.length).toBeGreaterThan(500);
    }
  });

  it('单段纯 ASCII、无换行、无连续空格、无首尾空格', () => {
    for (const text of EN_TEXTS) {
      expect(text.text).not.toMatch(/[^\x20-\x7e]/);
      expect(text.text).not.toContain('\n');
      expect(text.text).not.toContain('  ');
      expect(text.text).toBe(text.text.trim());
    }
  });

  it('都标注自写来源', () => {
    for (const text of EN_TEXTS) {
      expect(text.author).toBe('TypingTyping');
      expect(text.source).toBe('自写');
      expect(text.title.length).toBeGreaterThan(0);
    }
  });

  it('getEnglishText 能按 id 取到', () => {
    const first = EN_TEXTS[0];
    expect(first).toBeDefined();
    if (first) {
      expect(getEnglishText(first.id)?.title).toBe(first.title);
    }
    expect(getEnglishText('missing')).toBeUndefined();
  });
});

describe('语料索引', () => {
  it('已登记英文词表与英文短文', () => {
    expect(CORPORA.map((corpus) => corpus.id)).toEqual(['en-words', 'en-texts']);
    expect(CORPORA.every((corpus) => corpus.language === 'en')).toBe(true);
  });
});

import { describe, expect, it } from 'vitest';

import {
  DURATION_OPTIONS,
  isDurationSec,
  isLanguage,
  isPracticeMode,
  isWordCount,
  LANGUAGES,
  PRACTICE_MODES,
  WORD_COUNTS,
} from './types';

describe('LANGUAGES', () => {
  it('包含中英两种语言', () => {
    expect(LANGUAGES).toEqual(['en', 'zh']);
  });

  it('isLanguage 只接受全集内的值', () => {
    expect(isLanguage('en')).toBe(true);
    expect(isLanguage('zh')).toBe(true);
    expect(isLanguage('jp')).toBe(false);
    expect(isLanguage('')).toBe(false);
  });
});

describe('PRACTICE_MODES', () => {
  it('包含单词、限时、文本三种模式', () => {
    expect(PRACTICE_MODES).toEqual(['words', 'time', 'text']);
  });

  it('isPracticeMode 只接受全集内的值', () => {
    expect(isPracticeMode('words')).toBe(true);
    expect(isPracticeMode('time')).toBe(true);
    expect(isPracticeMode('text')).toBe(true);
    expect(isPracticeMode('quote')).toBe(false);
  });
});

describe('M1 模式档位', () => {
  it('单词模式有 10 / 25 / 50 词', () => {
    expect(WORD_COUNTS).toEqual([10, 25, 50]);
    expect(isWordCount(25)).toBe(true);
    expect(isWordCount(30)).toBe(false);
    expect(isWordCount('25')).toBe(false);
  });

  it('限时模式有 15 / 30 / 60 / 120 秒', () => {
    expect(DURATION_OPTIONS).toEqual([15, 30, 60, 120]);
    expect(isDurationSec(120)).toBe(true);
    expect(isDurationSec(45)).toBe(false);
  });
});

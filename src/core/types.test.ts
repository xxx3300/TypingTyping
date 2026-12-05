import { describe, expect, it } from 'vitest';

import {
  isLanguage,
  isRunKind,
  isStarRating,
  LANGUAGES,
  RUN_KINDS,
  STAR_RATINGS,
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
    expect(isLanguage(null)).toBe(false);
  });
});

describe('RUN_KINDS', () => {
  it('M5 起有关卡 / 自定义文本 / 专项 / 旧无尽', () => {
    expect(RUN_KINDS).toEqual(['level', 'custom', 'drill', 'endless']);
  });

  it('isRunKind 只接受全集内的值', () => {
    expect(isRunKind('level')).toBe(true);
    expect(isRunKind('drill')).toBe(true);
    expect(isRunKind('endless')).toBe(true);
    expect(isRunKind('words')).toBe(false);
    expect(isRunKind(1)).toBe(false);
  });
});

describe('STAR_RATINGS', () => {
  it('星级只允许 1–5', () => {
    expect(STAR_RATINGS).toEqual([1, 2, 3, 4, 5]);
    expect(isStarRating(1)).toBe(true);
    expect(isStarRating(5)).toBe(true);
    expect(isStarRating(0)).toBe(false);
    expect(isStarRating(6)).toBe(false);
    expect(isStarRating('5')).toBe(false);
  });
});

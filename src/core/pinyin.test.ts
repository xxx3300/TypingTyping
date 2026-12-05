import { describe, expect, it } from 'vitest';

import { isValidPinyinSyllable, splitPinyin, tonelessSyllable } from './pinyin';

describe('tonelessSyllable', () => {
  it('去掉声调', () => {
    expect(tonelessSyllable('nǐ')).toBe('ni');
    expect(tonelessSyllable('hǎo')).toBe('hao');
    expect(tonelessSyllable('zhōng')).toBe('zhong');
    expect(tonelessSyllable('ér')).toBe('er');
    expect(tonelessSyllable('de')).toBe('de');
  });

  it('ü 写作 v,方便英文键盘输入', () => {
    expect(tonelessSyllable('nǚ')).toBe('nv');
    expect(tonelessSyllable('lǜ')).toBe('lv');
    expect(tonelessSyllable('jü')).toBe('jv');
  });

  it('轻声没有声调符号,原样保留', () => {
    expect(tonelessSyllable('ma')).toBe('ma');
    expect(tonelessSyllable('zi')).toBe('zi');
  });
});

describe('splitPinyin', () => {
  it('按空格拆音节,忽略首尾空白', () => {
    expect(splitPinyin('  nǐ hǎo  ')).toEqual(['nǐ', 'hǎo']);
    expect(splitPinyin('')).toEqual([]);
    expect(splitPinyin('   ')).toEqual([]);
  });
});

describe('isValidPinyinSyllable', () => {
  it('接受带声调拼音', () => {
    expect(isValidPinyinSyllable('nǐ')).toBe(true);
    expect(isValidPinyinSyllable('nǚ')).toBe(true);
    expect(isValidPinyinSyllable('de')).toBe(true);
  });

  it('拒绝数字声调、空格与标点', () => {
    expect(isValidPinyinSyllable('ni3')).toBe(false);
    expect(isValidPinyinSyllable('nǐ hǎo')).toBe(false);
    expect(isValidPinyinSyllable('，')).toBe(false);
    expect(isValidPinyinSyllable('')).toBe(false);
  });
});

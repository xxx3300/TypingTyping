import { describe, expect, it } from 'vitest';

import { normalizeWhitespace, splitChars } from './text';

describe('splitChars', () => {
  it('英文按字符拆分', () => {
    expect(splitChars('abc')).toEqual(['a', 'b', 'c']);
  });

  it('空字符串得到空数组', () => {
    expect(splitChars('')).toEqual([]);
  });

  it('代理对按一个码点算,不会把 emoji 拆成两个', () => {
    const chars = splitChars('a🌧b');
    expect(chars).toHaveLength(3);
    expect(chars[1]).toBe('🌧');
  });
});

describe('normalizeWhitespace', () => {
  it('统一换行、压缩空格、去空行', () => {
    expect(normalizeWhitespace('  hello   world  \r\n\r\n\r\nnext\tline \n')).toBe(
      'hello world\nnext line',
    );
  });

  it('全角空格与不换行空格转普通空格', () => {
    expect(normalizeWhitespace('你好\u3000世界\u00a0！')).toBe('你好 世界 ！');
  });

  it('纯空白得到空字符串', () => {
    expect(normalizeWhitespace(' \n\t ')).toBe('');
  });
});

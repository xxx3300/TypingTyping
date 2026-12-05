import { describe, expect, it } from 'vitest';

import { findLineIndex, wrapChars } from './lines';

function reconstruct(chars: readonly string[], lines: readonly { start: number; end: number }[]): string {
  return lines.map((line) => chars.slice(line.start, line.end).join('')).join('');
}

describe('wrapChars', () => {
  it('空文本没有行', () => {
    expect(wrapChars([], 20)).toEqual([]);
  });

  it('短文本只有一行', () => {
    const chars = Array.from('hello');
    expect(wrapChars(chars, 20)).toEqual([{ start: 0, end: 5 }]);
    expect(findLineIndex([{ start: 0, end: 5 }], 3)).toBe(0);
  });

  it('不增删字符,所有行拼起来等于原文', () => {
    const text =
      'A keyboard is a strange kind of tool. It disappears when it works well and becomes the center of attention when it does not.';
    const chars = Array.from(text);
    const lines = wrapChars(chars, 24);

    expect(reconstruct(chars, lines)).toBe(text);
    for (const line of lines) {
      expect(line.end - line.start).toBeLessThanOrEqual(24);
      expect(line.end).toBeGreaterThan(line.start);
    }
  });

  it('优先在空格后断行,不把普通单词劈开', () => {
    const chars = Array.from('alpha beta gamma delta');
    const lines = wrapChars(chars, 12);
    const pieces = lines.map((line) => chars.slice(line.start, line.end).join(''));

    expect(pieces[0]).toBe('alpha beta ');
    expect(pieces.every((piece) => !piece.startsWith(' '))).toBe(true);
  });

  it('超长单词硬切', () => {
    const chars = Array.from('abcdefghijklmnopqrstuvwxyz');
    const lines = wrapChars(chars, 10);
    expect(lines.map((line) => line.end - line.start)).toEqual([10, 10, 6]);
    expect(reconstruct(chars, lines)).toBe('abcdefghijklmnopqrstuvwxyz');
  });

  it('显式换行一定断行', () => {
    const chars = Array.from('one\ntwo\nthree');
    const lines = wrapChars(chars, 20);
    const pieces = lines.map((line) => chars.slice(line.start, line.end).join(''));
    expect(pieces).toEqual(['one\n', 'two\n', 'three']);
  });

  it('每行字符数有下限,不会死循环', () => {
    const chars = Array.from('abcdefghijkl');
    const lines = wrapChars(chars, 1);
    expect(lines.length).toBeGreaterThan(0);
    expect(reconstruct(chars, lines)).toBe('abcdefghijkl');
  });

  it('不开启避头尾时,标点可能落到行首', () => {
    const chars = Array.from('一二三四五六七八，九十');
    const lines = wrapChars(chars, 8);
    expect(chars.slice(lines[0]?.start ?? 0, lines[0]?.end ?? 0).join('')).toBe('一二三四五六七八');
  });
});

describe('wrapChars · 中文避头尾', () => {
  it('行首的收尾标点留在上一行', () => {
    const chars = Array.from('一二三四五六七八，九十');
    const lines = wrapChars(chars, 8, { hangingPunctuation: true });
    expect(chars.slice(0, lines[0]?.end ?? 0).join('')).toBe('一二三四五六七八，');
    expect(chars[lines[1]?.start ?? 0]).toBe('九');
  });

  it('行尾的开引号推到下一行', () => {
    const chars = Array.from('一二三四五六七（九十');
    const lines = wrapChars(chars, 8, { hangingPunctuation: true });
    expect(chars.slice(0, lines[0]?.end ?? 0).join('')).toBe('一二三四五六七');
    expect(chars[lines[1]?.start ?? 0]).toBe('（');
  });

  it('不会无限加长,仍然不增删字符', () => {
    const text = '天刚亮的时候，窗外的颜色还带着一点灰，像一块没有洗干净的布。';
    const chars = Array.from(text);
    const lines = wrapChars(chars, 15, { hangingPunctuation: true });
    expect(reconstruct(chars, lines)).toBe(text);
    for (const line of lines) {
      expect(line.end - line.start).toBeLessThanOrEqual(16);
    }
  });
});

describe('findLineIndex', () => {
  const lines = [
    { start: 0, end: 10 },
    { start: 10, end: 20 },
    { start: 20, end: 25 },
  ];

  it('光标在行内返回该行', () => {
    expect(findLineIndex(lines, 0)).toBe(0);
    expect(findLineIndex(lines, 9)).toBe(0);
    expect(findLineIndex(lines, 15)).toBe(1);
  });

  it('光标正好在换行处归到下一行行首', () => {
    expect(findLineIndex(lines, 10)).toBe(1);
    expect(findLineIndex(lines, 20)).toBe(2);
  });

  it('光标在文本末尾归到最后一行', () => {
    expect(findLineIndex(lines, 25)).toBe(2);
  });

  it('空行数组返回 0', () => {
    expect(findLineIndex([], 10)).toBe(0);
  });
});

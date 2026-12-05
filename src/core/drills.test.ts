import { describe, expect, it } from 'vitest';

import {
  DRILL_GROUPS,
  detectReversal,
  drillGroupsFor,
  getDrillGroup,
} from './drills';
import type { Keystroke, ZhUnit } from './types';

/** 构造一串按键:index 是目标下标,actual 是实际敲进去的内容 */
function strokes(
  actual: readonly string[],
  expected: readonly string[] = actual,
): Keystroke[] {
  return actual.map((ch, index) => ({
    t: index * 100,
    activeT: index * 100,
    index,
    expected: expected[index] ?? '',
    actual: ch,
    correct: ch === expected[index],
  }));
}

/** 每个音节三个字母的 test 单元 */
function unitsOf(width: number, count: number): ZhUnit[] {
  return Array.from({ length: count }, (_, index) => ({
    charIndex: index,
    start: index * width,
    end: (index + 1) * width,
  }));
}

describe('DRILL_GROUPS', () => {
  it('分组 id 唯一,中英分组齐全', () => {
    expect(new Set(DRILL_GROUPS.map((group) => group.id)).size).toBe(DRILL_GROUPS.length);
    expect(DRILL_GROUPS).toHaveLength(18);
    expect(drillGroupsFor('zh')).toHaveLength(13);
    expect(drillGroupsFor('en')).toHaveLength(5);
  });

  it('所有分组都有最小对立项,双写字母不参与检测', () => {
    for (const group of DRILL_GROUPS) {
      expect(group.members.length).toBeGreaterThanOrEqual(2);
      expect(group.label.length).toBeGreaterThan(0);
    }
    expect(getDrillGroup('en-double')?.detect).toBe(false);
    expect(getDrillGroup('en-vowels-o-i-u')?.detect).toBe(false);
    expect(getDrillGroup('zh-final-ie-ei')?.detect).toBe(true);
  });
});

describe('detectReversal · 拼音模式', () => {
  it('目标 ie、上屏 ei 计一次;达到 3 次与 10% 时提示 ie/ei', () => {
    const target = 'xiexiexie';
    const typed = ['x', 'e', 'i', 'x', 'e', 'i', 'x', 'e', 'i'];
    const result = detectReversal({
      language: 'zh',
      zhMode: 'pinyin',
      target,
      keystrokes: strokes(typed, Array.from(target)),
      units: unitsOf(3, 3),
      enabled: true,
    });

    expect(result?.group.id).toBe('zh-final-ie-ei');
    expect(result?.count).toBe(3);
    expect(result?.occurrences).toBe(3);
  });

  it('占比不到 10% 时不提示', () => {
    const syllables = Array.from({ length: 40 }, (_, index) => (index < 3 ? 'xei' : 'xie'));
    const target = syllables.join('');
    const expected = syllables.map((syllable) => (syllable === 'xei' ? 'xie' : syllable)).join('');
    const result = detectReversal({
      language: 'zh',
      zhMode: 'pinyin',
      target,
      keystrokes: strokes(Array.from(target), Array.from(expected)),
      units: unitsOf(3, 40),
      enabled: true,
    });

    expect(result).toBeNull();
  });

  it('声母打反:ji → qi 计入 j / q / x', () => {
    const target = 'jijiji';
    const typed = ['q', 'i', 'q', 'i', 'q', 'i'];
    const result = detectReversal({
      language: 'zh',
      zhMode: 'pinyin',
      target,
      keystrokes: strokes(typed, Array.from(target)),
      units: unitsOf(2, 3),
      enabled: true,
    });

    expect(result?.group.id).toBe('zh-initial-j-q-x');
    expect(result?.count).toBe(3);
  });

  it('关闭检测时永远返回 null', () => {
    const target = 'xiexiexie';
    const result = detectReversal({
      language: 'zh',
      zhMode: 'pinyin',
      target,
      keystrokes: strokes(['x', 'i', 'e'], Array.from(target)),
      units: unitsOf(3, 3),
      enabled: false,
    });
    expect(result).toBeNull();
  });
});

describe('detectReversal · 汉字模式', () => {
  it('用目标字与上屏字的注音推断:别(bié)→ 北(běi) 计一次', () => {
    const pinyinOfChar = (char: string): string | null =>
      char === '别' ? 'bié' : char === '北' ? 'běi' : null;

    const result = detectReversal({
      language: 'zh',
      zhMode: 'hanzi',
      target: '别别别',
      keystrokes: strokes(['北', '北', '北'], ['别', '别', '别']),
      targetPinyin: ['bié', 'bié', 'bié'],
      pinyinOfChar,
      enabled: true,
    });

    expect(result?.group.id).toBe('zh-final-ie-ei');
    expect(result?.count).toBe(3);
    expect(result?.occurrences).toBe(3);
  });

  it('声母长度不同也能推断:知(zhī)→ 资(zī) 计入 zh / z', () => {
    const result = detectReversal({
      language: 'zh',
      zhMode: 'hanzi',
      target: '知知知',
      keystrokes: strokes(['资', '资', '资'], ['知', '知', '知']),
      targetPinyin: ['zhī', 'zhī', 'zhī'],
      pinyinOfChar: (char) => (char === '资' ? 'zī' : null),
      enabled: true,
    });

    expect(result?.group.id).toBe('zh-initial-zh-z');
    expect(result?.count).toBe(3);
  });

  it('上屏字查不到注音时跳过,不产生假阳性', () => {
    const result = detectReversal({
      language: 'zh',
      zhMode: 'hanzi',
      target: '别别别',
      keystrokes: strokes(['鑫', '鑫', '鑫'], ['别', '别', '别']),
      targetPinyin: ['bié', 'bié', 'bié'],
      pinyinOfChar: () => null,
      enabled: true,
    });

    expect(result).toBeNull();
  });

  it('分母按目标文本里该组出现的次数,不按打错次数', () => {
    const target = `${'别'.repeat(39)}好`;
    const typed = `${'北'.repeat(3)}${'别'.repeat(36)}好`;
    const result = detectReversal({
      language: 'zh',
      zhMode: 'hanzi',
      target,
      keystrokes: strokes(Array.from(typed), Array.from(target)),
      targetPinyin: Array.from(target, (char) => (char === '别' ? 'bié' : 'hǎo')),
      pinyinOfChar: (char) => (char === '北' ? 'běi' : char === '别' ? 'bié' : null),
      enabled: true,
    });

    // 3 次 / 39 次出现 ≈ 7.7%,不到 10%
    expect(result).toBeNull();
  });
});

describe('detectReversal · 英文', () => {
  it('th → ht 达到阈值时提示 th / ht', () => {
    const target = 'the thin thread';
    const typed = ['h', 't', 'e', ' ', 'h', 't', 'i', 'n', ' ', 'h', 't', 'r', 'e', 'a', 'd'];
    const result = detectReversal({
      language: 'en',
      target,
      keystrokes: strokes(typed, Array.from(target)),
      enabled: true,
    });

    expect(result?.group.id).toBe('en-pair-th-ht');
    expect(result?.count).toBe(3);
  });

  it('双写字母不参与打反检测', () => {
    const target = 'letter letter letter';
    const typed = Array.from(target);
    const result = detectReversal({
      language: 'en',
      target,
      keystrokes: strokes(typed, Array.from(target)),
      enabled: true,
    });
    expect(result).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';

import {
  buildTimedTarget,
  buildWordsTarget,
  pickItem,
  pickWords,
  timedWordCount,
  type Rng,
} from './sampling';

/** 确定性随机源,让抽样测试可复现 */
function mulberry32(seed: number): Rng {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

const POOL = Array.from({ length: 30 }, (_, index) => `word${index}`);

describe('pickWords', () => {
  it('抽满指定数量且都来自词池', () => {
    const words = pickWords(POOL, 25, mulberry32(1));
    expect(words).toHaveLength(25);
    expect(words.every((word) => POOL.includes(word))).toBe(true);
  });

  it('一轮内洗牌袋不重复', () => {
    const words = pickWords(POOL, 30, mulberry32(2));
    expect(new Set(words).size).toBe(30);
  });

  it('相邻两个词不重复(含换袋交界)', () => {
    const words = pickWords(POOL, 200, mulberry32(3));
    for (let i = 1; i < words.length; i += 1) {
      expect(words[i]).not.toBe(words[i - 1]);
    }
  });

  it('count 超过词池大小时循环使用', () => {
    const words = pickWords(['a', 'b', 'c'], 10, mulberry32(4));
    expect(words).toHaveLength(10);
    expect(new Set(words)).toEqual(new Set(['a', 'b', 'c']));
  });

  it('空词池或非正数量返回空数组', () => {
    expect(pickWords([], 10, mulberry32(5))).toEqual([]);
    expect(pickWords(POOL, 0, mulberry32(6))).toEqual([]);
    expect(pickWords(POOL, -3, mulberry32(7))).toEqual([]);
  });

  it('词池只有一个词时也能抽满,不会死循环', () => {
    expect(pickWords(['only'], 4, mulberry32(8))).toEqual(['only', 'only', 'only', 'only']);
  });

  it('过滤空词并去重', () => {
    const words = pickWords(['a', '', 'a', 'b'], 4, mulberry32(9));
    expect(new Set(words)).toEqual(new Set(['a', 'b']));
  });
});

describe('目标文本构建', () => {
  it('单词之间一个空格,结尾不带空格', () => {
    const target = buildWordsTarget(['a', 'b', 'c'], 3, mulberry32(10));
    expect(target.split(' ')).toHaveLength(3);
    expect(target.endsWith(' ')).toBe(false);
  });

  it('限时模式按约 4.2 词/秒预生成,至少 40 词', () => {
    expect(timedWordCount(15)).toBe(63);
    expect(timedWordCount(30)).toBe(126);
    expect(timedWordCount(120)).toBe(504);
    expect(timedWordCount(1)).toBe(40);
  });

  it('限时目标文本足够长', () => {
    const target = buildTimedTarget(POOL, 15, mulberry32(11));
    expect(target.split(' ')).toHaveLength(timedWordCount(15));
  });
});

describe('pickItem', () => {
  it('空数组返回 null', () => {
    expect(pickItem([], mulberry32(12))).toBeNull();
  });

  it('随机源返回 1 时取最后一项,不越界', () => {
    expect(pickItem(['a', 'b', 'c'], () => 1)).toBe('c');
  });

  it('随机源返回 0 时取第一项', () => {
    expect(pickItem(['a', 'b', 'c'], () => 0)).toBe('a');
  });
});

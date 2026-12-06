import { describe, expect, it } from 'vitest';

import {
  fingerForKey,
  getNewbieLesson,
  isNewbieLessonUnlocked,
  isNewbiePassed,
  KEYBOARD_ROWS,
  learnedKeysThrough,
  NEWBIE_LESSON_COUNT,
  NEWBIE_LESSONS,
  NEWBIE_PASS_ACCURACY,
  nextNewbieLessonId,
  textUsesLearnedKeys,
} from './newbie';

describe('新手村课程（M7）', () => {
  it('共 16 关：15 个对称键位关 + 1 个毕业关', () => {
    expect(NEWBIE_LESSON_COUNT).toBe(16);
    const pairs = NEWBIE_LESSONS.filter((lesson) => lesson.chapter !== 'finale');
    expect(pairs).toHaveLength(15);
    expect(pairs.every((lesson) => lesson.leftKey !== null && lesson.rightKey !== null)).toBe(
      true,
    );
    const finale = NEWBIE_LESSONS.at(-1);
    expect(finale?.chapter).toBe('finale');
    expect(finale?.leftKey).toBeNull();
    expect(finale?.rightKey).toBeNull();
  });

  it('关卡 id 连续，左右键位不重复', () => {
    const ids = NEWBIE_LESSONS.map((lesson) => lesson.id);
    expect(ids).toEqual(Array.from({ length: 16 }, (_, index) => index + 1));

    const keys = NEWBIE_LESSONS.flatMap((lesson) =>
      [lesson.leftKey, lesson.rightKey].filter((key): key is string => key !== null),
    );
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('15 关按左右手同一位置成对排列', () => {
    const expected = [
      ['f', 'j'],
      ['d', 'k'],
      ['s', 'l'],
      ['a', ';'],
      ['g', 'h'],
      ['e', 'i'],
      ['r', 'u'],
      ['w', 'o'],
      ['q', 'p'],
      ['t', 'y'],
      ['v', 'm'],
      ['c', ','],
      ['x', '.'],
      ['z', '/'],
      ['b', 'n'],
    ];
    const actual = NEWBIE_LESSONS.slice(0, 15).map((lesson) => [
      lesson.leftKey,
      lesson.rightKey,
    ]);
    expect(actual).toEqual(expected);
  });

  it('每关练习只使用已学键位，毕业关覆盖全部字母', () => {
    for (const lesson of NEWBIE_LESSONS) {
      expect(textUsesLearnedKeys(lesson.text, lesson.id), `第 ${lesson.id} 关`).toBe(true);
      expect(lesson.text).toMatch(/^[a-z ;,./]+$/);
    }

    const all = learnedKeysThrough(16);
    for (const ch of 'abcdefghijklmnopqrstuvwxyz') {
      expect(all.has(ch), `缺字母 ${ch}`).toBe(true);
    }
    expect(all.has(';')).toBe(true);
    expect(all.has(',')).toBe(true);
    expect(all.has('.')).toBe(true);
    expect(all.has('/')).toBe(true);
  });

  it('顺序解锁：第 1 关永远开放，完成上一关才开下一关', () => {
    const none = new Set<number>();
    expect(isNewbieLessonUnlocked(1, none)).toBe(true);
    expect(isNewbieLessonUnlocked(2, none)).toBe(false);
    expect(isNewbieLessonUnlocked(2, new Set([1]))).toBe(true);
    expect(isNewbieLessonUnlocked(16, new Set([15]))).toBe(true);
    expect(isNewbieLessonUnlocked(16, new Set([1, 2, 3]))).toBe(false);
  });

  it('下一关取第一个未完成项，全完成返回 null', () => {
    expect(nextNewbieLessonId(new Set())).toBe(1);
    expect(nextNewbieLessonId(new Set([1, 2]))).toBe(3);
    expect(nextNewbieLessonId(new Set(Array.from({ length: 16 }, (_, i) => i + 1)))).toBeNull();
  });

  it('达标线为准确率 ≥ 95%', () => {
    expect(NEWBIE_PASS_ACCURACY).toBe(95);
    expect(isNewbiePassed(94.9)).toBe(false);
    expect(isNewbiePassed(95)).toBe(true);
    expect(isNewbiePassed(100)).toBe(true);
    expect(isNewbiePassed(Number.NaN)).toBe(false);
  });

  it('按 id 取关，越界返回 undefined', () => {
    expect(getNewbieLesson(1)?.title).toContain('F / J');
    expect(getNewbieLesson(16)?.chapter).toBe('finale');
    expect(getNewbieLesson(0)).toBeUndefined();
    expect(getNewbieLesson(17)).toBeUndefined();
  });

  it('键盘三排覆盖 26 字母与 ; , . /，指法映射左右手正确', () => {
    const keys = KEYBOARD_ROWS.flat();
    expect(keys).toHaveLength(30);
    expect(new Set(keys).size).toBe(30);
    for (const ch of 'abcdefghijklmnopqrstuvwxyz') {
      expect(keys).toContain(ch);
    }

    expect(fingerForKey('f')).toEqual({ hand: 'left', finger: 'index' });
    expect(fingerForKey('j')).toEqual({ hand: 'right', finger: 'index' });
    expect(fingerForKey('a')).toEqual({ hand: 'left', finger: 'pinky' });
    expect(fingerForKey(';')).toEqual({ hand: 'right', finger: 'pinky' });
    expect(fingerForKey('b')).toEqual({ hand: 'left', finger: 'index' });
    expect(fingerForKey('n')).toEqual({ hand: 'right', finger: 'index' });
    expect(fingerForKey(',')).toEqual({ hand: 'right', finger: 'middle' });
    expect(fingerForKey('.')).toEqual({ hand: 'right', finger: 'ring' });
    expect(fingerForKey('/')).toEqual({ hand: 'right', finger: 'pinky' });
    expect(fingerForKey('?')).toBeNull();
  });
});

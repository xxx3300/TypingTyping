import { describe, expect, it } from 'vitest';

import {
  COMBO_LINES,
  ERROR_LINES,
  GREET_LINES,
  HOME_LINES,
  pickLine,
  RECORD_LINES,
  RESULT_HIGH_LINES,
  RESULT_LOW_LINES,
} from './pet-lines';

const SCENES = {
  HOME_LINES,
  COMBO_LINES,
  RECORD_LINES,
  ERROR_LINES,
  GREET_LINES,
  RESULT_HIGH_LINES,
  RESULT_LOW_LINES,
} as const;

describe('宠物台词库(M11)', () => {
  for (const [name, pool] of Object.entries(SCENES)) {
    it(`${name} 至少 50 条、无空行、无重复`, () => {
      expect(pool.length).toBeGreaterThanOrEqual(50);
      expect(pool.every((line) => line.trim().length > 0)).toBe(true);
      expect(new Set(pool).size).toBe(pool.length);
      // 气泡文案统一以颜文字收尾，不能再用句号 / 问号 / 叹号 / 省略号
      expect(pool.every((line) => !/[。！？…]$/.test(line))).toBe(true);
      expect(pool.every((line) => /[)）✧y*ノง]$/.test(line))).toBe(true);
    });
  }

  it('pickLine 尽量避免重复上一句', () => {
    const pool = ['a', 'b', 'c'] as const;
    for (let index = 0; index < 20; index += 1) {
      expect(pickLine(pool, 'a')).not.toBe('a');
    }
  });

  it('空池返回空串', () => {
    expect(pickLine([])).toBe('');
  });
});

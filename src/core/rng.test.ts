import { describe, expect, it } from 'vitest';

import { createSeededRng } from './rng';

describe('createSeededRng', () => {
  it('同一个 seed 得到同一串数', () => {
    const a = createSeededRng(20261204);
    const b = createSeededRng(20261204);
    const first = Array.from({ length: 10 }, () => a());
    const second = Array.from({ length: 10 }, () => b());

    expect(first).toEqual(second);
  });

  it('不同 seed 得到不同的序列', () => {
    const a = createSeededRng(1);
    const b = createSeededRng(2);

    expect(a()).not.toBe(b());
  });

  it('输出始终落在 [0, 1)', () => {
    const rng = createSeededRng(42);
    for (let i = 0; i < 1_000; i += 1) {
      const value = rng();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it('不会一开始就卡在同一个值', () => {
    const rng = createSeededRng(7);
    const values = new Set(Array.from({ length: 20 }, () => rng()));
    expect(values.size).toBeGreaterThan(10);
  });
});

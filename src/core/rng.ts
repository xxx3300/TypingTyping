/**
 * 可复现的随机源。
 *
 * 关卡目标必须每次打开都一样,所以关卡用固定 seed 的伪随机;
 * 无尽模式用 Math.random。
 */

/** 随机源:返回 [0, 1) */
export type Rng = () => number;

/**
 * mulberry32:小、快、足够稳定的 32 位 PRNG。
 * 同一个 seed 永远得到同一串数,用于生成固定关卡文本。
 */
export function createSeededRng(seed: number): Rng {
  let state = seed >>> 0;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

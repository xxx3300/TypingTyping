import type { Rng } from './rng';

export type { Rng } from './rng';

/**
 * 语料抽样。
 *
 * 纯函数 + 外部注入随机源,测试里可以给确定序列,UI 里传 Math.random。
 * 用「洗牌袋」而不是每次独立随机:一轮内不重复,连续两轮交界处也避免
 * 同一个词紧挨着出现。
 */

/** Fisher-Yates 洗牌,返回新数组 */
function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.min(i, Math.max(0, Math.floor(rng() * (i + 1))));
    const current = result[i];
    const target = result[j];
    if (current !== undefined && target !== undefined) {
      result[i] = target;
      result[j] = current;
    }
  }
  return result;
}

/**
 * 从词池里抽 count 个词。
 * - 词池为空返回空数组
 * - count 大于词池时会循环使用,但相邻不重复
 */
export function pickWords(pool: readonly string[], count: number, rng: Rng): string[] {
  const unique = Array.from(new Set(pool.filter((word) => word.length > 0)));
  if (unique.length === 0 || count <= 0) return [];

  const result: string[] = [];
  let bag: string[] = [];
  let previous: string | null = null;

  while (result.length < count) {
    if (bag.length === 0) {
      bag = shuffle(unique, rng);
      // 新一轮的最后一个词(下一个被 pop 出来的)不要和上一轮末尾重复
      const last = bag[bag.length - 1];
      if (previous !== null && last === previous && bag.length > 1) {
        const first = bag[0];
        if (first !== undefined) {
          bag[0] = last;
          bag[bag.length - 1] = first;
        }
      }
    }

    let word = bag.pop();
    if (word === undefined) break;

    // 极端情况下(池子只有 1 个词)允许重复,避免死循环
    if (word === previous && bag.length > 0) {
      const replacement = bag.pop();
      if (replacement !== undefined) {
        bag.push(word);
        word = replacement;
      }
    }

    result.push(word);
    previous = word;
  }

  return result;
}

/** 单词模式的目标文本:词之间一个空格,结尾不带空格 */
export function buildWordsTarget(pool: readonly string[], count: number, rng: Rng): string {
  return pickWords(pool, count, rng).join(' ');
}

/** 限时模式预生成多少个词:按每秒约 4.2 词留足余量,避免高手把文本打空 */
export function timedWordCount(durationSec: number): number {
  return Math.max(40, Math.ceil(durationSec * 4.2));
}

/** 限时模式的目标文本 */
export function buildTimedTarget(
  pool: readonly string[],
  durationSec: number,
  rng: Rng,
): string {
  return buildWordsTarget(pool, timedWordCount(durationSec), rng);
}

/** 从数组里随机取一项;空数组返回 null */
export function pickItem<T>(items: readonly T[], rng: Rng): T | null {
  if (items.length === 0) return null;
  const index = Math.min(items.length - 1, Math.max(0, Math.floor(rng() * items.length)));
  return items[index] ?? null;
}

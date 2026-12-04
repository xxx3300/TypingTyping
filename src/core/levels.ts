/**
 * 临时生成式关卡。
 *
 * M1.1 先把「首页 → 英文 → 20 关 + 无尽」的入口跑通:
 * - 每关词数递增,目标速度按 §8.3.1 的关卡序号递增
 * - 每关用固定 seed 抽词,同一关每次打开都是同一段目标
 * - 正式关卡内容、解锁与持久化仍在 M6
 */

import { createSeededRng } from './rng';
import { pickWords } from './sampling';
import type { LevelDefinition } from './types';

/** 20 关的单词数量,从热身到长段逐步加长 */
export const LEVEL_WORD_COUNTS = [
  30, 34, 38, 42, 46, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100, 105, 110, 115, 120,
] as const;

/** 关卡 seed 基数;每关再乘一个质数错开 */
const LEVEL_SEED_BASE = 20_261_204;

export const LEVEL_COUNT = LEVEL_WORD_COUNTS.length;

/** 20 个关卡定义 */
export const LEVELS: readonly LevelDefinition[] = LEVEL_WORD_COUNTS.map((wordCount, index) => {
  const id = index + 1;
  return {
    id,
    wordCount,
    seed: LEVEL_SEED_BASE + id * 7_919,
  };
});

/** 无尽模式一次预生成多少词(约 10 分钟以上,实际用不完) */
export const ENDLESS_WORD_COUNT = 1_200;

/** 按关卡序号取定义;越界返回 undefined */
export function getLevel(id: number): LevelDefinition | undefined {
  return LEVELS.find((level) => level.id === id);
}

/** 生成某一关的固定目标文本 */
export function buildLevelTarget(level: LevelDefinition, pool: readonly string[]): string {
  return pickWords(pool, level.wordCount, createSeededRng(level.seed)).join(' ');
}

/** 生成无尽模式的随机目标文本 */
export function buildEndlessTarget(pool: readonly string[], rng: () => number): string {
  return pickWords(pool, ENDLESS_WORD_COUNT, rng).join(' ');
}

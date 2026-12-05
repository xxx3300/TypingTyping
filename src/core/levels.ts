/**
 * 临时生成式关卡。
 *
 * M1.1 先把「首页 → 英文 → 20 关 + 无尽」的入口跑通;M3 起中文也走同一套
 * 20 关结构(字 → 词 → 短文),正式关卡内容、解锁与持久化仍在 M6。
 *
 * - 每关用固定 seed 抽词 / 抽字,同一关每次打开都是同一段目标
 * - 关卡目标速度仍按 §8.3.1 的关卡序号递增,中英共用同一条编号
 */

import { createSeededRng } from './rng';
import { pickWords } from './sampling';
import type { Language, LevelDefinition } from './types';

/** 新手村固定文本：中英入口共用同一篇，不参与关卡星级与 PB */
export const NEWBIE_TEXT =
  'the quick brown fox jumps over the lazy dog and keeps running through the quiet morning light';

/** 英文 20 关的单词数量,从热身到长段逐步加长 */
export const LEVEL_WORD_COUNTS = [
  30, 34, 38, 42, 46, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100, 105, 110, 115, 120,
] as const;

/** 关卡 seed 基数;每关再乘一个质数错开 */
const LEVEL_SEED_BASE = 20_261_204;

export const LEVEL_COUNT = LEVEL_WORD_COUNTS.length;

/** 英文 20 个关卡定义 */
export const LEVELS: readonly LevelDefinition[] = LEVEL_WORD_COUNTS.map((unitCount, index) => {
  const id = index + 1;
  return {
    id,
    language: 'en',
    unitCount,
    seed: LEVEL_SEED_BASE + id * 7_919,
  };
});

/** 中文前 5 关练常用字,每关字数 */
const ZH_CHAR_COUNTS = [20, 24, 28, 32, 36] as const;

/** 中文第 6–12 关练常用词,每关词数 */
const ZH_WORD_COUNTS = [8, 10, 12, 14, 16, 18, 20] as const;

/**
 * 中文 20 关:
 * 1–5 常用字,6–12 常用词,13–19 各一篇短文,20 是一篇约 500 字的长文。
 */
export const ZH_LEVELS: readonly LevelDefinition[] = [
  ...ZH_CHAR_COUNTS.map((unitCount, index) => ({
    id: index + 1,
    language: 'zh' as const,
    unitCount,
    seed: LEVEL_SEED_BASE + 11_000 + (index + 1) * 7_919,
    zhKind: 'chars' as const,
  })),
  ...ZH_WORD_COUNTS.map((unitCount, index) => ({
    id: index + 6,
    language: 'zh' as const,
    unitCount,
    seed: LEVEL_SEED_BASE + 13_000 + (index + 6) * 7_919,
    zhKind: 'words' as const,
  })),
  ...Array.from({ length: 8 }, (_, index) => ({
    id: index + 13,
    language: 'zh' as const,
    unitCount: index === 7 ? 0 : 1,
    seed: LEVEL_SEED_BASE + 17_000 + (index + 13) * 7_919,
    zhKind: 'text' as const,
  })),
];

/** 按语言取 20 关定义 */
export function levelsFor(language: Language): readonly LevelDefinition[] {
  return language === 'zh' ? ZH_LEVELS : LEVELS;
}

/** 按语言与关卡序号取定义;越界返回 undefined */
export function getLevel(language: Language, id: number): LevelDefinition | undefined {
  return levelsFor(language).find((level) => level.id === id);
}

/** 无尽模式一次预生成多少词(约 10 分钟以上,实际用不完) */
export const ENDLESS_WORD_COUNT = 1_200;

/** 生成英文某一关的固定目标文本 */
export function buildLevelTarget(level: LevelDefinition, pool: readonly string[]): string {
  return pickWords(pool, level.unitCount, createSeededRng(level.seed)).join(' ');
}

/** 生成英文无尽模式的随机目标文本 */
export function buildEndlessTarget(pool: readonly string[], rng: () => number): string {
  return pickWords(pool, ENDLESS_WORD_COUNT, rng).join(' ');
}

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

/** 英文每关统一约 50 词(2026-12-06 用户要求:各关长度大致相同) */
export const LEVEL_WORDS_PER_LEVEL = 50;

/** 英文 20 关的单词数量,每关一致 */
export const LEVEL_WORD_COUNTS: readonly number[] = Array.from(
  { length: 20 },
  () => LEVEL_WORDS_PER_LEVEL,
);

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

/** 中文每关目标汉字数:50–100 字区间内,各关保持同一档 */
export const ZH_CHARS_PER_LEVEL = 70;

/** 中文第 6–12 关用词数凑到约 70 字(常用词平均 2 字左右) */
const ZH_WORDS_PER_LEVEL = 30;

/**
 * 中文 20 关:
 * 1–5 常用字,6–12 常用词,13–20 各一篇 50–100 字的短文。
 * 2026-12-06 用户要求:各关长度大致相同,不再从 20 字爬到 526 字。
 */
export const ZH_LEVELS: readonly LevelDefinition[] = [
  ...Array.from({ length: 5 }, (_, index) => ({
    id: index + 1,
    language: 'zh' as const,
    unitCount: ZH_CHARS_PER_LEVEL,
    seed: LEVEL_SEED_BASE + 11_000 + (index + 1) * 7_919,
    zhKind: 'chars' as const,
  })),
  ...Array.from({ length: 7 }, (_, index) => ({
    id: index + 6,
    language: 'zh' as const,
    unitCount: ZH_WORDS_PER_LEVEL,
    seed: LEVEL_SEED_BASE + 13_000 + (index + 6) * 7_919,
    zhKind: 'words' as const,
  })),
  ...Array.from({ length: 8 }, (_, index) => ({
    id: index + 13,
    language: 'zh' as const,
    unitCount: ZH_CHARS_PER_LEVEL,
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

/**
 * 正式闯关语料（M6）。
 *
 * 数据由开发期脚本从公版文本生成，应用只 import 这份 JSON，不做运行时 fetch。
 * 每个语言 100 章 × 10 关 = 1000 关；每关都是一段成品文本：
 * - 中文每关 50–100 个汉字，带逐字预注音
 * - 英文每关 54–92 词，纯 ASCII、无对话
 */

import { LEVEL_COUNT } from '../core/levels';
import type { Language, LevelChapter, LevelDefinition } from '../core/types';
import levelData from './level-texts.json';

interface RawLevelData {
  readonly zh: readonly LevelDefinition[];
  readonly en: readonly LevelDefinition[];
}

const data = levelData as RawLevelData;

/** 英文 1000 关 */
export const EN_LEVELS: readonly LevelDefinition[] = data.en;

/** 中文 1000 关 */
export const ZH_LEVELS: readonly LevelDefinition[] = data.zh;

/** 按语言取全部关卡 */
export function levelsFor(language: Language): readonly LevelDefinition[] {
  return language === 'zh' ? ZH_LEVELS : EN_LEVELS;
}

/** 按语言与关卡序号取定义；越界返回 undefined */
export function getLevel(language: Language, id: number): LevelDefinition | undefined {
  return levelsFor(language).find((level) => level.id === id);
}

/** 关卡所属章节；找不到返回 undefined */
export function chapterForLevel(
  language: Language,
  levelId: number,
): LevelChapter | undefined {
  return chaptersFor(language).find((chapter) =>
    chapter.levels.some((level) => level.id === levelId),
  );
}

/**
 * 按语言把 1000 关按章节分组。
 * 章节顺序与关卡顺序一致，每章固定 10 关。
 */
export function chaptersFor(language: Language): readonly LevelChapter[] {
  const grouped = new Map<string, LevelDefinition[]>();
  for (const level of levelsFor(language)) {
    const bucket = grouped.get(level.chapterId);
    if (bucket === undefined) {
      grouped.set(level.chapterId, [level]);
    } else {
      bucket.push(level);
    }
  }

  return Array.from(grouped.entries()).map(([id, levels]) => {
    const first = levels[0];
    if (first === undefined) {
      throw new Error(`关卡章节为空:${id}`);
    }
    return {
      id,
      language: first.language,
      title: first.chapterTitle,
      ...(first.chapterTitleZh === undefined ? {} : { titleZh: first.chapterTitleZh }),
      author: first.chapterAuthor,
      source: first.chapterSource,
      levels,
    };
  });
}

/** 语料自检：加载时立刻暴露数目错误，避免静默少关 */
if (EN_LEVELS.length !== LEVEL_COUNT || ZH_LEVELS.length !== LEVEL_COUNT) {
  throw new Error(
    `关卡语料数量错误：英文 ${EN_LEVELS.length} / 中文 ${ZH_LEVELS.length}，应为 ${LEVEL_COUNT}`,
  );
}

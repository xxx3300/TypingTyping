import type { Language } from '../core/types';
import enTextData from './en-texts.json';
import enWordData from './en-words.json';

/**
 * 内置语料索引。
 *
 * 硬约束:语料必须以 `import` 方式内联进 bundle,禁止运行时 `fetch()`
 * 读取本地文件——打包成 file:// 后会被浏览器拦截。
 *
 * M1 先接英文:600 个高频词 + 5 段自写短文。
 * 中文语料在 M3 接入,专项题库在 M5 接入。
 */

/** 语料展示信息 */
export interface CorpusMeta {
  /** 语料 id,写入 Session.contentId */
  readonly id: string;
  readonly language: Language;
  /** 设置页展示名称 */
  readonly label: string;
  /** 简短说明 */
  readonly description: string;
  readonly kind: 'words' | 'texts';
}

/** 一篇内置短文 */
export interface EnglishText {
  readonly id: string;
  readonly title: string;
  readonly author: string;
  readonly source: string;
  readonly text: string;
}

interface EnglishWordData {
  /** 常用 200 */
  readonly common: readonly string[];
  /** 次常用 400 */
  readonly extended: readonly string[];
  /** 功能词标记(是 common 的子集,不是额外 60 个) */
  readonly function: readonly string[];
}

const wordData = enWordData as EnglishWordData;
const texts = enTextData as readonly EnglishText[];

/** 常用词 200 */
export const EN_COMMON_WORDS: readonly string[] = wordData.common;

/** 次常用词 400 */
export const EN_EXTENDED_WORDS: readonly string[] = wordData.extended;

/** 功能词标记(用于专项/统计时识别,不额外扩大词池) */
export const EN_FUNCTION_WORDS: readonly string[] = wordData.function;

/**
 * 抽样用的完整英文词池。
 * 去重后再用,防止未来手工维护两份词表时出现重复项。
 */
export const EN_ALL_WORDS: readonly string[] = Array.from(
  new Set([...wordData.common, ...wordData.extended]),
);

/** 内置英文短文 5 段 */
export const EN_TEXTS: readonly EnglishText[] = texts;

/** 已接入的语料索引 */
export const CORPORA: readonly CorpusMeta[] = [
  {
    id: 'en-words',
    language: 'en',
    label: '英文高频词',
    description: '600 个常用英文词,单词模式随机抽样',
    kind: 'words',
  },
  {
    id: 'en-texts',
    language: 'en',
    label: '英文短文',
    description: '5 段自写短文,短文模式整段练习',
    kind: 'texts',
  },
];

/** 按 id 取一篇英文短文 */
export function getEnglishText(id: string): EnglishText | undefined {
  return EN_TEXTS.find((text) => text.id === id);
}

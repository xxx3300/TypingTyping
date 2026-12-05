import { splitPinyin } from '../core/pinyin';
import { createSeededRng } from '../core/rng';
import { pickWords } from '../core/sampling';
import { splitChars } from '../core/text';
import type { ChineseText, Language, LevelDefinition } from '../core/types';
import { isHanChar } from '../core/zh';
import { DRILL_TEXTS } from './drills';
import enTextData from './en-texts.json';
import enWordData from './en-words.json';
import zhCharsData from './zh-chars.json';
import zhTextsData from './zh-texts.json';
import zhWordsData from './zh-words.json';

/**
 * 内置语料索引。
 *
 * 硬约束:语料必须以 `import` 方式内联进 bundle,禁止运行时 `fetch()`
 * 读取本地文件——打包成 file:// 后会被浏览器拦截。
 *
 * M1 接英文:600 个高频词 + 5 段自写短文。
 * M3 接中文:498 个常用字、160 个常用词、8 段带注音短文(约 500 字的长文
 * 由前 4 段拼成)。专项题库在 M5 接入。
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
  readonly kind: 'words' | 'texts' | 'chars';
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

interface ChineseCharData {
  /** 常用字,按频次大致排序 */
  readonly text: string;
  /** 与 text 一一对应的带声调拼音 */
  readonly pinyin: string;
}

interface ChineseWordData {
  readonly word: string;
  readonly pinyin: string;
}

/** 一段中文原文 + 注音;注音与汉字顺序一一对应 */
export interface ChineseSource {
  readonly text: string;
  readonly pinyin: string;
}

const wordData = enWordData as EnglishWordData;
const texts = enTextData as readonly EnglishText[];
const zhChars = zhCharsData as ChineseCharData;
const zhWords = zhWordsData as readonly ChineseWordData[];
const zhTexts = zhTextsData as readonly ChineseText[];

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

/** 中文常用字(498 个,带注音) */
export const ZH_CHARS = zhChars;

/** 中文常用词(160 个,带注音) */
export const ZH_WORDS = zhWords;

/** 中文带注音短文 8 段 */
export const ZH_TEXTS: readonly ChineseText[] = zhTexts;

/** 专项题库与查询(数据在 content/drills.ts) */
export { DRILL_TEXTS, drillTextsFor, getDrillText } from './drills';

/** 中文单字池:字符 → 带声调拼音 */
const ZH_CHAR_PINYIN = new Map<string, string>((() => {
  const chars = splitChars(zhChars.text);
  const pinyins = zhChars.pinyin.trim().split(/\s+/);
  return chars.map((char, index) => [char, pinyins[index] ?? ''] as const);
})());

/** 中文词语池:词 → 带注音拼音串 */
const ZH_WORD_PINYIN = new Map<string, string>(zhWords.map((word) => [word.word, word.pinyin]));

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
  {
    id: 'zh-chars',
    language: 'zh',
    label: '中文常用字',
    description: '498 个常用字,字模式随机抽样',
    kind: 'chars',
  },
  {
    id: 'zh-words',
    language: 'zh',
    label: '中文常用词',
    description: '160 个常用词,词模式随机抽样',
    kind: 'words',
  },
  {
    id: 'zh-texts',
    language: 'zh',
    label: '中文短文',
    description: '8 段自写短文,带拼音注音',
    kind: 'texts',
  },
];

/** 按 id 取一篇英文短文 */
export function getEnglishText(id: string): EnglishText | undefined {
  return EN_TEXTS.find((text) => text.id === id);
}

/** 按 id 取一篇中文短文 */
export function getChineseText(id: string): ChineseText | undefined {
  return ZH_TEXTS.find((text) => text.id === id);
}

/** 把若干篇中文短文拼成一段,用换行分隔;pinyin 按汉字顺序拼接 */
export function joinChineseTexts(items: readonly ChineseText[]): ChineseSource {
  return {
    text: items.map((item) => item.text).join('\n'),
    pinyin: items.map((item) => item.pinyin).join(' '),
  };
}

/** 中文关卡 13–20 各用一篇短文,再按目标字数截取一段 */
function textsForLevel(levelId: number): readonly ChineseText[] {
  const index = Math.max(0, Math.min(ZH_TEXTS.length - 1, levelId - 13));
  const text = ZH_TEXTS[index];
  return text === undefined ? [] : [text];
}

/**
 * 把一段中文截到目标汉字数附近,尽量在标点处收尾。
 * 用于把 120–200 字的短文变成关卡需要的 50–100 字片段。
 */
function sliceChineseSource(source: ChineseSource, targetHan: number): ChineseSource {
  const chars = splitChars(source.text);
  const tokens = splitPinyin(source.pinyin);
  const pinyinByChar: (string | null)[] = [];
  let tokenIndex = 0;

  for (const char of chars) {
    if (isHanChar(char)) {
      pinyinByChar.push(tokens[tokenIndex] ?? null);
      tokenIndex += 1;
    } else {
      pinyinByChar.push(null);
    }
  }

  const totalHan = pinyinByChar.filter((token) => token !== null).length;
  const minHan = Math.max(50, targetHan - 15);
  const maxHan = Math.min(100, targetHan + 15);

  if (totalHan <= maxHan) {
    return source;
  }

  let hanCount = 0;
  let bestCut = -1;
  let bestDistance = Number.POSITIVE_INFINITY;
  const punctuation = /[。！？，；：、\n]/;

  for (let index = 0; index < chars.length; index += 1) {
    if (isHanChar(chars[index] ?? '')) hanCount += 1;
    const char = chars[index] ?? '';
    if (!punctuation.test(char)) continue;
    if (hanCount < minHan) continue;
    if (hanCount > maxHan) break;

    const distance = Math.abs(hanCount - targetHan);
    if (distance < bestDistance) {
      bestDistance = distance;
      bestCut = index + 1;
    }
  }

  if (bestCut < 0) {
    // 没有合适标点时按目标字数硬切,仍保证落在 50–100 字内
    let count = 0;
    for (let index = 0; index < chars.length; index += 1) {
      if (isHanChar(chars[index] ?? '')) count += 1;
      if (count >= targetHan) {
        bestCut = index + 1;
        break;
      }
    }
  }

  if (bestCut <= 0) return source;

  return {
    text: chars.slice(0, bestCut).join('').trim(),
    pinyin: pinyinByChar
      .slice(0, bestCut)
      .filter((token): token is string => token !== null)
      .join(' '),
  };
}

/** 生成中文某一关的原文与注音 */
export function buildChineseLevelSource(level: LevelDefinition): ChineseSource {
  if (level.zhKind === 'chars') {
    const rng = createSeededRng(level.seed);
    const chars = pickWords(Array.from(ZH_CHAR_PINYIN.keys()), level.unitCount, rng);
    return {
      text: chars.join(''),
      pinyin: chars.map((char) => ZH_CHAR_PINYIN.get(char) ?? '').join(' '),
    };
  }

  if (level.zhKind === 'words') {
    const rng = createSeededRng(level.seed);
    const words = pickWords(
      ZH_WORDS.map((word) => word.word),
      level.unitCount,
      rng,
    );
    return {
      text: words.join(' '),
      pinyin: words.map((word) => ZH_WORD_PINYIN.get(word) ?? '').join(' '),
    };
  }

  return sliceChineseSource(joinChineseTexts(textsForLevel(level.id)), level.unitCount);
}

/** 生成中文无尽模式的一段:随机 3 篇短文拼成整段 */
export function buildChineseEndlessSource(rng: () => number = Math.random): ChineseSource {
  const pool = ZH_TEXTS.slice();
  const picked: ChineseText[] = [];
  const count = Math.min(3, pool.length);

  for (let index = 0; index < count; index += 1) {
    const position = Math.min(pool.length - 1, Math.max(0, Math.floor(rng() * pool.length)));
    const [item] = pool.splice(position, 1);
    if (item !== undefined) picked.push(item);
  }

  return joinChineseTexts(picked);
}

/** 把「文本 + 注音」逐字塞进查找表;已存在的字不覆盖 */
function addPinyinTable(
  table: Map<string, string>,
  text: string,
  pinyin: string,
): void {
  const chars = splitChars(text);
  const tokens = splitPinyin(pinyin);
  let tokenIndex = 0;

  for (const ch of chars) {
    if (!isHanChar(ch)) continue;
    const token = tokens[tokenIndex];
    tokenIndex += 1;
    if (token === undefined) continue;
    if (!table.has(ch)) table.set(ch, token);
  }
}

/**
 * 汉字 → 带声调拼音,给打反检测做推断用(§10.3)。
 *
 * 同一字多音时优先采用词 / 短文里的上下文读音,单字表最后兜底;
 * 仍然只是推断,不保证与用户心里读的音一致。
 */
export function buildChinesePinyinLookup(): ReadonlyMap<string, string> {
  const table = new Map<string, string>();

  for (const entry of ZH_WORDS) addPinyinTable(table, entry.word, entry.pinyin);
  for (const text of ZH_TEXTS) addPinyinTable(table, text.text, text.pinyin);
  for (const drill of DRILL_TEXTS) {
    if (drill.language === 'zh' && drill.pinyin !== undefined) {
      addPinyinTable(table, drill.text, drill.pinyin);
    }
  }
  addPinyinTable(table, ZH_CHARS.text, ZH_CHARS.pinyin);

  return table;
}

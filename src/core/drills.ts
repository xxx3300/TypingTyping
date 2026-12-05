/**
 * 专项练习与打反检测(§10.3)。
 *
 * 专项按「最小对立项」分组:中文韵母 / 声母、英文易混组合。
 * 打反检测是**推断**,不是精确观测按键:
 * - 拼音模式能直接看到上屏字母,逐音节比对韵母 / 声母;
 * - 汉字模式只能拿到上屏汉字,用目标字与上屏字的预注音推断;
 * - 上屏字不在语料里时无法推断,直接跳过,不产生假阳性。
 *
 * 阈值:同一组单局被推断 ≥ 3 次,且 ≥ 该组在目标文本中出现次数的 10%。
 * 只有开启检测、且这一局不是专项 / 引导时才会计数。
 */

import { splitChars } from './text';
import type {
  DrillCategory,
  DrillGroup,
  DrillGroupId,
  DrillText,
  Keystroke,
  Language,
  ZhMode,
  ZhUnit,
} from './types';
import { isHanChar } from './zh';
import { tonelessSyllable } from './pinyin';

/** 全部专项分组。顺序即题库与界面顺序 */
export const DRILL_GROUPS: readonly DrillGroup[] = [
  {
    id: 'zh-final-ie-ei',
    language: 'zh',
    category: 'zh-final',
    label: 'ie / ei',
    members: ['ie', 'ei'],
    detect: true,
  },
  {
    id: 'zh-final-ing-in',
    language: 'zh',
    category: 'zh-final',
    label: 'ing / in',
    members: ['ing', 'in'],
    detect: true,
  },
  {
    id: 'zh-final-ang-an',
    language: 'zh',
    category: 'zh-final',
    label: 'ang / an',
    members: ['ang', 'an'],
    detect: true,
  },
  {
    id: 'zh-final-eng-en',
    language: 'zh',
    category: 'zh-final',
    label: 'eng / en',
    members: ['eng', 'en'],
    detect: true,
  },
  {
    id: 'zh-final-ong-eng',
    language: 'zh',
    category: 'zh-final',
    label: 'ong / eng',
    members: ['ong', 'eng'],
    detect: true,
  },
  {
    id: 'zh-final-uo-ou',
    language: 'zh',
    category: 'zh-final',
    label: 'uo / ou',
    members: ['uo', 'ou'],
    detect: true,
  },
  {
    id: 'zh-final-iao-ao',
    language: 'zh',
    category: 'zh-final',
    label: 'iao / ao',
    members: ['iao', 'ao'],
    detect: true,
  },
  {
    id: 'zh-initial-zh-z',
    language: 'zh',
    category: 'zh-initial',
    label: 'zh / z',
    members: ['zh', 'z'],
    detect: true,
  },
  {
    id: 'zh-initial-ch-c',
    language: 'zh',
    category: 'zh-initial',
    label: 'ch / c',
    members: ['ch', 'c'],
    detect: true,
  },
  {
    id: 'zh-initial-sh-s',
    language: 'zh',
    category: 'zh-initial',
    label: 'sh / s',
    members: ['sh', 's'],
    detect: true,
  },
  {
    id: 'zh-initial-l-n',
    language: 'zh',
    category: 'zh-initial',
    label: 'l / n',
    members: ['l', 'n'],
    detect: true,
  },
  {
    id: 'zh-initial-f-h',
    language: 'zh',
    category: 'zh-initial',
    label: 'f / h',
    members: ['f', 'h'],
    detect: true,
  },
  {
    id: 'zh-initial-j-q-x',
    language: 'zh',
    category: 'zh-initial',
    label: 'j / q / x',
    members: ['j', 'q', 'x'],
    detect: true,
  },
  {
    // 单个元音字母只练不检测:英语里 o/i/u 出现太多,按 10% 阈值会频繁误报
    id: 'en-vowels-o-i-u',
    language: 'en',
    category: 'en',
    label: 'o / i / u',
    members: ['o', 'i', 'u'],
    detect: false,
  },
  {
    id: 'en-pair-ie-ei',
    language: 'en',
    category: 'en',
    label: 'ie / ei',
    members: ['ie', 'ei'],
    detect: true,
  },
  {
    id: 'en-pair-ou-uo',
    language: 'en',
    category: 'en',
    label: 'ou / uo',
    members: ['ou', 'uo'],
    detect: true,
  },
  {
    id: 'en-pair-th-ht',
    language: 'en',
    category: 'en',
    label: 'th / ht',
    members: ['th', 'ht'],
    detect: true,
  },
  {
    id: 'en-double',
    language: 'en',
    category: 'en',
    label: '双写字母',
    members: ['ll', 'l'],
    detect: false,
  },
];

/** 专项分类的界面标题 */
export const DRILL_CATEGORY_TITLES: Readonly<Record<DrillCategory, string>> = {
  'zh-final': '中文韵母',
  'zh-initial': '中文声母',
  'en': '英文组合',
};

const GROUP_BY_ID = new Map<DrillGroupId, DrillGroup>(
  DRILL_GROUPS.map((group) => [group.id, group]),
);

/** 按 id 取专项分组 */
export function getDrillGroup(id: DrillGroupId): DrillGroup | undefined {
  return GROUP_BY_ID.get(id);
}

/** 某种语言的专项分组,保持 DRILL_GROUPS 的顺序 */
export function drillGroupsFor(language: Language): readonly DrillGroup[] {
  return DRILL_GROUPS.filter((group) => group.language === language);
}

/** 打反检测的结果 */
export interface DrillSuggestion {
  readonly group: DrillGroup;
  /** 被推断为打反的次数 */
  readonly count: number;
  /** 该组在目标文本中出现的次数 */
  readonly occurrences: number;
}

/** 检测输入 */
export interface ReversalInput {
  readonly language: Language;
  /** 中文判分模式;英文不传 */
  readonly zhMode?: ZhMode;
  /** 引擎目标:中文汉字模式是原文,拼音模式是字母串 */
  readonly target: string;
  readonly keystrokes: readonly Keystroke[];
  /** 中文汉字模式:每个原文码点的带声调拼音 */
  readonly targetPinyin?: readonly (string | null)[];
  /** 中文汉字模式:任意汉字 → 带声调拼音;查不到返回 null */
  readonly pinyinOfChar?: (char: string) => string | null;
  /** 中文拼音模式的计字单元(一个音节一格) */
  readonly units?: readonly ZhUnit[];
  /** 关闭检测时直接返回 null */
  readonly enabled: boolean;
}

/** 韵母:取最长的匹配后缀,避免 in / ing 互相误判 */
function finalOf(syllable: string, group: DrillGroup): string | null {
  let best: string | null = null;
  for (const member of group.members) {
    if (!syllable.endsWith(member)) continue;
    if (best === null || member.length > best.length) best = member;
  }
  return best;
}

/** 声母:取最长的匹配前缀,避免 z / zh 互相误判 */
function initialOf(syllable: string, group: DrillGroup): string | null {
  let best: string | null = null;
  for (const member of group.members) {
    if (!syllable.startsWith(member)) continue;
    if (best === null || member.length > best.length) best = member;
  }
  return best;
}

/**
 * 两个音节是否在同一组内打反。
 * - 韵母组:韵母不同、去掉韵母后的前缀相同(声母与介音不变)
 * - 声母组:声母不同、去掉声母后的部分相同(韵母不变)
 */
function isReversedSyllable(expected: string, actual: string, group: DrillGroup): boolean {
  if (expected === actual) return false;
  if (group.category === 'zh-final' || group.category === 'en') {
    const expectedFinal = finalOf(expected, group);
    const actualFinal = finalOf(actual, group);
    if (expectedFinal === null || actualFinal === null || expectedFinal === actualFinal) {
      return false;
    }
    return (
      expected.slice(0, expected.length - expectedFinal.length) ===
      actual.slice(0, actual.length - actualFinal.length)
    );
  }

  if (group.category === 'zh-initial') {
    const expectedInitial = initialOf(expected, group);
    const actualInitial = initialOf(actual, group);
    if (
      expectedInitial === null ||
      actualInitial === null ||
      expectedInitial === actualInitial
    ) {
      return false;
    }
    return (
      expected.slice(expectedInitial.length) === actual.slice(actualInitial.length)
    );
  }

  return false;
}

/** 某个音节是否命中该组(用于算「该组出现次数」) */
function syllableHitsGroup(syllable: string, group: DrillGroup): boolean {
  if (syllable.length === 0) return false;
  if (group.category === 'zh-final' || group.category === 'en') {
    return finalOf(syllable, group) !== null;
  }
  return initialOf(syllable, group) !== null;
}

/** 把历史按键还原成「每个目标下标最后上屏了什么」 */
function finalTypedChars(target: string, keystrokes: readonly Keystroke[]): string[] {
  const chars = splitChars(target);
  const typed = chars.map(() => '');
  for (const keystroke of keystrokes) {
    if (keystroke.index < 0 || keystroke.index >= chars.length) continue;
    typed[keystroke.index] = keystroke.actual;
  }
  return typed;
}

interface GroupCount {
  readonly group: DrillGroup;
  count: number;
  occurrences: number;
}

/** 英文二元组:统计目标里出现的次数(不重叠) */
function countEnglishOccurrences(target: string, group: DrillGroup): number {
  const length = group.members[0]?.length ?? 0;
  if (length === 0) return 0;

  let occurrences = 0;
  for (let index = 0; index + length <= target.length; index += 1) {
    const window = target.slice(index, index + length);
    if (group.members.includes(window)) {
      occurrences += 1;
      index += length - 1;
    }
  }
  return occurrences;
}

/** 英文二元组:统计目标组 A 但上屏组 B 的次数(不重叠) */
function countEnglishReversals(
  target: string,
  typed: string,
  group: DrillGroup,
): number {
  const length = group.members[0]?.length ?? 0;
  if (length === 0) return 0;

  let count = 0;
  for (let index = 0; index + length <= target.length; index += 1) {
    const targetWindow = target.slice(index, index + length);
    const typedWindow = typed.slice(index, index + length);
    if (targetWindow === typedWindow) continue;
    if (
      group.members.includes(targetWindow) &&
      group.members.includes(typedWindow)
    ) {
      count += 1;
      index += length - 1;
    }
  }
  return count;
}

/** 从各组的计数里挑出达到阈值、最值得提示的一组 */
function pickSuggestion(counts: readonly GroupCount[]): DrillSuggestion | null {
  let best: GroupCount | null = null;
  let bestRatio = 0;

  for (const current of counts) {
    if (!current.group.detect) continue;
    if (current.count < 3 || current.occurrences <= 0) continue;
    // 至少占该组出现次数的 10%
    if (current.count * 10 < current.occurrences) continue;

    const ratio = current.count / current.occurrences;
    if (
      best === null ||
      current.count > best.count ||
      (current.count === best.count && ratio > bestRatio)
    ) {
      best = current;
      bestRatio = ratio;
    }
  }

  if (best === null) return null;
  return { group: best.group, count: best.count, occurrences: best.occurrences };
}

/**
 * 打反检测。返回最值得提示的一组;没开启、没达到阈值或无法推断时返回 null。
 *
 * 这是推断:汉字模式依赖语料的预注音,上屏字不在语料里时不计数。
 */
export function detectReversal(input: ReversalInput): DrillSuggestion | null {
  if (!input.enabled) return null;
  if (input.keystrokes.length === 0) return null;

  const groups = drillGroupsFor(input.language);
  if (groups.length === 0) return null;

  const counts = new Map<DrillGroupId, GroupCount>();
  for (const group of groups) {
    counts.set(group.id, { group, count: 0, occurrences: 0 });
  }

  if (input.language === 'en') {
    const target = input.target;
    const typed = finalTypedChars(input.target, input.keystrokes).join('');
    for (const group of groups) {
      const entry = counts.get(group.id);
      if (entry === undefined) continue;
      entry.occurrences = countEnglishOccurrences(target, group);
      entry.count = countEnglishReversals(target, typed, group);
    }
    return pickSuggestion([...counts.values()]);
  }

  if (input.zhMode === 'pinyin') {
    const units = input.units ?? [];
    const typed = finalTypedChars(input.target, input.keystrokes);

    for (const unit of units) {
      const expected = input.target.slice(unit.start, unit.end);
      const actual = typed.slice(unit.start, unit.end).join('');
      if (expected.length === 0 || actual.length !== expected.length) continue;

      for (const group of groups) {
        const entry = counts.get(group.id);
        if (entry === undefined) continue;
        if (syllableHitsGroup(expected, group)) entry.occurrences += 1;
        if (
          actual !== expected &&
          isReversedSyllable(expected, actual, group)
        ) {
          entry.count += 1;
        }
      }
    }
    return pickSuggestion([...counts.values()]);
  }

  // 汉字模式:目标字与上屏字都按预注音推断,查不到就跳过
  const targetChars = splitChars(input.target);
  const typed = finalTypedChars(input.target, input.keystrokes);
  const lookup = input.pinyinOfChar;

  // 分母:该组在目标文本里出现了多少次。与有没有打错无关
  targetChars.forEach((char, index) => {
    if (!isHanChar(char)) return;
    const syllable = tonelessSyllable(input.targetPinyin?.[index] ?? '');
    if (syllable.length === 0) return;
    for (const group of groups) {
      const entry = counts.get(group.id);
      if (entry !== undefined && syllableHitsGroup(syllable, group)) {
        entry.occurrences += 1;
      }
    }
  });

  // 分子:目标字与上屏字都查得到注音,且确实是同组内的另一个音
  targetChars.forEach((expectedChar, index) => {
    const actualChar = typed[index] ?? '';
    if (!isHanChar(expectedChar) || !isHanChar(actualChar)) return;
    if (expectedChar === actualChar) return;

    const expectedSyllable = tonelessSyllable(input.targetPinyin?.[index] ?? '');
    const actualSyllable = tonelessSyllable(lookup?.(actualChar) ?? '');
    if (expectedSyllable.length === 0 || actualSyllable.length === 0) return;

    for (const group of groups) {
      const entry = counts.get(group.id);
      if (entry === undefined) continue;
      if (isReversedSyllable(expectedSyllable, actualSyllable, group)) {
        entry.count += 1;
      }
    }
  });

  return pickSuggestion([...counts.values()]);
}

/** 专项文本按分组取;分组没有文本时返回空数组(题库测试会拦住) */
export function textsForGroup(
  texts: readonly DrillText[],
  groupId: DrillGroupId,
): readonly DrillText[] {
  return texts.filter((text) => text.groupId === groupId);
}

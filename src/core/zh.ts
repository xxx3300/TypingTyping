/**
 * 中文目标文本与判分模式(§7)。
 *
 * 语料带预注音:每个汉字一个带声调音节。这里把「原文 + 注音」变成
 * 引擎目标,并给出两套判分模式:
 * - 汉字模式:引擎目标就是原文,输入法一次上屏多个字也能逐字计分
 * - 拼音模式:引擎目标是无声调字母串,逐字母比对;标点映射成英文半角
 *
 * 同时提供「切换模式但保留进度」的引擎转换函数。
 */

import { splitChars } from './text';
import { isValidPinyinSyllable, splitPinyin, tonelessSyllable } from './pinyin';
import type {
  AnnotatedChinese,
  CharStatus,
  EngineState,
  Keystroke,
  ZhMode,
  ZhRunTarget,
  ZhUnit,
} from './types';

/** 是否汉字(CJK 统一表意文字及扩展 A、〇) */
const HAN_PATTERN = /[\u3400-\u4dbf\u4e00-\u9fff\u3007]/;

export function isHanChar(ch: string): boolean {
  return HAN_PATTERN.test(ch);
}

/** 中文标点 → 英文半角。拼音模式只能用英文键盘,所以目标里用半角 */
const PUNCTUATION_TO_ASCII: Readonly<Record<string, string>> = {
  '，': ',',
  '。': '.',
  '！': '!',
  '？': '?',
  '：': ':',
  '；': ';',
  '、': ',',
  '“': '"',
  '”': '"',
  '‘': "'",
  '’': "'",
  '（': '(',
  '）': ')',
  '《': '<',
  '》': '>',
  '—': '-',
  '–': '-',
  '…': '.',
  '·': '.',
  '　': ' ',
};

/** 非严格模式下把中文标点和对应半角视为同一个字符(§7.1) */
export function normalizePunctuation(ch: string): string {
  return PUNCTUATION_TO_ASCII[ch] ?? ch;
}

/**
 * 标点等价判断。汉字必须严格相等;标点(以及空格/字母)按半角形式比较。
 * 只在非严格模式下由引擎使用。
 */
export function isChinesePunctuationEquivalent(expected: string, actual: string): boolean {
  if (expected === actual) return true;
  if (isHanChar(expected) || isHanChar(actual)) return false;
  return normalizePunctuation(expected) === normalizePunctuation(actual);
}

/**
 * 给原文配上注音。
 *
 * `pinyin` 是空格分隔的带声调音节,数量必须等于原文中的汉字数,
 * 顺序与汉字一致;标点、空格、数字不占音节。
 */
export function annotateChinese(text: string, pinyin: string): AnnotatedChinese {
  const chars = splitChars(text);
  const tokens = splitPinyin(pinyin);
  const hanCount = chars.filter(isHanChar).length;

  if (tokens.length !== hanCount) {
    throw new Error(`注音数量不匹配:${tokens.length} 个音节,${hanCount} 个汉字`);
  }
  for (const token of tokens) {
    if (!isValidPinyinSyllable(token)) {
      throw new Error(`拼音音节格式不合法:${token}`);
    }
  }

  let tokenIndex = 0;
  const pinyinByChar: (string | null)[] = [];
  const lettersByChar: (string | null)[] = [];

  for (const ch of chars) {
    if (!isHanChar(ch)) {
      pinyinByChar.push(null);
      lettersByChar.push(null);
      continue;
    }
    const token = tokens[tokenIndex] ?? '';
    tokenIndex += 1;
    const letters = tonelessSyllable(token);
    if (letters.length === 0) {
      throw new Error(`汉字「${ch}」的拼音为空`);
    }
    pinyinByChar.push(token);
    lettersByChar.push(letters);
  }

  return { text, pinyin: pinyinByChar, letters: lettersByChar };
}

/** 每个原文码点在引擎目标里的 [start, end) 区间 */
function spansByChar(owner: readonly number[], charCount: number): { start: number; end: number }[] {
  const spans = Array.from({ length: charCount }, () => ({ start: -1, end: -1 }));

  for (let index = 0; index < owner.length; index += 1) {
    const charIndex = owner[index];
    if (charIndex === undefined) continue;
    const span = spans[charIndex];
    if (span === undefined) continue;
    if (span.start < 0) span.start = index;
    span.end = index + 1;
  }

  return spans;
}

/**
 * 无注音中文文本的计字单元:每个汉字算一个字,标点 / 空格不计。
 * 自定义文本没有预注音，中文只走汉字模式，用它保持中文指标口径。
 */
export function buildHanziUnits(text: string): ZhUnit[] {
  return splitChars(text).flatMap((ch, index) =>
    isHanChar(ch) ? [{ charIndex: index, start: index, end: index + 1 }] : [],
  );
}

/**
 * 生成某种模式下的引擎目标。
 *
 * 汉字模式:目标 = 原文,每个汉字一个单元。
 * 拼音模式:目标 = 无声调字母串(标点用半角),一个音节的所有字母算一个字。
 */
export function buildZhTarget(annotated: AnnotatedChinese, mode: ZhMode): ZhRunTarget {
  const chars = splitChars(annotated.text);
  const units: ZhUnit[] = [];

  if (mode === 'hanzi') {
    chars.forEach((ch, index) => {
      if (isHanChar(ch)) units.push({ charIndex: index, start: index, end: index + 1 });
    });

    return {
      mode,
      target: annotated.text,
      display: annotated.text,
      owner: chars.map((_, index) => index),
      units,
    };
  }

  let target = '';
  const owner: number[] = [];

  chars.forEach((ch, index) => {
    const letters = annotated.letters[index];
    if (letters === null || letters === undefined) {
      const mapped = normalizePunctuation(ch);
      target += mapped;
      for (let offset = 0; offset < mapped.length; offset += 1) owner.push(index);
      return;
    }

    const start = target.length;
    target += letters;
    for (let offset = 0; offset < letters.length; offset += 1) owner.push(index);
    units.push({ charIndex: index, start, end: target.length });
  });

  return { mode, target, display: annotated.text, owner, units };
}

/** 从一个字的字母状态汇总出这个字的展示状态 */
function statusFromRange(status: readonly CharStatus[], start: number, end: number): CharStatus {
  let anyWrong = false;
  let allDone = true;
  let anyFixed = false;

  for (let index = start; index < end; index += 1) {
    const current = status[index] ?? 'idle';
    if (current === 'wrong') anyWrong = true;
    if (current !== 'correct' && current !== 'fixed') allDone = false;
    if (current === 'fixed') anyFixed = true;
  }

  if (anyWrong) return 'wrong';
  if (allDone && end > start) return anyFixed ? 'fixed' : 'correct';
  return 'idle';
}

/**
 * 切换判分模式,尽量保留本局进度(§7.2「不重置本局」)。
 *
 * 保留:计时起点、暂停、采样、已完成字符的对错。
 * 不保留:当前没打完的那个字的半截字母(切回去需要重打这个字)。
 * 历史提交按「已完成字数」重建,避免把两种单位的按键混在一起。
 */
export function convertZhEngine(
  state: EngineState,
  annotated: AnnotatedChinese,
  from: ZhMode,
  to: ZhMode,
): EngineState {
  if (from === to || state.endedAt !== null) return state;

  const chars = splitChars(annotated.text);
  const oldTarget = buildZhTarget(annotated, from);
  const newTarget = buildZhTarget(annotated, to);
  const oldSpans = spansByChar(oldTarget.owner, chars.length);
  const newSpans = spansByChar(newTarget.owner, chars.length);

  const charStatus: CharStatus[] = chars.map((_, index) => {
    if (from === 'hanzi') return state.status[index] ?? 'idle';
    const span = oldSpans[index];
    if (span === undefined || span.start < 0) return 'idle';
    return statusFromRange(state.status, span.start, span.end);
  });

  const cursorChar =
    from === 'hanzi'
      ? Math.min(state.cursor, chars.length)
      : (oldTarget.owner[state.cursor] ?? chars.length);

  const status: CharStatus[] = [];
  if (to === 'hanzi') {
    for (let index = 0; index < chars.length; index += 1) {
      status.push(charStatus[index] ?? 'idle');
    }
  } else {
    for (let index = 0; index < newTarget.target.length; index += 1) {
      status.push('idle');
    }
    chars.forEach((_, charIndex) => {
      const span = newSpans[charIndex];
      const base = charStatus[charIndex] ?? 'idle';
      if (span === undefined || span.start < 0) return;
      for (let index = span.start; index < span.end; index += 1) {
        status[index] = base;
      }
    });
  }

  const cursor =
    to === 'hanzi'
      ? Math.min(cursorChar, newTarget.target.length)
      : (newSpans[cursorChar]?.start ?? newTarget.target.length);

  const keystrokes: Keystroke[] = [];
  for (let charIndex = 0; charIndex < cursorChar; charIndex += 1) {
    const charStatusItem = charStatus[charIndex] ?? 'idle';
    if (charStatusItem === 'idle') continue;
    const span = newSpans[charIndex];
    const correct = charStatusItem === 'correct' || charStatusItem === 'fixed';
    const text = chars[charIndex] ?? '';
    keystrokes.push({
      t: state.now,
      activeT: 0,
      index: span !== undefined && span.start >= 0 ? span.start : 0,
      expected: text,
      actual: correct ? text : '',
      correct,
    });
  }

  return {
    ...state,
    target: newTarget.target,
    status,
    cursor,
    composing: '',
    equivalent: to === 'hanzi' ? isChinesePunctuationEquivalent : null,
    keystrokes,
  };
}

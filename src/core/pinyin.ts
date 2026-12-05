/**
 * 拼音工具。
 *
 * 语料里的拼音是「预注音」的带声调形式(§11),运行时不做猜音。
 * 这里只做两件事:
 * - 把带声调拼音转成可以直接敲的无声调字母(ü 写作 v)
 * - 校验注音格式,供语料测试使用
 */

/** 带声调元音 → 无调元音 */
const TONE_TO_BASE: Readonly<Record<string, string>> = {
  ā: 'a',
  á: 'a',
  ǎ: 'a',
  à: 'a',
  ē: 'e',
  é: 'e',
  ě: 'e',
  è: 'e',
  ī: 'i',
  í: 'i',
  ǐ: 'i',
  ì: 'i',
  ō: 'o',
  ó: 'o',
  ǒ: 'o',
  ò: 'o',
  ū: 'u',
  ú: 'u',
  ǔ: 'u',
  ù: 'u',
  ǖ: 'v',
  ǘ: 'v',
  ǚ: 'v',
  ǜ: 'v',
  ü: 'v',
  ê: 'e',
  ń: 'n',
  ň: 'n',
  ǹ: 'n',
  ḿ: 'm',
};

/** 合法拼音音节(带声调、无数字、无空格) */
const SYLLABLE_PATTERN = /^[a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜüêńňǹḿ]+$/;

/** 把带声调拼音转成键盘可敲的字母。非拼音字符原样保留 */
export function tonelessSyllable(syllable: string): string {
  let result = '';
  for (const ch of syllable.trim().toLowerCase()) {
    result += TONE_TO_BASE[ch] ?? ch;
  }
  return result;
}

/** 把空格分隔的注音拆成音节数组;空串返回空数组 */
export function splitPinyin(pinyin: string): string[] {
  const trimmed = pinyin.trim();
  if (trimmed.length === 0) return [];
  return trimmed.split(/\s+/);
}

/** 是否是格式合法的带声调拼音音节(不校验音节表,只校验字符集) */
export function isValidPinyinSyllable(syllable: string): boolean {
  return SYLLABLE_PATTERN.test(syllable);
}

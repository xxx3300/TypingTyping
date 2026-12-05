/**
 * 自定义文本：清洗、内容标识与空状态。
 *
 * 用户上传 / 粘贴的文本只保留在当前设备；内容标识用于当前文本 PB：
 * 文本一变，标识就变，旧标识的局不再参与当前文本 PB（但仍留在历史里）。
 */

import { normalizeWhitespace } from './text';
import type { Language } from './types';

/** 单段自定义文本上限，与 §10.4 一致 */
export const CUSTOM_TEXT_MAX_CHARS = 5_000;

/** 当前自定义文本 */
export interface CustomText {
  /** 内容标识；语言 + 清洗后文本的稳定 hash */
  readonly id: string;
  readonly language: Language;
  readonly text: string;
  /** 最近一次保存的墙钟时间 */
  readonly updatedAt: number;
}

/** 清洗自定义文本：统一换行、压缩空白、去空行、截断上限 */
export function normalizeCustomText(raw: string): string {
  const normalized = normalizeWhitespace(raw).slice(0, CUSTOM_TEXT_MAX_CHARS).trim();
  return normalized;
}

/** 清洗后是否超过单段上限。界面用它提示「已截断」 */
export function isCustomTextOverLimit(raw: string): boolean {
  return normalizeWhitespace(raw).length > CUSTOM_TEXT_MAX_CHARS;
}

/** FNV-1a 32 位 hash，输出 8 位十六进制 */
function hashText(value: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/** 同一语言、同一文本得到同一个内容标识；文本一变就变 */
export function customTextId(language: Language, text: string): string {
  return `${language}-${hashText(`${language}\n${text}`)}`;
}

/** 生成一条当前文本；清洗后为空返回 null */
export function createCustomText(
  language: Language,
  raw: string,
  updatedAt: number,
): CustomText | null {
  const text = normalizeCustomText(raw);
  if (text.length === 0) return null;

  return {
    id: customTextId(language, text),
    language,
    text,
    updatedAt,
  };
}

/**
 * 当前自定义文本的本地存储。
 *
 * 只存一份「当前文本」；文本更新时覆盖并生成新的内容标识。
 * 与备份偏好分开，不参与导出（文本本身可由用户重新上传）。
 */

import type { CustomText } from '../core/custom';
import { isLanguage } from '../core/types';

const KEY = 'typingtyping.customText';

/** 读取当前文本；损坏或不存在时返回 null */
export function readCustomText(): CustomText | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw === null) return null;

    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;

    const record = value as Record<string, unknown>;
    const { id, language, text, updatedAt } = record;
    if (typeof id !== 'string' || id.length === 0) return null;
    if (!isLanguage(language)) return null;
    if (typeof text !== 'string' || text.length === 0) return null;
    if (typeof updatedAt !== 'number' || !Number.isFinite(updatedAt)) return null;

    return { id, language, text, updatedAt };
  } catch {
    return null;
  }
}

/** 保存当前文本；传 null 清除 */
export function writeCustomText(text: CustomText | null): void {
  if (text === null) {
    localStorage.removeItem(KEY);
    return;
  }
  localStorage.setItem(KEY, JSON.stringify(text));
}

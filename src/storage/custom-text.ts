/**
 * 自定义文本的本地存储(§10.4)。
 *
 * - 多篇文本存 IndexedDB 的 customTexts 表,可自由练习 / 删除 / 切换;
 * - 「当前文本」只记一个 id,存在 localStorage,按语言各一份;
 * - 旧版只存一份的 `typingtyping.customText` 首次打开时迁移进表里,不丢用户文本;
 * - 文本不参与导出(备份只含记录与偏好),换设备需要用户重新提供文本。
 */

import type { CustomText } from '../core/custom';
import { isLanguage, type Language } from '../core/types';
import { db } from './db';

const LEGACY_KEY = 'typingtyping.customText';
const CURRENT_ID_PREFIX = 'typingtyping.currentCustomText.';

function currentIdKey(language: Language): string {
  return `${CURRENT_ID_PREFIX}${language}`;
}

function isCustomText(value: unknown): value is CustomText {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;

  const record = value as Record<string, unknown>;
  const { id, language, text, updatedAt } = record;
  return (
    typeof id === 'string' &&
    id.length > 0 &&
    isLanguage(language) &&
    typeof text === 'string' &&
    text.length > 0 &&
    typeof updatedAt === 'number' &&
    Number.isFinite(updatedAt)
  );
}

/** 读取某语言当前文本的 id;没选过或存储不可用时返回 null */
export function readCurrentCustomTextId(language: Language): string | null {
  try {
    const raw = window.localStorage.getItem(currentIdKey(language));
    return raw !== null && raw.length > 0 ? raw : null;
  } catch {
    return null;
  }
}

/** 选中 / 取消选中某语言的当前文本 */
export function writeCurrentCustomTextId(language: Language, id: string | null): void {
  try {
    if (id === null) {
      window.localStorage.removeItem(currentIdKey(language));
    } else {
      window.localStorage.setItem(currentIdKey(language), id);
    }
  } catch {
    // 忽略写入失败
  }
}

/** 某语言的全部文本,按最近更新从新到旧 */
export async function listCustomTexts(language: Language): Promise<CustomText[]> {
  const rows = await db.customTexts.where('language').equals(language).toArray();
  return rows.sort((a, b) => b.updatedAt - a.updatedAt);
}

/** 按 id 取一篇文本 */
export async function getCustomTextById(id: string): Promise<CustomText | undefined> {
  return db.customTexts.get(id);
}

/** 保存一篇文本;同 id 覆盖 */
export async function saveCustomText(text: CustomText): Promise<void> {
  await db.customTexts.put(text);
}

/** 删除一篇文本 */
export async function deleteCustomTextById(id: string): Promise<void> {
  await db.customTexts.delete(id);
}

/** 某语言的当前文本;当前 id 已失效时返回 null */
export async function readCurrentCustomText(
  language: Language,
): Promise<CustomText | null> {
  const id = readCurrentCustomTextId(language);
  if (id === null) return null;

  const row = await getCustomTextById(id);
  return row !== undefined && row.language === language ? row : null;
}

/**
 * 把旧版单篇文本迁移进 IndexedDB。
 * 幂等:没有旧键或已经迁移过时什么都不做。
 */
export async function migrateLegacyCustomText(): Promise<void> {
  let legacy: unknown;
  try {
    const raw = window.localStorage.getItem(LEGACY_KEY);
    if (raw === null) return;
    legacy = JSON.parse(raw);
  } catch {
    return;
  }

  if (!isCustomText(legacy)) {
    try {
      window.localStorage.removeItem(LEGACY_KEY);
    } catch {
      // 忽略
    }
    return;
  }

  try {
    const existing = await db.customTexts.get(legacy.id);
    if (existing === undefined) {
      await db.customTexts.put(legacy);
    }
    if (readCurrentCustomTextId(legacy.language) === null) {
      writeCurrentCustomTextId(legacy.language, legacy.id);
    }
    window.localStorage.removeItem(LEGACY_KEY);
  } catch (error: unknown) {
    // 迁移失败不清旧键,下次打开再试
    console.error('迁移旧自定义文本失败', error);
  }
}

/** 清除应用写入的当前文本选择(清除数据时用) */
export function clearCustomTextSelection(): void {
  try {
    window.localStorage.removeItem(LEGACY_KEY);
    for (const language of ['en', 'zh'] as const) {
      window.localStorage.removeItem(currentIdKey(language));
    }
  } catch {
    // 忽略
  }
}

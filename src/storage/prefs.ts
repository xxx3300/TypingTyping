/**
 * 轻量偏好设置(主题、严格模式)的持久化。
 *
 * 硬约束:localStorage 只允许出现在 src/storage/ 内,
 * 其余代码一律通过本模块读写。
 *
 * 这里只存「界面偏好」,不存任何成绩。成绩从 M2 起进 IndexedDB。
 */

import {
  isLanguage,
  isZhFont,
  type Language,
  type PracticeConfig,
  type ZhFont,
} from '../core/types';

/** 界面主题偏好 */
export type ThemeMode = 'light' | 'dark' | 'system';

/** 主题全集 */
export const THEME_MODES = ['light', 'dark', 'system'] as const satisfies readonly ThemeMode[];

const THEME_KEY = 'typingtyping.theme';
const PRACTICE_KEY = 'typingtyping.practice';
const LANGUAGE_KEY = 'typingtyping.language';
const ZH_FONT_KEY = 'typingtyping.zhFont';
const NEWBIE_DONE_KEY = 'typingtyping.newbieDone';

/** 一次性提示:清理完成 / 导入完成。只放在 sessionStorage,刷新一次即消费 */
const CLEAR_NOTICE_KEY = 'typingtyping.notice.cleared';
const IMPORT_NOTICE_KEY = 'typingtyping.notice.imported';

/** 未设置过时的默认值:跟随系统 */
const DEFAULT_THEME: ThemeMode = 'system';

/** 未设置过时的默认练习偏好。打反检测默认开启(§16) */
const DEFAULT_PRACTICE: PracticeConfig = {
  strict: false,
  detectReversal: true,
};

/** 未设置过时的默认语言 */
const DEFAULT_LANGUAGE: Language = 'en';

/** 未设置过时的中文字体:楷体 */
const DEFAULT_ZH_FONT: ZhFont = 'kai';

/** 判断是否为支持的主题 */
export function isThemeMode(value: unknown): value is ThemeMode {
  return typeof value === 'string' && (THEME_MODES as readonly string[]).includes(value);
}

/** 读取主题偏好。localStorage 不可用(隐私模式等)时回退默认值 */
export function readTheme(): ThemeMode {
  try {
    const raw = window.localStorage.getItem(THEME_KEY);
    return isThemeMode(raw) ? raw : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

/** 写入主题偏好。失败时静默忽略——偏好丢失不影响练习 */
export function writeTheme(mode: ThemeMode): void {
  try {
    window.localStorage.setItem(THEME_KEY, mode);
  } catch {
    // 忽略写入失败
  }
}

/** 读取练习偏好。strict 非法就回退默认值 */
export function readPracticeConfig(): PracticeConfig {
  try {
    const raw = window.localStorage.getItem(PRACTICE_KEY);
    if (raw === null) return DEFAULT_PRACTICE;

    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return DEFAULT_PRACTICE;

    const record = parsed as Record<string, unknown>;
    const rawStrict = record['strict'];
    const rawDetect = record['detectReversal'];
    return {
      strict: typeof rawStrict === 'boolean' ? rawStrict : DEFAULT_PRACTICE.strict,
      detectReversal:
        typeof rawDetect === 'boolean' ? rawDetect : DEFAULT_PRACTICE.detectReversal,
    };
  } catch {
    return DEFAULT_PRACTICE;
  }
}

/** 写入练习偏好。失败时静默忽略 */
export function writePracticeConfig(config: PracticeConfig): void {
  try {
    window.localStorage.setItem(PRACTICE_KEY, JSON.stringify(config));
  } catch {
    // 忽略写入失败
  }
}

/** 读取上次选择的练习语言。localStorage 不可用时回退英文 */
export function readLanguage(): Language {
  try {
    const raw = window.localStorage.getItem(LANGUAGE_KEY);
    return isLanguage(raw) ? raw : DEFAULT_LANGUAGE;
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

/** 写入练习语言。失败时静默忽略 */
export function writeLanguage(language: Language): void {
  try {
    window.localStorage.setItem(LANGUAGE_KEY, language);
  } catch {
    // 忽略写入失败
  }
}

/** 读取中文汉字字体。localStorage 不可用时回退楷体 */
export function readZhFont(): ZhFont {
  try {
    const raw = window.localStorage.getItem(ZH_FONT_KEY);
    return isZhFont(raw) ? raw : DEFAULT_ZH_FONT;
  } catch {
    return DEFAULT_ZH_FONT;
  }
}

/** 写入中文汉字字体。失败时静默忽略 */
export function writeZhFont(font: ZhFont): void {
  try {
    window.localStorage.setItem(ZH_FONT_KEY, font);
  } catch {
    // 忽略写入失败
  }
}

/** 新手村是否已完成 / 跳过；共享给中英两个入口 */
export function readNewbieDone(): boolean {
  try {
    return window.localStorage.getItem(NEWBIE_DONE_KEY) === '1';
  } catch {
    return false;
  }
}

/** 标记新手村已完成或已跳过 */
export function writeNewbieDone(): void {
  try {
    window.localStorage.setItem(NEWBIE_DONE_KEY, '1');
  } catch {
    // 忽略失败
  }
}

/**
 * 清除本应用写入 localStorage 的偏好。
 * 只删自己的键,不动同源下别人的数据。
 */
export function clearPreferences(): void {
  try {
    window.localStorage.removeItem(THEME_KEY);
    window.localStorage.removeItem(PRACTICE_KEY);
    window.localStorage.removeItem(LANGUAGE_KEY);
    window.localStorage.removeItem(ZH_FONT_KEY);
    window.localStorage.removeItem(NEWBIE_DONE_KEY);
  } catch {
    // 忽略失败
  }
}

/** 清理完成后的下一次页面加载显示「数据已清除」 */
export function markClearNotice(): void {
  try {
    window.sessionStorage.setItem(CLEAR_NOTICE_KEY, '1');
  } catch {
    // 忽略失败
  }
}

/** 读取并清除清理提示 */
export function consumeClearNotice(): boolean {
  try {
    const value = window.sessionStorage.getItem(CLEAR_NOTICE_KEY);
    window.sessionStorage.removeItem(CLEAR_NOTICE_KEY);
    return value === '1';
  } catch {
    return false;
  }
}

/** 导入完成后的下一次页面加载显示导入了多少条 */
export function markImportNotice(count: number): void {
  try {
    window.sessionStorage.setItem(IMPORT_NOTICE_KEY, String(count));
  } catch {
    // 忽略失败
  }
}

/** 读取并清除导入提示;没有时返回 null */
export function consumeImportNotice(): number | null {
  try {
    const raw = window.sessionStorage.getItem(IMPORT_NOTICE_KEY);
    window.sessionStorage.removeItem(IMPORT_NOTICE_KEY);
    if (raw === null) return null;
    const count = Number(raw);
    return Number.isInteger(count) && count >= 0 ? count : null;
  } catch {
    return null;
  }
}

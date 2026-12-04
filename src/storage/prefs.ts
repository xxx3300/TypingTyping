/**
 * 轻量偏好设置(主题、严格模式)的持久化。
 *
 * 硬约束:localStorage 只允许出现在 src/storage/ 内,
 * 其余代码一律通过本模块读写。
 *
 * 这里只存「界面偏好」,不存任何成绩。成绩从 M2 起进 IndexedDB。
 */

import type { PracticeConfig } from '../core/types';

/** 界面主题偏好 */
export type ThemeMode = 'light' | 'dark' | 'system';

const THEME_KEY = 'typingtyping.theme';
const PRACTICE_KEY = 'typingtyping.practice';

/** 未设置过时的默认值:跟随系统 */
const DEFAULT_THEME: ThemeMode = 'system';

/** 未设置过时的默认练习偏好 */
const DEFAULT_PRACTICE: PracticeConfig = {
  strict: false,
};

function isThemeMode(value: unknown): value is ThemeMode {
  return value === 'light' || value === 'dark' || value === 'system';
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
    return {
      strict: typeof rawStrict === 'boolean' ? rawStrict : DEFAULT_PRACTICE.strict,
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


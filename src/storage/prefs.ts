/**
 * 轻量偏好设置(主题、严格模式)的持久化。
 *
 * 硬约束:localStorage 只允许出现在 src/storage/ 内,
 * 其余代码一律通过本模块读写。
 *
 * 这里只存「界面偏好」,不存任何成绩。成绩从 M2 起进 IndexedDB。
 */

import {
  isColorPresetId,
  isLanguage,
  isSkinId,
  isZhFont,
  type AppearanceConfig,
  type Language,
  type PracticeConfig,
  type TypingPalette,
  type ZhFont,
} from '../core/types';
import { DEFAULT_APPEARANCE, isHexColor } from '../core/colors';
import { NEWBIE_LESSON_COUNT } from '../core/newbie';

/** 界面主题偏好 */
export type ThemeMode = 'light' | 'dark' | 'system';

/** 主题全集 */
export const THEME_MODES = ['light', 'dark', 'system'] as const satisfies readonly ThemeMode[];

/** 首次引导选择：新手 / 老手。未选择时悄悄跳过，不写值 */
export type OnboardingChoice = 'newbie' | 'veteran';

/** 新手村进度。只存进度与最佳准确率，不是练习成绩 */
export interface NewbieProgress {
  readonly completed: readonly number[];
  /** lessonId（字符串键）→ 最佳准确率 */
  readonly bestAccuracy: Readonly<Record<string, number>>;
}

const THEME_KEY = 'typingtyping.theme';
const PRACTICE_KEY = 'typingtyping.practice';
const APPEARANCE_KEY = 'typingtyping.appearance';
const LANGUAGE_KEY = 'typingtyping.language';
const ZH_FONT_KEY = 'typingtyping.zhFont';
const NEWBIE_DONE_KEY = 'typingtyping.newbieDone';
const ONBOARDING_CHOICE_KEY = 'typingtyping.onboardingChoice';
const ONBOARDING_SEEN_KEY = 'typingtyping.onboardingSeen';
const NEWBIE_PROGRESS_KEY = 'typingtyping.newbieProgress';
const UNLOCKED_LEVELS_KEY = 'typingtyping.unlockedLevels';
const CURRENT_LEVEL_KEY = 'typingtyping.currentLevel';
const LAST_EXPORT_PATH_KEY = 'typingtyping.lastExportPath';

/** 一次性提示:清理完成 / 导入完成。只放在 sessionStorage,刷新一次即消费 */
const CLEAR_NOTICE_KEY = 'typingtyping.notice.cleared';
const IMPORT_NOTICE_KEY = 'typingtyping.notice.imported';

/** 未设置过时的默认值:跟随系统 */
const DEFAULT_THEME: ThemeMode = 'dark';

/** 未设置过时的默认练习偏好。打反检测默认开启(§16) */
const DEFAULT_PRACTICE: PracticeConfig = {
  strict: false,
  detectReversal: true,
  strictness: 1,
};

/** 未设置过时无皮肤、默认配色 */
const DEFAULT_APPEARANCE_CONFIG: AppearanceConfig = DEFAULT_APPEARANCE;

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
    const rawStrictness = record['strictness'];
    return {
      strict: typeof rawStrict === 'boolean' ? rawStrict : DEFAULT_PRACTICE.strict,
      detectReversal:
        typeof rawDetect === 'boolean' ? rawDetect : DEFAULT_PRACTICE.detectReversal,
      strictness:
        typeof rawStrictness === 'number' && Number.isFinite(rawStrictness)
          ? Math.min(1, Math.max(0, rawStrictness))
          : DEFAULT_PRACTICE.strictness,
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

/** 解析自定义三色;坏字段逐个回退默认色 */
function parsePalette(value: unknown): TypingPalette {
  const fallback = DEFAULT_APPEARANCE_CONFIG.customColors;
  if (typeof value !== 'object' || value === null) return fallback;

  const record = value as Record<string, unknown>;
  return {
    correct: isHexColor(record['correct']) ? record['correct'] : fallback.correct,
    wrong: isHexColor(record['wrong']) ? record['wrong'] : fallback.wrong,
    cursor: isHexColor(record['cursor']) ? record['cursor'] : fallback.cursor,
  };
}

/** 读取皮肤 / 配色偏好;坏数据逐项回退,不让设置页打不开 */
export function readAppearance(): AppearanceConfig {
  try {
    const raw = window.localStorage.getItem(APPEARANCE_KEY);
    if (raw === null) return DEFAULT_APPEARANCE_CONFIG;

    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return DEFAULT_APPEARANCE_CONFIG;

    const record = parsed as Record<string, unknown>;
    return {
      skin: isSkinId(record['skin']) ? record['skin'] : DEFAULT_APPEARANCE_CONFIG.skin,
      colorPreset: isColorPresetId(record['colorPreset'])
        ? record['colorPreset']
        : DEFAULT_APPEARANCE_CONFIG.colorPreset,
      customColors: parsePalette(record['customColors']),
    };
  } catch {
    return DEFAULT_APPEARANCE_CONFIG;
  }
}

/** 写入皮肤 / 配色偏好。失败时静默忽略 */
export function writeAppearance(config: AppearanceConfig): void {
  try {
    window.localStorage.setItem(APPEARANCE_KEY, JSON.stringify(config));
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

/** 手动解锁的关卡 id（按语言分开） */
function unlockedLevelsKey(language: Language): string {
  return `${UNLOCKED_LEVELS_KEY}.${language}`;
}

/** 读取手动解锁的关卡；只接受正整数，坏数据直接忽略 */
export function readUnlockedLevels(language: Language): ReadonlySet<number> {
  try {
    const raw = window.localStorage.getItem(unlockedLevelsKey(language));
    if (raw === null) return new Set();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(
      parsed.filter(
        (value): value is number =>
          typeof value === 'number' && Number.isInteger(value) && value > 0,
      ),
    );
  } catch {
    return new Set();
  }
}

/** 写入手动解锁的关卡，去重后排序保存 */
export function writeUnlockedLevels(
  language: Language,
  ids: ReadonlySet<number>,
): void {
  try {
    const sorted = [...ids].sort((a, b) => a - b);
    window.localStorage.setItem(unlockedLevelsKey(language), JSON.stringify(sorted));
  } catch {
    // 忽略写入失败
  }
}

/** 当前练习关卡 id（按语言分开，主题色高亮用） */
function currentLevelKey(language: Language): string {
  return `${CURRENT_LEVEL_KEY}.${language}`;
}

/** 读取当前关卡；未设置或非法返回 null，由页面按完成进度推导 */
export function readCurrentLevel(language: Language): number | null {
  try {
    const raw = window.localStorage.getItem(currentLevelKey(language));
    if (raw === null) return null;
    const parsed = Number.parseInt(raw, 10);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function writeCurrentLevel(language: Language, levelId: number): void {
  try {
    window.localStorage.setItem(currentLevelKey(language), String(levelId));
  } catch {
    // 忽略写入失败
  }
}

/** 上次导出文件落盘的完整路径；网页版拿不到路径时返回 null */
export function readLastExportPath(): string | null {
  try {
    return window.localStorage.getItem(LAST_EXPORT_PATH_KEY);
  } catch {
    return null;
  }
}

export function writeLastExportPath(filePath: string): void {
  try {
    window.localStorage.setItem(LAST_EXPORT_PATH_KEY, filePath);
  } catch {
    // 忽略写入失败
  }
}

/** 读取首次引导选择；未选过或值非法返回 null */
export function readOnboardingChoice(): OnboardingChoice | null {
  try {
    const raw = window.localStorage.getItem(ONBOARDING_CHOICE_KEY);
    return raw === 'newbie' || raw === 'veteran' ? raw : null;
  } catch {
    return null;
  }
}

/** 写入首次引导选择 */
export function writeOnboardingChoice(choice: OnboardingChoice): void {
  try {
    window.localStorage.setItem(ONBOARDING_CHOICE_KEY, choice);
  } catch {
    // 忽略失败
  }
}

/** 是否已经看过启动动画；用于判断首次打开 */
export function readOnboardingSeen(): boolean {
  try {
    return window.localStorage.getItem(ONBOARDING_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

/** 标记已经看过启动动画（跳过选择也算） */
export function writeOnboardingSeen(): void {
  try {
    window.localStorage.setItem(ONBOARDING_SEEN_KEY, '1');
  } catch {
    // 忽略失败
  }
}

/** 读取新手村进度；坏数据回退为空进度，不让村庄打不开 */
export function readNewbieProgress(): NewbieProgress {
  try {
    const raw = window.localStorage.getItem(NEWBIE_PROGRESS_KEY);
    if (raw === null) return { completed: [], bestAccuracy: {} };

    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      return { completed: [], bestAccuracy: {} };
    }

    const record = parsed as Record<string, unknown>;
    const rawCompleted = record['completed'];
    const rawBest = record['bestAccuracy'];
    const completed = Array.isArray(rawCompleted)
      ? Array.from(
          new Set(
            rawCompleted.filter(
              (value): value is number =>
                Number.isInteger(value) &&
                value >= 1 &&
                value <= NEWBIE_LESSON_COUNT,
            ),
          ),
        ).sort((a, b) => a - b)
      : [];

    const bestAccuracy: Record<string, number> = {};
    if (typeof rawBest === 'object' && rawBest !== null) {
      for (const [key, value] of Object.entries(rawBest as Record<string, unknown>)) {
        if (typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100) {
          bestAccuracy[key] = value;
        }
      }
    }

    return { completed, bestAccuracy };
  } catch {
    return { completed: [], bestAccuracy: {} };
  }
}

/** 写入新手村进度 */
export function writeNewbieProgress(progress: NewbieProgress): void {
  try {
    window.localStorage.setItem(NEWBIE_PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // 忽略失败
  }
}

/**
 * 清空新手引导相关状态。
 * 设置页「重新开始」与清除全部数据都会用到；只删自己的键。
 */
export function resetNewbiePrefs(): void {
  try {
    window.localStorage.removeItem(NEWBIE_DONE_KEY);
    window.localStorage.removeItem(ONBOARDING_CHOICE_KEY);
    window.localStorage.removeItem(ONBOARDING_SEEN_KEY);
    window.localStorage.removeItem(NEWBIE_PROGRESS_KEY);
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
    window.localStorage.removeItem(APPEARANCE_KEY);
    window.localStorage.removeItem(LANGUAGE_KEY);
    window.localStorage.removeItem(ZH_FONT_KEY);
    window.localStorage.removeItem(NEWBIE_DONE_KEY);
    window.localStorage.removeItem(ONBOARDING_CHOICE_KEY);
    window.localStorage.removeItem(ONBOARDING_SEEN_KEY);
    window.localStorage.removeItem(NEWBIE_PROGRESS_KEY);
    window.localStorage.removeItem(unlockedLevelsKey('en'));
    window.localStorage.removeItem(unlockedLevelsKey('zh'));
    window.localStorage.removeItem(currentLevelKey('en'));
    window.localStorage.removeItem(currentLevelKey('zh'));
    window.localStorage.removeItem(LAST_EXPORT_PATH_KEY);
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

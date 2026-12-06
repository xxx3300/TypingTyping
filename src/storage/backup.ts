/**
 * 导出 / 导入备份的格式与校验。
 *
 * 纯函数:不碰 Dexie、不碰 DOM。storage/sessions.ts 负责真正写库,
 * UI 只负责选择文件与展示错误,这样导入校验可以单独单测。
 *
 * 导入策略:**替换**当前全部记录,由 UI 二次确认。
 * 备份里只有 sessions 与界面偏好,不包含任何设备信息。
 */

import { clampIntensity, DEFAULT_APPEARANCE, isHexColor } from '../core/colors';
import {
  isColorPresetId,
  isDrillGroupId,
  isLanguage,
  isRunKind,
  isSkinId,
  isStarRating,
  isZhFont,
  isZhMode,
} from '../core/types';
import type {
  AppearanceConfig,
  DrillGroupId,
  Language,
  SamplePoint,
  Session,
  StarRating,
  TypingPalette,
  ZhFont,
  ZhMode,
} from '../core/types';
import { isThemeMode, type ThemeMode } from './prefs';
import { migrateSessionV1, SCHEMA_VERSION, type LegacySessionV1 } from './schema';

export const BACKUP_APP = 'TypingTyping';
export const BACKUP_KIND = 'typingtyping.backup';
export const MAX_BACKUP_CHARS = 32 * 1024 * 1024;
export const MAX_BACKUP_SESSIONS = 200_000;
export const MAX_BACKUP_SAMPLES = 200_000;

/** 可随备份迁移的界面偏好 */
export interface BackupPrefs {
  readonly theme: ThemeMode;
  readonly strict: boolean;
  /** 打反检测开关;旧备份没有这个字段时回退开启 */
  readonly detectReversal: boolean;
  /** 评级严格度 0-1;旧备份没有这个字段时回退最右端 */
  readonly strictness: number;
  /** 皮肤与打字配色;旧备份没有这个字段时回退无皮肤 + 默认配色 */
  readonly appearance: AppearanceConfig;
  /** 上次选择的练习语言;旧备份没有这个字段时回退英文 */
  readonly language: Language;
  /** 中文汉字字体;旧备份没有这个字段时回退楷体 */
  readonly zhFont: ZhFont;
}

/** 一个可直接 JSON.stringify 的备份对象 */
export interface ExportPayload {
  readonly app: typeof BACKUP_APP;
  readonly kind: typeof BACKUP_KIND;
  readonly schemaVersion: number;
  readonly exportedAt: string;
  readonly sessions: readonly Session[];
  readonly prefs: BackupPrefs;
}

export type ParseBackupResult =
  | {
      readonly ok: true;
      readonly payload: ExportPayload;
      readonly notes: readonly string[];
    }
  | {
      readonly ok: false;
      readonly error: string;
    };

const DEFAULT_PREFS: BackupPrefs = {
  theme: 'system',
  strict: false,
  detectReversal: true,
  strictness: 1,
  appearance: DEFAULT_APPEARANCE,
  language: 'en',
  zhFont: 'kai',
};

/** 组装备份。sessions 会按开始时间从新到旧排好 */
export function buildExport(
  sessions: readonly Session[],
  prefs: BackupPrefs,
  exportedAt: Date = new Date(),
): ExportPayload {
  return {
    app: BACKUP_APP,
    kind: BACKUP_KIND,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: exportedAt.toISOString(),
    sessions: [...sessions].sort((a, b) => b.startedAt - a.startedAt),
    prefs: {
      theme: prefs.theme,
      strict: prefs.strict,
      detectReversal: prefs.detectReversal,
      strictness: prefs.strictness,
      appearance: prefs.appearance,
      language: prefs.language,
      zhFont: prefs.zhFont,
    },
  };
}

class BackupError extends Error {}

function fail(message: string): never {
  throw new BackupError(message);
}

function asRecord(value: unknown, label: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    fail(`${label} 不是一个对象`);
  }
  return value as Record<string, unknown>;
}

function requireString(record: Record<string, unknown>, key: string, label: string): string {
  const value = record[key];
  if (typeof value !== 'string') fail(`${label}.${key} 必须是字符串`);
  return value;
}

function optionalString(
  record: Record<string, unknown>,
  key: string,
  label: string,
): string | undefined {
  const value = record[key];
  if (value === undefined || value === null) return undefined;
  if (typeof value !== 'string') fail(`${label}.${key} 必须是字符串`);
  return value;
}

function requireNumber(
  record: Record<string, unknown>,
  key: string,
  label: string,
  min: number,
): number {
  const value = record[key];
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    fail(`${label}.${key} 必须是有限数字`);
  }
  if (value < min) fail(`${label}.${key} 不能小于 ${min}`);
  return value;
}

function requireInteger(
  record: Record<string, unknown>,
  key: string,
  label: string,
  min: number,
): number {
  const value = requireNumber(record, key, label, min);
  if (!Number.isInteger(value)) fail(`${label}.${key} 必须是整数`);
  return value;
}

function requirePercent(
  record: Record<string, unknown>,
  key: string,
  label: string,
): number {
  const value = requireNumber(record, key, label, 0);
  if (value > 100) fail(`${label}.${key} 不能大于 100`);
  return value;
}

function parseErrorsByKey(
  value: unknown,
  label: string,
): Readonly<Record<string, number>> {
  if (value === undefined || value === null) return {};
  const record = asRecord(value, `${label}.errorsByKey`);
  const result: Record<string, number> = {};

  for (const [key, raw] of Object.entries(record)) {
    if (key.length === 0 || key.length > 32) {
      fail(`${label}.errorsByKey 的键名长度不合法`);
    }
    if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 0) {
      fail(`${label}.errorsByKey.${key} 必须是非负数字`);
    }
    result[key] = raw;
  }

  return result;
}

function parseSamples(value: unknown, label: string): readonly SamplePoint[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) fail(`${label}.samples 必须是数组`);
  if (value.length > MAX_BACKUP_SAMPLES) {
    fail(`${label}.samples 数量超出上限`);
  }

  return value.map((item, index) => {
    const sampleLabel = `${label}.samples[${index}]`;
    const record = asRecord(item, sampleLabel);
    const accuracy = requirePercent(record, 'accuracy', sampleLabel);

    return {
      t: requireNumber(record, 't', sampleLabel, 0),
      speed: requireNumber(record, 'speed', sampleLabel, 0),
      rawSpeed: requireNumber(record, 'rawSpeed', sampleLabel, 0),
      accuracy,
      kps: requireNumber(record, 'kps', sampleLabel, 0),
      errors: requireInteger(record, 'errors', sampleLabel, 0),
    };
  });
}

/** 校验一条 v2 Session。任何字段不对都抛 BackupError */
function parseSession(value: unknown, label: string): Session {
  const record = asRecord(value, label);

  const id = requireString(record, 'id', label);
  if (id.length === 0) fail(`${label}.id 不能为空`);

  const startedAt = requireNumber(record, 'startedAt', label, 0);
  const endedAt = requireNumber(record, 'endedAt', label, 0);
  if (endedAt < startedAt) fail(`${label}.endedAt 不能早于 startedAt`);

  const languageValue = record['language'];
  if (!isLanguage(languageValue)) fail(`${label}.language 不是支持的语言`);
  const language: Language = languageValue;

  const runKindValue = record['runKind'];
  if (!isRunKind(runKindValue)) fail(`${label}.runKind 不是支持的来源`);
  const runKind = runKindValue;

  let levelId: number | undefined;
  if (runKind === 'level') {
    levelId = requireInteger(record, 'levelId', label, 1);
  } else if (record['levelId'] !== undefined) {
    fail(`${label}.levelId 只允许出现在关卡记录里`);
  }

  let drillId: DrillGroupId | undefined;
  if (runKind === 'drill') {
    const drillValue = record['drillId'];
    if (!isDrillGroupId(drillValue)) fail(`${label}.drillId 不是支持的专项分组`);
    drillId = drillValue;
  } else if (record['drillId'] !== undefined) {
    fail(`${label}.drillId 只允许出现在专项记录里`);
  }

  const durationMs = requireNumber(record, 'durationMs', label, 0);
  const textLength = requireInteger(record, 'textLength', label, 0);
  const correctChars = requireInteger(record, 'correctChars', label, 0);
  const typedChars = requireInteger(record, 'typedChars', label, 0);
  const submittedChars = requireInteger(record, 'submittedChars', label, 0);
  const errors = requireInteger(record, 'errors', label, 0);

  if (correctChars > textLength) fail(`${label}.correctChars 不能大于 textLength`);
  if (typedChars > textLength) fail(`${label}.typedChars 不能大于 textLength`);
  if (errors > submittedChars) fail(`${label}.errors 不能大于 submittedChars`);

  const wpm = requireNumber(record, 'wpm', label, 0);
  const rawWpm = requireNumber(record, 'rawWpm', label, 0);
  const accuracy = requirePercent(record, 'accuracy', label);
  const kps = requireNumber(record, 'kps', label, 0);

  let consistency: number | null = null;
  if (record['consistency'] !== undefined && record['consistency'] !== null) {
    consistency = requirePercent(record, 'consistency', label);
  }

  const starsValue = record['stars'];
  let stars: StarRating | null = null;
  if (starsValue !== undefined && starsValue !== null) {
    if (!isStarRating(starsValue)) fail(`${label}.stars 必须是 1–5 或 null`);
    stars = starsValue;
  }

  let score: number | null = null;
  if (record['score'] !== undefined && record['score'] !== null) {
    score = requirePercent(record, 'score', label);
  }
  if (stars === null) score = null;

  let zhMode: ZhMode | undefined;
  const zhModeValue = record['zhMode'];
  if (zhModeValue !== undefined && zhModeValue !== null) {
    if (!isZhMode(zhModeValue)) fail(`${label}.zhMode 不是支持的中文模式`);
    zhMode = zhModeValue;
  }

  return {
    id,
    startedAt,
    endedAt,
    language,
    runKind,
    ...(levelId === undefined ? {} : { levelId }),
    ...(drillId === undefined ? {} : { drillId }),
    ...(zhMode === undefined ? {} : { zhMode }),
    durationMs,
    textLength,
    correctChars,
    typedChars,
    submittedChars,
    errors,
    wpm,
    rawWpm,
    accuracy,
    consistency,
    kps,
    errorsByKey: parseErrorsByKey(record['errorsByKey'], label),
    stars,
    score,
    samples: parseSamples(record['samples'], label),
    contentId: optionalString(record, 'contentId', label),
  };
}

/** 校验一条 v1 记录,交给 migrateSessionV1 统一转换 */
function parseLegacySession(value: unknown, label: string): LegacySessionV1 {
  const record = asRecord(value, label);

  const mode = requireString(record, 'mode', label);
  if (mode !== 'words' && mode !== 'time' && mode !== 'text') {
    fail(`${label}.mode 不是旧版支持的模式`);
  }

  const language = requireString(record, 'language', label);
  if (!isLanguage(language)) fail(`${label}.language 不是支持的语言`);

  return {
    id: requireString(record, 'id', label),
    startedAt: requireNumber(record, 'startedAt', label, 0),
    mode,
    language,
    durationMs: requireNumber(record, 'durationMs', label, 0),
    textLength: requireInteger(record, 'textLength', label, 0),
    correctChars: requireInteger(record, 'correctChars', label, 0),
    incorrectChars: requireInteger(record, 'incorrectChars', label, 0),
    wpm: requireNumber(record, 'wpm', label, 0),
    rawWpm: requireNumber(record, 'rawWpm', label, 0),
    accuracy: requirePercent(record, 'accuracy', label),
    consistency: requirePercent(record, 'consistency', label),
    errorsByKey: record['errorsByKey'],
    contentId: record['contentId'],
  };
}

function parsePalette(value: unknown): TypingPalette {
  const fallback = DEFAULT_APPEARANCE.customColors;
  if (typeof value !== 'object' || value === null) return fallback;

  const record = value as Record<string, unknown>;
  return {
    correct: isHexColor(record['correct']) ? record['correct'] : fallback.correct,
    wrong: isHexColor(record['wrong']) ? record['wrong'] : fallback.wrong,
    cursor: isHexColor(record['cursor']) ? record['cursor'] : fallback.cursor,
  };
}

/** 皮肤 / 配色偏好;旧备份没有这些字段时逐项回退默认值 */
function parseAppearance(value: unknown): AppearanceConfig {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return DEFAULT_APPEARANCE;
  }

  const record = value as Record<string, unknown>;
  return {
    skin: isSkinId(record['skin']) ? record['skin'] : DEFAULT_APPEARANCE.skin,
    intensity: clampIntensity(record['intensity']),
    effectColor: isHexColor(record['effectColor'])
      ? record['effectColor']
      : DEFAULT_APPEARANCE.effectColor,
    colorPreset: isColorPresetId(record['colorPreset'])
      ? record['colorPreset']
      : DEFAULT_APPEARANCE.colorPreset,
    customColors: parsePalette(record['customColors']),
  };
}

function parsePrefs(value: unknown): BackupPrefs {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return DEFAULT_PREFS;
  }

  const record = value as Record<string, unknown>;
  const rawStrictness = record['strictness'];
  return {
    theme: isThemeMode(record['theme']) ? record['theme'] : DEFAULT_PREFS.theme,
    strict: typeof record['strict'] === 'boolean' ? record['strict'] : DEFAULT_PREFS.strict,
    detectReversal:
      typeof record['detectReversal'] === 'boolean'
        ? record['detectReversal']
        : DEFAULT_PREFS.detectReversal,
    strictness:
      typeof rawStrictness === 'number' && Number.isFinite(rawStrictness)
        ? Math.min(1, Math.max(0, rawStrictness))
        : DEFAULT_PREFS.strictness,
    appearance: parseAppearance(record['appearance']),
    language: isLanguage(record['language']) ? record['language'] : DEFAULT_PREFS.language,
    zhFont: isZhFont(record['zhFont']) ? record['zhFont'] : DEFAULT_PREFS.zhFont,
  };
}

/**
 * 解析备份文本。
 * 拒绝:非 JSON、不是 TypingTyping 备份、版本高于当前应用、字段类型错误、重复 id。
 */
export function parseBackup(
  text: string,
  currentVersion: number = SCHEMA_VERSION,
): ParseBackupResult {
  if (text.length > MAX_BACKUP_CHARS) {
    return { ok: false, error: '备份文件过大,无法导入' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: '不是合法的 JSON 文件' };
  }

  try {
    const root = asRecord(parsed, '备份文件');
    if (root['app'] !== BACKUP_APP) {
      fail('这不是 TypingTyping 的备份文件');
    }
    if (root['kind'] !== undefined && root['kind'] !== BACKUP_KIND) {
      fail('备份文件类型不正确');
    }

    const version = requireInteger(root, 'schemaVersion', '备份文件', 1);
    if (version > currentVersion) {
      fail(`备份版本 ${version} 高于当前应用支持的 ${currentVersion},请先升级 TypingTyping`);
    }

    const rawSessions = root['sessions'];
    if (!Array.isArray(rawSessions)) fail('备份文件缺少 sessions 数组');
    if (rawSessions.length > MAX_BACKUP_SESSIONS) {
      fail('备份里的记录数量超出上限');
    }

    const notes: string[] = [];
    let sessions: Session[];
    if (version === 1) {
      sessions = rawSessions.map((row, index) =>
        migrateSessionV1(parseLegacySession(row, `第 ${index + 1} 条记录`)),
      );
      notes.push(`已把 ${sessions.length} 条旧版记录迁移为当前格式`);
    } else {
      sessions = rawSessions.map((row, index) =>
        parseSession(row, `第 ${index + 1} 条记录`),
      );
    }

    const seen = new Set<string>();
    for (const session of sessions) {
      if (seen.has(session.id)) fail(`记录 id 重复:${session.id}`);
      seen.add(session.id);
    }

    sessions.sort((a, b) => b.startedAt - a.startedAt);

    const exportedAtValue = root['exportedAt'];
    const exportedAt =
      typeof exportedAtValue === 'string' && !Number.isNaN(Date.parse(exportedAtValue))
        ? exportedAtValue
        : new Date(0).toISOString();

    return {
      ok: true,
      payload: {
        app: BACKUP_APP,
        kind: BACKUP_KIND,
        schemaVersion: currentVersion,
        exportedAt,
        sessions,
        prefs: parsePrefs(root['prefs']),
      },
      notes,
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof BackupError ? error.message : '备份文件内容不完整',
    };
  }
}

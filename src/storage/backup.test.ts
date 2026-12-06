import { describe, expect, it } from 'vitest';

import type { Session } from '../core/types';
import { DEFAULT_APPEARANCE } from '../core/colors';
import {
  BACKUP_APP,
  BACKUP_KIND,
  buildExport,
  parseBackup,
  type BackupPrefs,
} from './backup';

const prefs: BackupPrefs = {
  theme: 'dark',
  strict: true,
  detectReversal: true,
  strictness: 1,
  appearance: DEFAULT_APPEARANCE,
  language: 'en',
  zhFont: 'kai',
};

let nextId = 1;

function makeSession(overrides: Partial<Session> = {}): Session {
  const id = overrides.id ?? `s-${nextId++}`;
  return {
    id,
    startedAt: 1_000,
    endedAt: 61_000,
    language: 'en',
    runKind: 'level',
    levelId: 1,
    durationMs: 60_000,
    textLength: 200,
    correctChars: 200,
    typedChars: 200,
    submittedChars: 200,
    errors: 0,
    wpm: 60,
    rawWpm: 60,
    accuracy: 100,
    consistency: 90,
    kps: 4,
    errorsByKey: {},
    stars: 5,
    score: 100,
    samples: [],
    ...overrides,
  };
}

describe('buildExport', () => {
  it('生成带 app / kind / schemaVersion / prefs 的单文件备份', () => {
    const payload = buildExport([makeSession()], prefs, new Date('2026-12-05T10:00:00Z'));

    expect(payload.app).toBe(BACKUP_APP);
    expect(payload.kind).toBe(BACKUP_KIND);
    expect(payload.schemaVersion).toBe(3);
    expect(payload.exportedAt).toBe('2026-12-05T10:00:00.000Z');
    expect(payload.prefs).toEqual(prefs);
    expect(payload.sessions).toHaveLength(1);
  });

  it('记录按开始时间从新到旧排', () => {
    const payload = buildExport(
      [makeSession({ id: 'old', startedAt: 1_000 }), makeSession({ id: 'new', startedAt: 9_000 })],
      prefs,
    );

    expect(payload.sessions.map((session) => session.id)).toEqual(['new', 'old']);
  });
});

describe('parseBackup', () => {
  it('导出的 JSON 能完整读回', () => {
    const session = makeSession({
      samples: [
        { t: 1_000, speed: 50, rawSpeed: 55, accuracy: 98, kps: 3.5, errors: 1 },
      ],
    });
    const payload = buildExport([session], prefs);
    const result = parseBackup(JSON.stringify(payload));

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.payload.sessions).toHaveLength(1);
    expect(result.payload.sessions[0]).toEqual(session);
    expect(result.payload.prefs).toEqual(prefs);
    expect(result.notes).toEqual([]);
  });

  it('拒绝非 JSON', () => {
    const result = parseBackup('{oops');

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toMatch(/JSON/);
  });

  it('拒绝其他应用的 JSON', () => {
    const result = parseBackup(JSON.stringify({ app: 'OtherApp', schemaVersion: 2, sessions: [] }));

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toMatch(/TypingTyping/);
  });

  it('拒绝高于当前版本的备份', () => {
    const result = parseBackup(
      JSON.stringify({ app: BACKUP_APP, kind: BACKUP_KIND, schemaVersion: 99, sessions: [] }),
    );

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toMatch(/高于当前应用/);
  });

  it('拒绝重复 id', () => {
    const duplicated = [makeSession({ id: 'same' }), makeSession({ id: 'same' })];
    const result = parseBackup(JSON.stringify(buildExport(duplicated, prefs)));

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toMatch(/id 重复/);
  });

  it('拒绝字段不一致的记录', () => {
    const broken = { ...makeSession(), correctChars: 999 };
    const result = parseBackup(JSON.stringify(buildExport([broken], prefs)));

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toMatch(/correctChars/);
  });

  it('关卡记录必须带 levelId', () => {
    const session = makeSession();
    const broken = { ...session, levelId: undefined };
    const result = parseBackup(JSON.stringify(buildExport([broken], prefs)));

    expect(result.ok).toBe(false);
  });

  it('无尽记录不允许带 levelId', () => {
    const broken = { ...makeSession({ runKind: 'endless' }), levelId: 3 };
    const result = parseBackup(JSON.stringify(buildExport([broken], prefs)));

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toMatch(/levelId/);
  });

  it('偏好缺失或非法时回退默认值', () => {
    const result = parseBackup(
      JSON.stringify({
        app: BACKUP_APP,
        kind: BACKUP_KIND,
        schemaVersion: 2,
        sessions: [],
        prefs: { theme: 'neon', strict: 'yes' },
      }),
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.payload.prefs).toEqual({
      theme: 'system',
      strict: false,
      detectReversal: true,
      strictness: 1,
      appearance: DEFAULT_APPEARANCE,
      language: 'en',
      zhFont: 'kai',
    });
  });
});

describe('parseBackup · v1 迁移', () => {
  const legacyRow = {
    id: 'old-1',
    startedAt: 1_000,
    mode: 'time',
    language: 'en',
    durationMs: 60_000,
    textLength: 300,
    correctChars: 250,
    incorrectChars: 10,
    wpm: 50,
    rawWpm: 52,
    accuracy: 96,
    consistency: 88,
  };

  it('把 v1 记录迁移成当前 Session,并给出提示', () => {
    const result = parseBackup(
      JSON.stringify({
        app: BACKUP_APP,
        schemaVersion: 1,
        sessions: [legacyRow],
        prefs,
      }),
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.payload.schemaVersion).toBe(3);
    expect(result.payload.sessions[0]?.runKind).toBe('endless');
    expect(result.payload.sessions[0]?.stars).toBe(4);
    expect(result.notes[0]).toMatch(/旧版记录/);
  });

  it('v1 记录字段非法时拒绝导入', () => {
    const result = parseBackup(
      JSON.stringify({
        app: BACKUP_APP,
        schemaVersion: 1,
        sessions: [{ ...legacyRow, mode: 'unknown' }],
      }),
    );

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toMatch(/mode/);
  });
});

describe('parseBackup · 中文记录(M3)', () => {
  it('zhMode 与 prefs.language / zhFont 能原样往返', () => {
    const session = makeSession({ language: 'zh', zhMode: 'pinyin' });
    const payload = buildExport([session], {
      theme: 'dark',
      strict: false,
      detectReversal: false,
      strictness: 0.5,
      appearance: DEFAULT_APPEARANCE,
      language: 'zh',
      zhFont: 'song',
    });
    const result = parseBackup(JSON.stringify(payload));

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.payload.sessions[0]?.language).toBe('zh');
    expect(result.payload.sessions[0]?.zhMode).toBe('pinyin');
    expect(result.payload.prefs.language).toBe('zh');
    expect(result.payload.prefs.zhFont).toBe('song');
    expect(result.payload.prefs.detectReversal).toBe(false);
  });

  it('旧 v2 备份没有 language / zhMode 时回退英文且不报错', () => {
    const result = parseBackup(
      JSON.stringify({
        app: BACKUP_APP,
        schemaVersion: 2,
        sessions: [makeSession({ language: 'en' })],
        prefs: { theme: 'light', strict: true },
      }),
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.payload.prefs.language).toBe('en');
    expect(result.payload.prefs.zhFont).toBe('kai');
    expect(result.payload.sessions[0]?.zhMode).toBeUndefined();
  });

  it('zhMode 非法时拒绝导入', () => {
    const bad = { ...makeSession(), zhMode: 'unknown' };
    const result = parseBackup(
      JSON.stringify({
        app: BACKUP_APP,
        schemaVersion: 2,
        sessions: [bad],
        prefs,
      }),
    );

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toMatch(/zhMode/);
  });
});

describe('parseBackup · 皮肤 / 配色(M8)', () => {
  it('皮肤、强度、效果色、自定义配色与严格度能原样往返', () => {
    const appearance = {
      skin: 'trail' as const,
      intensity: 0.4,
      effectColor: '#ff5fa2',
      colorPreset: 'custom' as const,
      customColors: {
        correct: '#1558c9',
        wrong: '#a8500a',
        cursor: '#7b1fa2',
      },
    };
    const payload = buildExport([makeSession()], {
      ...prefs,
      strictness: 0.35,
      appearance,
    });
    const result = parseBackup(JSON.stringify(payload));

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.payload.prefs.strictness).toBe(0.35);
    expect(result.payload.prefs.appearance).toEqual(appearance);
  });

  it('旧备份没有皮肤字段时回退默认外观,严格度回退最右端', () => {
    const result = parseBackup(
      JSON.stringify({
        app: BACKUP_APP,
        schemaVersion: 2,
        sessions: [],
        prefs: { theme: 'light', strict: true },
      }),
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.payload.prefs.appearance).toEqual(DEFAULT_APPEARANCE);
    expect(result.payload.prefs.strictness).toBe(1);
  });

  it('皮肤 / 强度 / 颜色非法时逐项回退,不整份拒绝', () => {
    const result = parseBackup(
      JSON.stringify({
        app: BACKUP_APP,
        schemaVersion: 3,
        sessions: [],
        prefs: {
          appearance: {
            skin: 'neon',
            intensity: 99,
            effectColor: 'red',
            colorPreset: 'neon',
            customColors: { correct: 'red' },
          },
          strictness: -2,
        },
      }),
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.payload.prefs.appearance.skin).toBe('none');
    expect(result.payload.prefs.appearance.intensity).toBe(1);
    expect(result.payload.prefs.appearance.effectColor).toBe(DEFAULT_APPEARANCE.effectColor);
    expect(result.payload.prefs.appearance.colorPreset).toBe('default');
    expect(result.payload.prefs.appearance.customColors.correct).toBe(
      DEFAULT_APPEARANCE.customColors.correct,
    );
    expect(result.payload.prefs.strictness).toBe(0);
  });
});

describe('parseBackup · 专项记录(M5)', () => {
  it('runKind=drill 与 drillId 能原样往返', () => {
    const session = makeSession({
      runKind: 'drill',
      levelId: undefined,
      drillId: 'zh-final-ie-ei',
      contentId: 'drill-zh-final-ie-ei-1',
    });
    const result = parseBackup(JSON.stringify(buildExport([session], prefs)));

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.payload.sessions[0]?.runKind).toBe('drill');
    expect(result.payload.sessions[0]?.drillId).toBe('zh-final-ie-ei');
    expect(result.payload.sessions[0]?.levelId).toBeUndefined();
  });

  it('专项记录缺少或写错 drillId 时拒绝', () => {
    const missing = makeSession({ runKind: 'drill', levelId: undefined });
    const wrong = {
      ...makeSession({ runKind: 'drill', levelId: undefined }),
      drillId: 'not-a-group',
    } as unknown as Session;
    expect(parseBackup(JSON.stringify(buildExport([missing], prefs))).ok).toBe(false);
    expect(parseBackup(JSON.stringify(buildExport([wrong], prefs))).ok).toBe(false);
  });

  it('非专项记录带 drillId 时拒绝', () => {
    const broken = {
      ...makeSession({ runKind: 'level' }),
      drillId: 'zh-final-ie-ei',
    } as unknown as Session;
    expect(parseBackup(JSON.stringify(buildExport([broken], prefs))).ok).toBe(false);
  });
});

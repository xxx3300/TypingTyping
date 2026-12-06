/**
 * 所有练习记录的持久化读写。
 *
 * 只有这一层可以碰 Dexie / IndexedDB。UI 与 core 不直接使用 db。
 * 读失败向上抛,由页面决定怎么提示;写失败不能静默吞掉。
 */

import type { Session } from '../core/types';
import { buildExport, type BackupPrefs, type ExportPayload } from './backup';
import { clearCustomTextSelection } from './custom-text';
import { db } from './db';
import {
  clearPreferences,
  readAppearance,
  readLanguage,
  readPracticeConfig,
  readTheme,
  readZhFont,
  writeAppearance,
  writeLanguage,
  writePracticeConfig,
  writeTheme,
  writeZhFont,
} from './prefs';

/** 保存一条记录。重复 id 直接覆盖(不会出现两条同 id) */
export async function saveSession(session: Session): Promise<void> {
  await db.sessions.put(session);
}

/** 全部记录,按开始时间从新到旧 */
export async function listSessions(): Promise<Session[]> {
  return db.sessions.orderBy('startedAt').reverse().toArray();
}

/** 最近一局;没有记录时返回 undefined */
export async function getLatestSession(): Promise<Session | undefined> {
  return db.sessions.orderBy('startedAt').last();
}

/** 按 id 取一条 */
export async function getSession(id: string): Promise<Session | undefined> {
  return db.sessions.get(id);
}

/** 删除一条记录。结果页右滑删除用 */
export async function deleteSession(id: string): Promise<void> {
  await db.sessions.delete(id);
}

/** 记录条数。设置页的「将删除多少条」用它 */
export async function countSessions(): Promise<number> {
  return db.sessions.count();
}

/** 读取当前偏好,供导出使用 */
export function readBackupPrefs(): BackupPrefs {
  const practice = readPracticeConfig();
  return {
    theme: readTheme(),
    strict: practice.strict,
    detectReversal: practice.detectReversal,
    strictness: practice.strictness,
    appearance: readAppearance(),
    language: readLanguage(),
    zhFont: readZhFont(),
  };
}

/** 导出全部数据(记录 + 界面偏好) */
export async function exportAll(): Promise<ExportPayload> {
  const sessions = await listSessions();
  return buildExport(sessions, readBackupPrefs());
}

/**
 * 导入备份:**替换**当前全部记录与偏好。
 * 在一个事务里先清空再写入,失败会整体回滚,不会留下半套数据。
 */
export async function importAll(payload: ExportPayload): Promise<void> {
  await db.transaction('rw', db.sessions, db.meta, async () => {
    await db.sessions.clear();
    if (payload.sessions.length > 0) {
      await db.sessions.bulkPut([...payload.sessions]);
    }
    await db.meta.put({
      key: 'lastImportAt',
      value: new Date().toISOString(),
    });
  });

  writeTheme(payload.prefs.theme);
  writePracticeConfig({
    strict: payload.prefs.strict,
    detectReversal: payload.prefs.detectReversal,
    strictness: payload.prefs.strictness,
  });
  writeAppearance(payload.prefs.appearance);
  writeLanguage(payload.prefs.language);
  writeZhFont(payload.prefs.zhFont);
}

/**
 * 清除本机练习数据(网页阶段范围):
 * - 清空 sessions / meta
 * - 删除应用写入的 localStorage 偏好
 * - 关闭并删除整个 IndexedDB 库,避免残留空库
 *
 * 只做网页阶段能做的部分;%APPDATA%\TypingTyping 目录清理属于 M9。
 * 调用方应在完成后刷新页面,Dexie 实例会重新打开一个空库。
 */
export async function clearAppData(): Promise<void> {
  await db.sessions.clear();
  await db.meta.clear();
  await db.customTexts.clear();
  clearPreferences();
  clearCustomTextSelection();
  await db.delete();
}

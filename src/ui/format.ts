/**
 * 结果页 / 设置页共用的展示格式化。
 * 只做纯格式化,不碰存储与业务规则。
 */

import { getDrillGroup } from '../core/drills';
import type { Session } from '../core/types';

/** 用时:60 秒以上显示「X 分 Y 秒」,否则保留一位小数 */
export function formatDuration(durationMs: number): string {
  const seconds = durationMs / 1_000;
  if (seconds >= 60) {
    const minutes = Math.floor(seconds / 60);
    const rest = Math.round(seconds % 60);
    return `${minutes} 分 ${rest} 秒`;
  }
  return `${seconds.toFixed(1)} 秒`;
}

/** 一局的抬头:中文/英文 · 第 N 关 / 自定义文本 / 专项 / 旧无尽 */
export function formatSessionLabel(
  session: Pick<Session, 'language' | 'runKind' | 'levelId' | 'drillId'>,
): string {
  const language = session.language === 'zh' ? '中文' : '英文';
  let mode: string;
  if (session.runKind === 'level') {
    mode = `第 ${session.levelId ?? '?'} 关`;
  } else if (session.runKind === 'custom') {
    mode = '自定义文本';
  } else if (session.runKind === 'drill') {
    const group = session.drillId === undefined ? undefined : getDrillGroup(session.drillId);
    mode = group === undefined ? '专项练习' : `专项 · ${group.label}`;
  } else {
    mode = '旧无尽';
  }
  return `${language} · ${mode}`;
}

/** 历史列表里的时间:12/05 10:30 */
export function formatStartedAt(timestamp: number): string {
  const date = new Date(timestamp);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hour = String(date.getHours()).padStart(2, '0');
  const minute = String(date.getMinutes()).padStart(2, '0');
  return `${month}/${day} ${hour}:${minute}`;
}

/** 备份文件名里的时间戳:20261205-1030 */
export function formatBackupStamp(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hour = String(date.getHours()).padStart(2, '0');
  const minute = String(date.getMinutes()).padStart(2, '0');
  return `${year}${month}${day}-${hour}${minute}`;
}

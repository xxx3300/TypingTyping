import Dexie, { type EntityTable } from 'dexie';

import type { Session } from '../core/types';

/**
 * IndexedDB 封装。所有持久化读写都收在这一层,
 * 其他目录不得直接碰 indexedDB / localStorage。
 */

/** 键值元数据表:存 schemaVersion、待清理标记等 */
export interface MetaRow {
  readonly key: string;
  readonly value: string;
}

/**
 * 数据结构版本。
 * 改动 Session 结构时递增,并在构造函数的 upgrade 回调里写迁移,
 * 不允许让老数据变成无法读取的垃圾。
 */
export const SCHEMA_VERSION = 1;

export class TypingDatabase extends Dexie {
  sessions!: EntityTable<Session, 'id'>;
  meta!: EntityTable<MetaRow, 'key'>;

  constructor() {
    super('TypingTyping');
    this.version(SCHEMA_VERSION).stores({
      // startedAt 供趋势查询,[language+mode] 供 PB 分桶查询
      sessions: 'id, startedAt, [language+mode]',
      meta: 'key',
    });
  }
}

/** 全局唯一数据库实例。Dexie 在首次操作时才真正打开连接 */
export const db = new TypingDatabase();

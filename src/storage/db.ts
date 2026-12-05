import Dexie, { type EntityTable } from 'dexie';

import type { CustomText } from '../core/custom';
import type { Session } from '../core/types';
import { migrateSessions } from './schema';

/**
 * IndexedDB 封装。所有持久化读写都收在这一层,
 * 其他目录不得直接碰 indexedDB / localStorage。
 *
 * 所有业务读写都在 storage/sessions.ts,本文件只负责连接与 schema。
 */

/** 键值元数据表:存 schemaVersion、最近导入时间等 */
export interface MetaRow {
  readonly key: string;
  readonly value: string;
}

export { SCHEMA_VERSION } from './schema';

export class TypingDatabase extends Dexie {
  sessions!: EntityTable<Session, 'id'>;
  meta!: EntityTable<MetaRow, 'key'>;
  customTexts!: EntityTable<CustomText, 'id'>;

  constructor() {
    super('TypingTyping');

    // 必须保留 v1 声明,否则老库不会走 upgrade 回调
    this.version(1).stores({
      sessions: 'id, startedAt, [language+mode]',
      meta: 'key',
    });

    this.version(2)
      .stores({
        // startedAt 供历史列表/趋势查询;[language+runKind] 与 [runKind+levelId] 供 PB 分桶
        sessions: 'id, startedAt, [language+runKind], [runKind+levelId]',
        meta: 'key',
      })
      .upgrade(async (transaction) => {
        const table = transaction.table('sessions');
        const rows: unknown[] = await table.toArray();
        const migrated = migrateSessions(1, rows);

        await table.clear();
        if (migrated.length > 0) {
          await table.bulkPut(migrated);
        }
      });

    // v3:自定义文本从「只保留一份」改为多篇管理,并搬进 IndexedDB(§10.4)
    this.version(3).stores({
      sessions: 'id, startedAt, [language+runKind], [runKind+levelId]',
      meta: 'key',
      customTexts: 'id, language, updatedAt',
    });
  }
}

/** 全局唯一数据库实例。Dexie 在首次操作时才真正打开连接 */
export const db = new TypingDatabase();

import type { ReactElement } from 'react';

import type { Session } from '../../core/types';
import { formatSessionLabel, formatStartedAt } from '../format';
import SwipeToDeleteRow from './SwipeToDeleteRow';

/**
 * 历史记录单行:内容 + 左滑删除。
 *
 * 滑动、回弹、键盘展开与圆形删除按钮都在 SwipeToDeleteRow 里,
 * 这里只负责把一条 Session 摆成历史行。
 */

export interface SwipeableHistoryRowProps {
  readonly session: Session;
  readonly active: boolean;
  readonly open: boolean;
  readonly deleting: boolean;
  readonly onOpen: (open: boolean) => void;
  readonly onSelect: (id: string) => void;
  readonly onDelete: (id: string) => void;
}

export default function SwipeableHistoryRow({
  session,
  active,
  open,
  deleting,
  onOpen,
  onSelect,
  onDelete,
}: SwipeableHistoryRowProps): ReactElement {
  const label = formatSessionLabel(session);

  return (
    <SwipeToDeleteRow
      active={active}
      open={open}
      deleting={deleting}
      deleteLabel={`删除 ${label} 记录`}
      onOpen={onOpen}
      onActivate={() => {
        onSelect(session.id);
      }}
      onDelete={() => {
        onDelete(session.id);
      }}
    >
      <span className="history__main">
        <span className="history__label">{label}</span>
        <time className="history__time" dateTime={new Date(session.startedAt).toISOString()}>
          {formatStartedAt(session.startedAt)}
        </time>
      </span>

      <span className="history__stars">
        {session.stars === null ? '局太短' : `${session.stars} 星`}
      </span>

      <span className="history__wpm">
        {Math.round(session.wpm)}
        <small>{session.language === 'zh' ? '字/分' : 'WPM'}</small>
      </span>
      <span className="history__accuracy">{Math.round(session.accuracy)}%</span>
    </SwipeToDeleteRow>
  );
}

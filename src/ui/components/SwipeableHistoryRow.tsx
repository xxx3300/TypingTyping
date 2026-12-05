import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
} from 'react';

import type { Session } from '../../core/types';
import { formatSessionLabel, formatStartedAt } from '../format';
import { TrashIcon } from './PracticeIcons';

/**
 * 历史记录单行:左滑露出圆形删除按钮。
 *
 * 交互:
 * - 记录条向左拖动,右侧露出圆形删除按钮;拖过阈值松手会弹开,否则回弹关闭。
 * - 拖过按钮宽度后继续拖有阻尼,松手会超出回弹,不硬拽。
 * - 反方向(右滑)只有很轻的阻尼,不会露出红底。
 * - 打开时点击记录条先收起;点圆形按钮才真正删除。
 * - 同一时间只允许一行打开(由父组件 openId 控制)。
 * - 键盘 Delete/Backspace 可展开,展开后焦点到删除按钮。
 */

const ACTION_WIDTH = 64;
const OPEN_THRESHOLD = ACTION_WIDTH * 0.42;
const OVERDRAG = 22;
const MAX_OFFSET = ACTION_WIDTH + OVERDRAG;

export interface SwipeableHistoryRowProps {
  readonly session: Session;
  readonly active: boolean;
  readonly open: boolean;
  readonly deleting: boolean;
  readonly onOpen: (open: boolean) => void;
  readonly onSelect: (id: string) => void;
  readonly onDelete: (id: string) => void;
}

interface DragState {
  readonly pointerId: number;
  readonly startX: number;
  readonly startY: number;
  readonly startOffset: number;
  axis: 'x' | 'y' | null;
  moved: boolean;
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
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const offsetRef = useRef(0);
  const dragRef = useRef<DragState | null>(null);
  const suppressClickRef = useRef(false);
  const deleteRef = useRef<HTMLButtonElement>(null);
  const label = formatSessionLabel(session);

  // 外部状态(打开/关闭/拖拽结束)变化时,弹到目标位置
  useEffect(() => {
    if (dragging) return;
    const target = open ? -ACTION_WIDTH : 0;
    offsetRef.current = target;
    setOffset(target);
  }, [open, dragging]);

  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>): void => {
    if (deleting) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;

    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startOffset: offsetRef.current,
      axis: null,
      moved: false,
    };
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: PointerEvent<HTMLButtonElement>): void => {
    const drag = dragRef.current;
    if (drag === null || drag.pointerId !== event.pointerId) return;

    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;

    // 先判断方向:纵向手势交还给页面滚动
    if (drag.axis === null) {
      if (Math.abs(dx) < 4 && Math.abs(dy) < 4) return;
      drag.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (drag.axis === 'y') {
        dragRef.current = null;
        setDragging(false);
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId);
        }
        return;
      }
    }

    if (drag.axis !== 'x') return;
    event.preventDefault();

    if (Math.abs(dx) > 6) drag.moved = true;

    const raw = drag.startOffset + dx;
    let next: number;
    if (raw > 0) {
      // 反方向(右滑)只给一点阻尼,不露出任何底色
      next = raw * 0.2;
    } else if (raw < -ACTION_WIDTH) {
      // 超过按钮宽度后加阻尼,松手再回弹
      next = -ACTION_WIDTH + (raw + ACTION_WIDTH) * 0.35;
    } else {
      next = raw;
    }

    const clamped = Math.max(-MAX_OFFSET, Math.min(12, next));
    offsetRef.current = clamped;
    setOffset(clamped);
  };

  const finishDrag = (event: PointerEvent<HTMLButtonElement>): void => {
    const drag = dragRef.current;
    if (drag === null) return;
    dragRef.current = null;
    setDragging(false);

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    if (drag.axis !== 'x') return;

    if (drag.moved) {
      // 拖拽后的 click 不该再触发选择
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 300);
    }

    onOpen(offsetRef.current < -OPEN_THRESHOLD);
  };

  const handleClick = (): void => {
    if (suppressClickRef.current || deleting) return;
    if (open) {
      onOpen(false);
      return;
    }
    onSelect(session.id);
  };

  const handlePointerCancel = (event: PointerEvent<HTMLButtonElement>): void => {
    if (dragRef.current === null) return;
    dragRef.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    onOpen(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>): void => {
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      if (!open) onOpen(true);
      // 等父组件把 open 写回来,再把焦点送到删除按钮
      window.setTimeout(() => {
        deleteRef.current?.focus({ preventScroll: true });
      }, 0);
      return;
    }

    if (event.key === 'Escape' && open) {
      event.preventDefault();
      onOpen(false);
    }
  };

  const itemClassName = [
    'history__item',
    active ? 'history__item--active' : '',
    dragging ? 'history__item--dragging' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <li className={deleting ? 'history__row history__row--deleting' : 'history__row'}>
      <button
        type="button"
        className="history__delete"
        ref={deleteRef}
        tabIndex={open ? 0 : -1}
        disabled={deleting}
        aria-label={`删除 ${label} 记录`}
        onClick={() => {
          onDelete(session.id);
        }}
      >
        <TrashIcon />
      </button>

      <button
        type="button"
        className={itemClassName}
        style={{ transform: `translate3d(${offset}px, 0, 0)` } as CSSProperties}
        aria-pressed={active}
        aria-expanded={open}
        aria-busy={deleting}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={handlePointerCancel}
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
      </button>
    </li>
  );
}

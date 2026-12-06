import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
} from 'react';

import { TrashIcon } from './PracticeIcons';

/**
 * 通用「左滑删除」行。
 *
 * 结果页历史记录与自定义文本「我的文本」共用同一套交互和样式:
 * - 记录条向左拖动,右侧露出圆形删除按钮;拖过阈值松手弹开,否则回弹。
 * - 拖过按钮宽度后继续拖有阻尼,松手会超出回弹,不硬拽。
 * - 反方向(右滑)只有很轻的阻尼,不会露出红底。
 * - 同一时间只允许一行打开(由父组件的 open 控制)。
 * - 键盘 Delete/Backspace 可展开,展开后焦点到删除按钮。
 * - 删除本身不弹确认框,由父组件决定删除后如何更新列表。
 */

const ACTION_WIDTH = 64;
const OPEN_THRESHOLD = ACTION_WIDTH * 0.42;
const OVERDRAG = 22;
const MAX_OFFSET = ACTION_WIDTH + OVERDRAG;

export interface SwipeToDeleteRowProps {
  readonly active: boolean;
  readonly open: boolean;
  readonly deleting: boolean;
  /** 删除按钮的读屏文案,例如「删除 英文 · 第 3 关 记录」 */
  readonly deleteLabel: string;
  /** 展开 / 收起;同一时间只允许一行打开 */
  readonly onOpen: (open: boolean) => void;
  /** 点击记录条本身(不是删除按钮) */
  readonly onActivate: () => void;
  readonly onDelete: () => void;
  /** 追加到记录条上的修饰类,例如调整列数 */
  readonly className?: string;
  readonly children: ReactNode;
}

interface DragState {
  readonly pointerId: number;
  readonly startX: number;
  readonly startY: number;
  readonly startOffset: number;
  axis: 'x' | 'y' | null;
  moved: boolean;
}

export default function SwipeToDeleteRow({
  active,
  open,
  deleting,
  deleteLabel,
  onOpen,
  onActivate,
  onDelete,
  className,
  children,
}: SwipeToDeleteRowProps): ReactElement {
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const offsetRef = useRef(0);
  const dragRef = useRef<DragState | null>(null);
  const suppressClickRef = useRef(false);
  const deleteRef = useRef<HTMLButtonElement>(null);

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
    onActivate();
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
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  // 删除按钮透明度直接跟左滑距离走：按住拖动多少，红色就露多少
  const deleteOpacity = Math.max(0, Math.min(1, -offset / ACTION_WIDTH));

  return (
    <li className={deleting ? 'history__row history__row--deleting' : 'history__row'}>
      <button
        type="button"
        className="history__delete"
        ref={deleteRef}
        tabIndex={open ? 0 : -1}
        disabled={deleting}
        aria-label={deleteLabel}
        style={{ opacity: deleteOpacity }}
        onClick={onDelete}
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
        {children}
      </button>
    </li>
  );
}

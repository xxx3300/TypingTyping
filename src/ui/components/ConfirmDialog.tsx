import {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';

/**
 * 通用二次确认框。用于「清除本机练习数据」与「导入替换」。
 *
 * 打开 / 关闭都带过渡,不允许元素突然出现或消失(§9.6)。
 * 危险操作默认把焦点放在「取消」上,避免回车误删。
 */

export interface ConfirmDialogProps {
  readonly open: boolean;
  readonly title: string;
  readonly children: ReactNode;
  readonly confirmLabel: string;
  readonly cancelLabel?: string;
  /** 只显示一个主按钮时关掉取消按钮（Esc / 点遮罩仍可关闭） */
  readonly showCancel?: boolean;
  readonly danger?: boolean;
  readonly busy?: boolean;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}

export default function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel = '取消',
  showCancel = true,
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps): ReactElement | null {
  const [mounted, setMounted] = useState(open);
  const [closing, setClosing] = useState(false);
  const titleId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) {
      setMounted(true);
      setClosing(false);
      return undefined;
    }

    if (!mounted) return undefined;
    setClosing(true);
    const timer = window.setTimeout(() => {
      setMounted(false);
      setClosing(false);
    }, 180);
    return () => {
      window.clearTimeout(timer);
    };
  }, [open, mounted]);

  // 危险操作先聚焦取消;普通操作聚焦确认
  useEffect(() => {
    if (!open || !mounted) return;
    (danger && showCancel ? cancelRef : confirmRef).current?.focus({ preventScroll: true });
  }, [open, mounted, danger, showCancel]);

  useEffect(() => {
    if (!open) return undefined;

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && !busy) {
        event.preventDefault();
        onCancel();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, busy, onCancel]);

  if (!mounted) return null;

  return createPortal(
    <div className={closing ? 'dialog dialog--closing' : 'dialog'}>
      <div
        className="dialog__backdrop"
        aria-hidden="true"
        onClick={() => {
          if (!busy) onCancel();
        }}
      />

      <section
        className="dialog__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <h2 className="dialog__title" id={titleId}>
          {title}
        </h2>

        <div className="dialog__body">{children}</div>

        <div className="dialog__actions">
          {showCancel ? (
            <button
              type="button"
              className="button"
              ref={cancelRef}
              disabled={busy}
              onClick={onCancel}
            >
              {cancelLabel}
            </button>
          ) : null}
          <button
            type="button"
            className={danger ? 'button button--danger' : 'button button--primary'}
            ref={confirmRef}
            disabled={busy}
            onClick={onConfirm}
          >
            {busy ? '处理中…' : confirmLabel}
          </button>
        </div>
      </section>
    </div>,
    document.body,
  );
}

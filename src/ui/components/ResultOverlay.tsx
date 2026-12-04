import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
} from 'react';
import { createPortal } from 'react-dom';

import type { PracticeMetrics, RatingResult } from '../../core/types';
import { CloseIcon, StarIcon } from './PracticeIcons';

/**
 * 临时结算层(M1 不存档)。
 *
 * 从底部浮起 240ms;星级逐颗点亮,间隔 70ms。
 * 关闭时也走淡出,不允许元素突然消失(§9.6)。
 *
 * 用 portal 挂到 body:页面进场动画带 transform,会让 fixed 相对页面定位,
 * 结算层必须相对视口,否则在长页面上会被截断。
 */

export interface ResultOverlayProps {
  readonly visible: boolean;
  readonly modeLabel: string;
  readonly secondaryLabel: string;
  readonly metrics: PracticeMetrics;
  readonly rating: RatingResult;
  readonly onRestart: () => void;
  readonly onNext: () => void;
  readonly onClose: () => void;
}

function formatDuration(durationMs: number): string {
  const seconds = durationMs / 1_000;
  if (seconds >= 60) {
    const minutes = Math.floor(seconds / 60);
    const rest = Math.round(seconds % 60);
    return `${minutes} 分 ${rest} 秒`;
  }
  return `${seconds.toFixed(1)} 秒`;
}

export default function ResultOverlay({
  visible,
  modeLabel,
  secondaryLabel,
  metrics,
  rating,
  onRestart,
  onNext,
  onClose,
}: ResultOverlayProps): ReactElement | null {
  const [mounted, setMounted] = useState(visible);
  const [closing, setClosing] = useState(false);
  const primaryRef = useRef<HTMLButtonElement>(null);

  // 结算内容在打开时冻结:点「再来一局」后底层已经是新一局,
  // 关闭动画期间不能把新数据闪出来。
  const [snapshot, setSnapshot] = useState({ metrics, rating, modeLabel });

  useEffect(() => {
    if (visible) {
      setSnapshot({ metrics, rating, modeLabel });
    }
  }, [visible, metrics, rating, modeLabel]);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      setClosing(false);
      return undefined;
    }
    if (!mounted) return undefined;

    setClosing(true);
    const timer = window.setTimeout(() => {
      setMounted(false);
      setClosing(false);
    }, 220);
    return () => {
      window.clearTimeout(timer);
    };
  }, [visible, mounted]);

  useEffect(() => {
    if (visible && mounted) {
      primaryRef.current?.focus({ preventScroll: true });
    }
  }, [visible, mounted]);

  if (!mounted) return null;

  const shownMetrics = snapshot.metrics;
  const shownRating = snapshot.rating;
  const shownMode = snapshot.modeLabel;
  const stars = shownRating.stars ?? 0;
  const items = [
    { label: '净 WPM', value: Math.round(shownMetrics.netWpm).toString() },
    { label: '准确率', value: `${Math.round(shownMetrics.accuracy)}%` },
    {
      label: '一致性',
      value:
        shownMetrics.consistency === null
          ? '—'
          : Math.round(shownMetrics.consistency).toString(),
    },
    { label: '每秒击键 KPS', value: shownMetrics.kps.toFixed(1) },
  ];

  return createPortal(
    <div
      className={closing ? 'result result--closing' : 'result'}
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="result__backdrop" aria-hidden="true" onMouseDown={onClose} />

      <section
        className="result__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="result-title"
      >
        <button type="button" className="result__close" onClick={onClose} aria-label="关闭结算">
          <CloseIcon />
        </button>

        <header className="result__head">
          <span className="result__eyebrow">本局结算 · {shownMode}</span>
          <h2 className="result__title" id="result-title">
            {shownRating.stars === 5
              ? '手感来了'
              : shownRating.stars === 4
                ? '状态不错'
                : '这一局结束了'}
          </h2>
          <p className="result__sub">
            {shownRating.tooShort
              ? '不足 15 秒,本局不评级。'
              : `综合 ${shownRating.score ?? '—'} 分`}
          </p>
        </header>

        <div
          className={shownRating.tooShort ? 'result__stars result__stars--short' : 'result__stars'}
          role="img"
          aria-label={shownRating.tooShort ? '本局不评级' : `${stars} 星`}
        >
          {[0, 1, 2, 3, 4].map((index) => {
            const filled = index < stars;
            return (
              <span
                className={filled ? 'star star--on' : 'star'}
                key={index}
                style={{ '--i': index } as CSSProperties}
              >
                <StarIcon filled={filled} />
              </span>
            );
          })}
          {shownRating.tooShort ? <span className="result__short-tag">局太短</span> : null}
        </div>

        <div className="result__metrics">
          {items.map((item) => (
            <div className="result__metric" key={item.label}>
              <span className="result__metric-value">{item.value}</span>
              <span className="result__metric-label">{item.label}</span>
            </div>
          ))}
        </div>

        <div className="result__secondary">
          <span>原始 WPM {Math.round(shownMetrics.rawWpm)}</span>
          <span>用时 {formatDuration(shownMetrics.durationMs)}</span>
          <span>提交 {shownMetrics.submittedChars} 字符</span>
          <span>错误 {shownMetrics.errors}</span>
        </div>

        <div className="result__actions">
          <button type="button" className="button button--primary" ref={primaryRef} onClick={onRestart}>
            重新开始
          </button>
          <button type="button" className="button" onClick={onNext}>
            {secondaryLabel}
          </button>
        </div>
      </section>
    </div>,
    document.body,
  );
}

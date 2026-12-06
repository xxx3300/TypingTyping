import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
} from 'react';
import { createPortal } from 'react-dom';

import type { DrillSuggestion } from '../../core/drills';
import type { PracticeMetrics, RatingResult } from '../../core/types';
import {
  pickCheer,
  pickRandom,
  resultCharacterPool,
  type HalfCharacter,
} from '../characters';
import { formatDuration } from '../format';
import BackButton from './BackButton';
import { StarIcon } from './PracticeIcons';
import PlayfulBubble from './PlayfulBubble';

/**
 * 结算层。M2 起这一局的成绩已由 practice-store 自动存档,
 * 这里只负责当场展示,不改动已保存的数据。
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
  /** 速度口径:英文「净 WPM」,中文「字/分」 */
  readonly speedLabel?: string;
  /** 左上角返回键的提示文案 */
  readonly closeLabel?: string;
  /** 打反检测的推断结果;没有达到阈值时为 null */
  readonly suggestion?: DrillSuggestion | null;
  /** 一键进入建议的专项 */
  readonly onOpenSuggestion?: () => void;
  readonly onRestart: () => void;
  readonly onNext: () => void;
  readonly onClose: () => void;
  /** 局太短 / 未达标时隐藏「下一关」，避免绕过解锁 */
  readonly showSecondary?: boolean;
}

export default function ResultOverlay({
  visible,
  modeLabel,
  secondaryLabel,
  metrics,
  rating,
  speedLabel = '净 WPM',
  closeLabel = '返回闯关页',
  suggestion = null,
  onOpenSuggestion,
  onRestart,
  onNext,
  onClose,
  showSecondary = true,
}: ResultOverlayProps): ReactElement | null {
  const [mounted, setMounted] = useState(visible);
  const [closing, setClosing] = useState(false);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  // 结算内容在打开时冻结:点「再来一局」后底层已经是新一局,
  // 关闭动画期间不能把新数据闪出来。
  const [snapshot, setSnapshot] = useState({
    metrics,
    rating,
    modeLabel,
    speedLabel,
    suggestion,
  });
  const [companion, setCompanion] = useState<HalfCharacter>(() =>
    pickRandom(resultCharacterPool(rating.stars)),
  );
  const [cheer, setCheer] = useState(() => pickCheer(rating.score, rating.stars));
  const wasVisible = useRef(false);
  const nextIsPrimary =
    showSecondary && !snapshot.rating.tooShort && (snapshot.rating.stars ?? 0) >= 4;

  useEffect(() => {
    if (visible) {
      setSnapshot({ metrics, rating, modeLabel, speedLabel, suggestion });
    }
  }, [visible, metrics, rating, modeLabel, speedLabel, suggestion]);

  // 每次真正打开结算层时,按星级换角色(1–2 嫌弃、4–5 惊喜、3 普通随机)和一句鼓励
  useLayoutEffect(() => {
    if (visible && !wasVisible.current) {
      setCompanion(pickRandom(resultCharacterPool(rating.stars)));
      setCheer(pickCheer(rating.score, rating.stars));
    }
    wasVisible.current = visible;
  }, [visible, rating.score, rating.stars]);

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
      (nextIsPrimary ? nextRef : primaryRef).current?.focus({ preventScroll: true });
    }
  }, [visible, mounted, nextIsPrimary]);

  if (!mounted) return null;

  const shownMetrics = snapshot.metrics;
  const shownRating = snapshot.rating;
  const shownMode = snapshot.modeLabel;
  const shownSuggestion = snapshot.suggestion;
  const stars = shownRating.stars ?? 0;
  const items = [
    { label: snapshot.speedLabel, value: Math.round(shownMetrics.netWpm).toString() },
    { label: '准确率', value: `${Math.round(shownMetrics.accuracy)}%` },
    { label: '每秒击键 KPS', value: shownMetrics.kps.toFixed(1) },
    { label: '用时', value: formatDuration(shownMetrics.durationMs).replaceAll(' ', '') },
    { label: '错误', value: shownMetrics.errors.toString() },
  ];

  return createPortal(
    <div
      className={closing ? 'result result--closing' : 'result'}
      role="presentation"
    >
      <div className="result__backdrop" aria-hidden="true" />

      <div className="result__stage">
        <section
          className="result__panel"
          role="dialog"
          aria-modal="true"
          aria-labelledby="result-title"
        >
        <BackButton label={closeLabel} className="result__close" onClick={onClose} />

        <div className="result__main">
          <header className="result__head">
            <span className="result__eyebrow">{shownMode.replace(/\s/g, '')}</span>
            <h2 className="result__title" id="result-title">
              {shownRating.stars === 5
                ? '手感来了'
                : shownRating.stars === 4
                  ? '状态不错'
                  : '这一局结束了'}
            </h2>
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

        {shownSuggestion !== null ? (
          <div className="result__suggestion" role="status">
            <span className="result__suggestion-text">
              可能是 <b>{shownSuggestion.group.label}</b> 打反（{shownSuggestion.count} 次），
              建议进行专项练习
            </span>
            {onOpenSuggestion !== undefined ? (
              <button
                type="button"
                className="button result__suggestion-button"
                onClick={onOpenSuggestion}
              >
                去练 {shownSuggestion.group.label}
              </button>
            ) : null}
          </div>
        ) : null}

        <div className="result__actions">
          <button
            type="button"
            className={nextIsPrimary ? 'button' : 'button button--primary'}
            ref={primaryRef}
            onClick={onRestart}
          >
            再来一次
          </button>
          {showSecondary ? (
            <button
              type="button"
              className={nextIsPrimary ? 'button button--primary' : 'button'}
              ref={nextRef}
              onClick={onNext}
            >
              {secondaryLabel}
            </button>
          ) : null}
        </div>
        </div>
        </section>

        <aside className="result__companion" aria-label="角色鼓励">
          <div className="result__cheer">
            <PlayfulBubble text={cheer} />
          </div>
          <img
            className="result__character"
            src={companion.src}
            alt=""
            draggable={false}
          />
        </aside>
      </div>
    </div>,
    document.body,
  );
}

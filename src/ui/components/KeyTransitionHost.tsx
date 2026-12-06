import { useEffect, useRef, useState, type CSSProperties, type ReactElement } from 'react';

import { navigate } from '../router';
import { useKeyTransitionStore, type KeyTransitionSource } from '../state/key-transition-store';
import { StarIcon } from './PracticeIcons';

/**
 * 关卡卡片 → 打字页的转场。
 *
 * 点击关卡后，卡片从原位移动到屏幕中心、稍微缩小并变成键帽样式；
 * 然后在中心短暂停留，放大铺满屏幕，切到打字页后淡出。
 *
 * 总时长约 1.25 秒；prefers-reduced-motion 直接切页。
 */

type Phase = 'lift' | 'move' | 'keycap' | 'expand' | 'fade';

const MOVE_MS = 340;
const KEYCAP_MS = 220;
const EXPAND_MS = 440;
const FADE_MS = 220;

interface Geometry {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly label: string;
  readonly title: string;
  readonly stars: number;
  readonly dx: number;
  readonly dy: number;
  readonly moveScale: number;
  readonly coverScale: number;
  readonly overlayWidth: number;
  readonly overlayHeight: number;
  readonly launchZoom: number;
}

function fallbackSource(): KeyTransitionSource {
  const size = 112;
  return {
    left: window.innerWidth / 2 - size / 2,
    top: window.innerHeight / 2 - size / 2,
    width: size,
    height: size,
    label: 'T',
    title: '',
    stars: 0,
  };
}

function buildGeometry(source: KeyTransitionSource): Geometry {
  const zoom = Number.parseFloat(window.getComputedStyle(document.body).zoom) || 1;
  const width = Math.max(1, source.width);
  const height = Math.max(1, source.height);
  const dx = window.innerWidth / 2 - (source.left + width / 2);
  const dy = window.innerHeight / 2 - (source.top + height / 2);
  // 卡片只稍微缩小；到中心后再变成 112×112 的键帽
  const moveScale = 0.82;
  const coverScale =
    Math.max(window.innerWidth / 112, window.innerHeight / 112) + 0.08;

  return {
    left: source.left,
    top: source.top,
    width,
    height,
    label: source.label,
    title: source.title,
    stars: source.stars,
    dx,
    dy,
    moveScale,
    coverScale,
    overlayWidth: window.innerWidth,
    overlayHeight: window.innerHeight,
    // 页面有 body zoom；转场层反向缩放，坐标直接使用视口像素
    launchZoom: 1 / zoom,
  };
}

export default function KeyTransitionHost(): ReactElement | null {
  const request = useKeyTransitionStore((state) => state.request);
  const target = useKeyTransitionStore((state) => state.target);
  const source = useKeyTransitionStore((state) => state.source);

  const [active, setActive] = useState(false);
  const [phase, setPhase] = useState<Phase>('lift');
  const [geometry, setGeometry] = useState<Geometry | null>(null);
  const timers = useRef<number[]>([]);
  const frames = useRef<number[]>([]);

  useEffect(() => {
    if (!target || request === 0) return undefined;

    const clearTimers = (): void => {
      for (const timer of timers.current) window.clearTimeout(timer);
      timers.current = [];
      for (const frame of frames.current) window.cancelAnimationFrame(frame);
      frames.current = [];
    };
    clearTimers();

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setActive(false);
      setPhase('lift');
      navigate(target);
      return undefined;
    }

    const next = buildGeometry(source ?? fallbackSource());
    setGeometry(next);
    setPhase('lift');
    setActive(true);

    frames.current.push(
      window.requestAnimationFrame(() => {
        frames.current.push(
          window.requestAnimationFrame(() => {
            setPhase('move');
          }),
        );
      }),
    );

    const keycapTimer = window.setTimeout(() => {
      setPhase('keycap');
    }, MOVE_MS + 40);

    const expandTimer = window.setTimeout(() => {
      setPhase('expand');
    }, MOVE_MS + 40 + KEYCAP_MS);

    const navigateTimer = window.setTimeout(() => {
      const root = document.getElementById('root');
      if (root) root.scrollTop = 0;
      navigate(target);
      setPhase('fade');
    }, MOVE_MS + 40 + KEYCAP_MS + EXPAND_MS);

    const finishTimer = window.setTimeout(() => {
      setActive(false);
      setPhase('lift');
    }, MOVE_MS + 40 + KEYCAP_MS + EXPAND_MS + FADE_MS);

    timers.current = [keycapTimer, expandTimer, navigateTimer, finishTimer];

    return () => {
      clearTimers();
    };
  }, [request, target, source]);

  // 转场期间锁住页面滚动，结束后恢复
  useEffect(() => {
    if (!active) return undefined;

    const root = document.getElementById('root');
    const previousBodyOverflow = document.body.style.overflow;
    const previousRootOverflow = root?.style.overflow ?? '';

    document.body.style.overflow = 'hidden';
    if (root) root.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousBodyOverflow;
      if (root) root.style.overflow = previousRootOverflow;
    };
  }, [active]);

  if (!active || geometry === null) return null;

  const cardClasses = ['level-launch__card'];
  if (phase !== 'lift') cardClasses.push('is-moving');
  if (phase === 'keycap' || phase === 'expand' || phase === 'fade') {
    cardClasses.push('is-keycap');
  }

  const keyClasses = ['level-launch__key'];
  if (phase === 'keycap' || phase === 'expand' || phase === 'fade') {
    keyClasses.push('is-visible');
  }
  if (phase === 'expand' || phase === 'fade') keyClasses.push('is-expanding');

  return (
    <div
      className={phase === 'fade' ? 'level-launch is-fading' : 'level-launch'}
      style={
        {
          '--launch-w': `${geometry.overlayWidth}px`,
          '--launch-h': `${geometry.overlayHeight}px`,
          '--launch-zoom': geometry.launchZoom,
          '--cover-scale': geometry.coverScale,
        } as CSSProperties
      }
      role="presentation"
      aria-hidden="true"
      key={request}
    >
      <div
        className={cardClasses.join(' ')}
        style={
          {
            '--sx': `${geometry.left}px`,
            '--sy': `${geometry.top}px`,
            '--sw': `${geometry.width}px`,
            '--sh': `${geometry.height}px`,
            '--dx': `${geometry.dx}px`,
            '--dy': `${geometry.dy}px`,
            '--move-scale': geometry.moveScale,
            '--cover-scale': geometry.coverScale,
          } as CSSProperties
        }
      >
        <div className="level-launch__face">
          <span className="level-launch__num">{geometry.label}</span>
          <span className="level-launch__title">{geometry.title}</span>
          <span className="level-launch__stars">
            {[1, 2, 3, 4, 5].map((index) => (
              <span
                className={
                  index <= geometry.stars
                    ? 'level-launch__star level-launch__star--on'
                    : 'level-launch__star'
                }
                key={index}
              >
                <StarIcon filled={index <= geometry.stars} />
              </span>
            ))}
          </span>
        </div>
      </div>

      <div className={keyClasses.join(' ')}>
        <span className="level-launch__key-label">{geometry.label}</span>
      </div>
    </div>
  );
}

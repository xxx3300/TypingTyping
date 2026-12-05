import { useEffect, useRef, useState, type CSSProperties, type ReactElement } from 'react';

import { navigate } from '../router';
import { useKeyTransitionStore } from '../state/key-transition-store';

/**
 * 关卡页 → 打字页的按键转场:
 * 中央出现一个带 T 的圆角按键,按下后放大铺满屏幕;
 * 铺满时切到打字页,遮罩淡出,打字内容从中心渐显。
 *
 * 总时长约 1.2 秒:900ms 按键动画 + 300ms 遮罩淡出。
 * prefers-reduced-motion 下不做按键动画,直接切页(页面退化为渐显)。
 */

const KEY_SIZE = 112;
const EXPAND_MS = 900;
const FADE_MS = 300;

export default function KeyTransitionHost(): ReactElement | null {
  const request = useKeyTransitionStore((state) => state.request);
  const target = useKeyTransitionStore((state) => state.target);

  const [active, setActive] = useState(false);
  const [fading, setFading] = useState(false);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    if (!target || request === 0) return undefined;

    const clearTimers = (): void => {
      for (const timer of timers.current) window.clearTimeout(timer);
      timers.current = [];
    };
    clearTimers();

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      setActive(false);
      setFading(false);
      navigate(target);
      return undefined;
    }

    setActive(true);
    setFading(false);

    const expandTimer = window.setTimeout(() => {
      navigate(target);
      setFading(true);
    }, EXPAND_MS);

    const finishTimer = window.setTimeout(() => {
      setActive(false);
      setFading(false);
    }, EXPAND_MS + FADE_MS);

    timers.current = [expandTimer, finishTimer];

    return () => {
      clearTimers();
    };
  }, [request, target]);

  // 转场期间锁住页面滚动,结束后恢复。
  // 应用滚动容器是 #root(body 只铺满视口),所以两处都要锁。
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

  if (!active) return null;

  const scale = Math.ceil(Math.hypot(window.innerWidth, window.innerHeight) / KEY_SIZE) + 2;

  return (
    <div
      className={fading ? 'key-transition key-transition--fade' : 'key-transition'}
      style={{ '--key-scale': scale } as CSSProperties}
      role="presentation"
      aria-hidden="true"
      key={request}
    >
      <div className="key-transition__key">
        <span className="key-transition__letter">T</span>
      </div>
    </div>
  );
}

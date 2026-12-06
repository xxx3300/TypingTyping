import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * 短时间连续点击人物的检测。
 *
 * 窗口内达到次数阈值就亮起生气符号；符号独立计时，不影响气泡。
 */
export function useAngerClicks(
  threshold = 3,
  windowMs = 700,
  visibleMs = 1_400,
): {
  readonly angry: boolean;
  readonly registerClick: () => boolean;
} {
  const [angry, setAngry] = useState(false);
  const clicks = useRef<number[]>([]);
  const timer = useRef<number | null>(null);

  const registerClick = useCallback((): boolean => {
    const now = performance.now();
    const recent = clicks.current.filter((time) => now - time <= windowMs);
    recent.push(now);
    clicks.current = recent;
    if (recent.length < threshold) return false;

    clicks.current = [];
    setAngry(true);
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setAngry(false);
      timer.current = null;
    }, visibleMs);
    return true;
  }, [threshold, windowMs, visibleMs]);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  return { angry, registerClick };
}

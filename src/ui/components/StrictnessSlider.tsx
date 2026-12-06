import { useEffect, useState, type CSSProperties, type ReactElement } from 'react';

import { usePracticeStore } from '../state/practice-store';

/**
 * 评级严格度滑块(§8.3)。
 *
 * 只缩放速度满分线，准确率分与封顶不变；最右端 = 文件里的标准。
 * 滑块宽度固定；左右端点数字在轨道下方，拖动时拇指上方显示百分比。
 */

/** 严格度 0-100 对应的四句状态文案 */
function strictnessLabel(value: number): string {
  if (value < 20) return '你就惯着你自己吧';
  if (value < 50) return '松松紧紧';
  if (value < 80) return '紧紧松松';
  return '上压力！';
}

export default function StrictnessSlider(): ReactElement {
  const strictness = usePracticeStore((state) => state.config.strictness);
  const setStrictness = usePracticeStore((state) => state.setStrictness);
  const [dragging, setDragging] = useState(false);

  const value = Math.round(strictness * 100);
  const label = strictnessLabel(value);

  // 拖动时指针可能移出输入框,监听 window 收尾
  useEffect(() => {
    if (!dragging) return undefined;
    const stop = (): void => {
      setDragging(false);
    };
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
    return () => {
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
    };
  }, [dragging]);

  return (
    <div className="strictness">
      <div className="strictness__slider">
        <div className={dragging ? 'strictness__track is-dragging' : 'strictness__track'}>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={value}
            aria-label="评级严格度"
            className="strictness__range"
            style={{ '--strictness-value': `${value}%` } as CSSProperties}
            onPointerDown={() => {
              setDragging(true);
            }}
            onPointerUp={() => {
              setDragging(false);
            }}
            onChange={(event) => {
              setStrictness(Number(event.target.value) / 100);
            }}
          />
          <span
            className="strictness__bubble"
            style={{ left: `clamp(28px, ${value}%, calc(100% - 28px))` }}
            aria-hidden="true"
          >
            {value}%
          </span>
        </div>
        <div className="strictness__ends" aria-hidden="true">
          <span>0</span>
          <span>100</span>
        </div>
      </div>

      <span className="strictness__word" aria-live="polite">
        {label}
      </span>
    </div>
  );
}

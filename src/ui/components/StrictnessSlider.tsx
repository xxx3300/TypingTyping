import type { ReactElement } from 'react';

import { usePracticeStore } from '../state/practice-store';

/**
 * 评级严格度滑块(§8.3)。
 *
 * 只缩放速度满分线，准确率分与封顶不变；最右端 = 文件里的标准。
 * 默认停在最右端。
 */
export default function StrictnessSlider(): ReactElement {
  const strictness = usePracticeStore((state) => state.config.strictness);
  const setStrictness = usePracticeStore((state) => state.setStrictness);

  return (
    <div className="range-field">
      <span>左松</span>
      <input
        type="range"
        min={0}
        max={100}
        step={1}
        value={Math.round(strictness * 100)}
        aria-label="评级严格度"
        onChange={(event) => {
          setStrictness(Number(event.target.value) / 100);
        }}
      />
      <span>右严</span>
      <span className="range-field__value">{Math.round(strictness * 100)}%</span>
    </div>
  );
}

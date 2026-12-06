import type { ReactElement } from 'react';

import type { Finger } from '../../core/newbie';

/**
 * 左右手示意图：只画手形和五指，不画指甲 / 皮肤细节。
 * 当前关对应的手指亮起，并带一次下压脉冲；reduced-motion 下只保留颜色。
 */

export const FINGER_LABELS: Readonly<Record<Finger, string>> = {
  pinky: '小指',
  ring: '无名指',
  middle: '中指',
  index: '食指',
};

export interface FingerGuideProps {
  readonly leftFinger: Finger | null;
  readonly rightFinger: Finger | null;
}

interface HandProps {
  readonly side: 'left' | 'right';
  readonly active: Finger | null;
}

function Hand({ side, active }: HandProps): ReactElement {
  const label = active === null ? (side === 'left' ? '左手' : '右手') : `${side === 'left' ? '左' : '右'}手 · ${FINGER_LABELS[active]}`;

  return (
    <div className={`finger-hand finger-hand--${side}`}>
      <svg className="finger-hand__svg" viewBox="0 0 146 180" aria-hidden="true" focusable="false">
        <g className="finger-hand__body">
          <rect className="finger-hand__wrist" x="48" y="128" width="50" height="42" rx="18" />
          <rect className="finger-hand__palm" x="28" y="72" width="90" height="72" rx="30" />

          <rect
            className={`finger-hand__finger finger-hand__finger--pinky${
              active === 'pinky' ? ' is-active' : ''
            }`}
            x="32"
            y="48"
            width="16"
            height="46"
            rx="8"
          />
          <rect
            className={`finger-hand__finger finger-hand__finger--ring${
              active === 'ring' ? ' is-active' : ''
            }`}
            x="52"
            y="30"
            width="17"
            height="64"
            rx="8.5"
          />
          <rect
            className={`finger-hand__finger finger-hand__finger--middle${
              active === 'middle' ? ' is-active' : ''
            }`}
            x="73"
            y="20"
            width="17"
            height="76"
            rx="8.5"
          />
          <rect
            className={`finger-hand__finger finger-hand__finger--index${
              active === 'index' ? ' is-active' : ''
            }`}
            x="94"
            y="34"
            width="17"
            height="62"
            rx="8.5"
          />
          <rect
            className={`finger-hand__thumb${active === 'index' ? ' is-near' : ''}`}
            x="112"
            y="86"
            width="16"
            height="40"
            rx="8"
            transform="rotate(38 120 86)"
          />
        </g>
      </svg>

      <span className={active === null ? 'finger-hand__label' : 'finger-hand__label is-active'}>
        {label}
      </span>
    </div>
  );
}

export default function FingerGuide({
  leftFinger,
  rightFinger,
}: FingerGuideProps): ReactElement {
  return (
    <div className="finger-guide" role="img" aria-label="左右手指法示意图">
      <Hand side="left" active={leftFinger} />
      <Hand side="right" active={rightFinger} />
    </div>
  );
}

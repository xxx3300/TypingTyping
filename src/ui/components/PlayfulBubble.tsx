import type { ReactElement } from 'react';

/**
 * 首页 / 结算页共用的手绘气泡。
 * 外框、尾巴、文字动画都走 practice.css 里的 home__bubble-* 样式,
 * 父容器只负责定位和宽度。
 */
export interface PlayfulBubbleProps {
  readonly text: string;
  /** 页面 / 练习页的宠物气泡不需要尾巴,默认显示 */
  readonly tail?: boolean;
  /** 首页气泡默认在嘴上方向下收尾；贴脸侧放时改用向上收尾 */
  readonly tailDirection?: 'down' | 'up';
}

export default function PlayfulBubble({
  text,
  tail = true,
  tailDirection = 'down',
}: PlayfulBubbleProps): ReactElement {
  return (
    <>
      <div className="home__bubble">
        <svg
          className="home__bubble-shape"
          viewBox="0 0 270 120"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M 24 26 C 50 8, 102 6, 147 9 C 197 12, 251 18, 259 46 C 267 72, 251 98, 225 108 C 191 120, 133 116, 91 110 C 51 105, 20 92, 13 68 C 6 44, 11 34, 24 26 Z" />
        </svg>
        <p className="home__bubble-text">{text}</p>
      </div>
      {tail ? (
        <svg
          className={
            tailDirection === 'up'
              ? 'home__bubble-tail home__bubble-tail--up'
              : 'home__bubble-tail'
          }
          viewBox="0 0 90 80"
          aria-hidden="true"
        >
          <g transform={tailDirection === 'up' ? 'translate(0 80) scale(1 -1)' : undefined}>
            <path className="home__bubble-tail-halo" d="M 8 8 C 24 30, 40 38, 57 46" />
            <circle
              className="home__bubble-tail-halo-ring home__bubble-tail-halo-ring--mid"
              cx="50"
              cy="48"
              r="9"
            />
            <circle
              className="home__bubble-tail-halo-ring home__bubble-tail-halo-ring--small"
              cx="71"
              cy="64"
              r="5.5"
            />
            <path className="home__bubble-tail-line" d="M 8 8 C 24 30, 40 38, 57 46" />
            <circle
              className="home__bubble-tail-ring home__bubble-tail-ring--mid"
              cx="50"
              cy="48"
              r="9"
            />
            <circle
              className="home__bubble-tail-ring home__bubble-tail-ring--small"
              cx="71"
              cy="64"
              r="5.5"
            />
          </g>
        </svg>
      ) : null}
    </>
  );
}

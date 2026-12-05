import { useId, type ReactElement } from 'react';

/**
 * 新手村完成章：仿真实印章。
 *
 * 边缘用 SVG 噪声位移做轻微毛糙，不是锯齿折线；
 * 章体故意做得比卡片大，由卡片 overflow 裁掉右侧和下方，只露出左上部分。
 */
export default function NewbieStamp(): ReactElement {
  const filterId = `stamp-rough-${useId().replace(/:/g, '')}`;

  return (
    <svg
      className="newbie-stamp"
      viewBox="0 0 100 100"
      role="img"
      aria-label="新手村已通过"
    >
      <defs>
        <filter id={filterId} x="-12%" y="-12%" width="124%" height="124%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.06"
            numOctaves="2"
            seed="11"
            result="noise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="3.2"
            xChannelSelector="R"
            yChannelSelector="G"
          />
          <feGaussianBlur stdDeviation="0.08" />
        </filter>
      </defs>

      <g
        filter={`url(#${filterId})`}
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="50" cy="50" r="41" strokeWidth="3.1" />
        <circle cx="50" cy="50" r="33" strokeWidth="1.1" opacity="0.55" />
        <path d="M30 40 L44 54 L72 26" strokeWidth="5.4" />
      </g>
    </svg>
  );
}

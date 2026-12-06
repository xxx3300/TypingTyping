import type { CSSProperties, ReactElement } from 'react';

/**
 * 连续点击人物时冒出的小生气符号。
 *
 * 只是装饰：放在人物左上角，不参与布局、不抢点击、不影响文字气泡。
 */
export interface AngerMarkProps {
  readonly visible: boolean;
  readonly className?: string;
  readonly style?: CSSProperties;
}

export default function AngerMark({
  visible,
  className = '',
  style,
}: AngerMarkProps): ReactElement {
  return (
    <span
      className={`anger-mark${visible ? ' is-visible' : ''}${className === '' ? '' : ` ${className}`}`}
      style={style}
      aria-hidden="true"
    >
      <svg viewBox="0 0 32 32" focusable="false">
        <g transform="rotate(45 16 16)">
          <g className="anger-mark__vein">
            <path d="M16 4 C23 4 27 9 24 14 C21 18 16 18 15 14 C14 10 17 8 19 10" />
            <path
              transform="rotate(90 16 16)"
              d="M16 4 C23 4 27 9 24 14 C21 18 16 18 15 14 C14 10 17 8 19 10"
            />
            <path
              transform="rotate(180 16 16)"
              d="M16 4 C23 4 27 9 24 14 C21 18 16 18 15 14 C14 10 17 8 19 10"
            />
            <path
              transform="rotate(270 16 16)"
              d="M16 4 C23 4 27 9 24 14 C21 18 16 18 15 14 C14 10 17 8 19 10"
            />
          </g>
          <g className="anger-mark__sparks">
            <path d="M3.5 8.5 L6.5 6.5" />
            <path d="M28.5 23.5 L25.5 25.5" />
            <path d="M8.5 28.5 L6.5 25.5" />
          </g>
        </g>
      </svg>
    </span>
  );
}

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
        <g fill="currentColor">
          <path d="M16 3 C20 7 21 11 19 14 C16 17 13 14 13 11 C13 8 14 5 16 3Z" />
          <path
            transform="rotate(90 16 16)"
            d="M16 3 C20 7 21 11 19 14 C16 17 13 14 13 11 C13 8 14 5 16 3Z"
          />
          <path
            transform="rotate(180 16 16)"
            d="M16 3 C20 7 21 11 19 14 C16 17 13 14 13 11 C13 8 14 5 16 3Z"
          />
          <path
            transform="rotate(270 16 16)"
            d="M16 3 C20 7 21 11 19 14 C16 17 13 14 13 11 C13 8 14 5 16 3Z"
          />
        </g>
      </svg>
    </span>
  );
}

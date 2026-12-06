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
      💢
    </span>
  );
}

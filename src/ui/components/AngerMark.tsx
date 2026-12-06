import type { CSSProperties, ReactElement } from 'react';

import angerSymbol from '../../assets/anger-symbol.webp';

/**
 * 连续点击人物时冒出的小生气符号。
 *
 * 使用用户提供的自绘素材，只做装饰：放在人物左上角，
 * 不参与布局、不抢点击、不影响文字气泡。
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
      <img src={angerSymbol} alt="" draggable={false} />
    </span>
  );
}

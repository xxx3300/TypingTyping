import type { ReactElement } from 'react';

import { BackIcon } from './PracticeIcons';

/**
 * 全站统一的返回按钮:圆角矩形 + 左箭头。
 *
 * 次级页、关卡页、打字页、结算卡片都用它,不再出现文字返回链或右边关闭键。
 */
export interface BackButtonProps {
  /** 读屏与悬停提示,例如「返回首页」「返回闯关页」 */
  readonly label: string;
  readonly onClick: () => void;
  /** 需要额外定位时传入,例如结算卡片的 result__close */
  readonly className?: string;
}

export default function BackButton({
  label,
  onClick,
  className,
}: BackButtonProps): ReactElement {
  return (
    <button
      type="button"
      className={className ? `back-button ${className}` : 'back-button'}
      aria-label={label}
      title={label}
      onClick={onClick}
    >
      <BackIcon />
    </button>
  );
}

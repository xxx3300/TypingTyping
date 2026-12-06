import type { ReactElement } from 'react';

/**
 * 图标全部自绘:线性、2px 描边、统一视觉重量。
 * 不引图标字体、不用 emoji(§9.5)。
 */

/** 重新开始:环形箭头 */
export function RestartIcon(): ReactElement {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M20 12a8 8 0 1 1-2.4-5.66" />
      <path d="M20 4.5V10h-5.5" />
    </svg>
  );
}

/** 设置:齿轮(外圈 + 8 个齿 + 内孔) */
export function SettingsIcon(): ReactElement {
  const teeth = [0, 45, 90, 135, 180, 225, 270, 315].map((angle) => {
    const rad = (angle * Math.PI) / 180;
    const inner = 7;
    const outer = 10;
    return (
      <line
        key={angle}
        x1={12 + Math.cos(rad) * inner}
        y1={12 + Math.sin(rad) * inner}
        x2={12 + Math.cos(rad) * outer}
        y2={12 + Math.sin(rad) * outer}
      />
    );
  });

  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="12" cy="12" r="7" />
      <circle cx="12" cy="12" r="3.2" />
      {teeth}
    </svg>
  );
}

/** 返回:左箭头 */
export function BackIcon(): ReactElement {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M15 5l-7 7 7 7" />
    </svg>
  );
}

/** 严格模式:盾牌 + 对勾 */
export function StrictIcon(): ReactElement {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 3l7 3v5c0 4.6-3 7.7-7 9-4-1.3-7-4.4-7-9V6z" />
      <path d="M9 11.8l2 2 4-4" />
    </svg>
  );
}

/** 拼音模式:键帽 + 带声调的「ā」 */
export function PinyinIcon(): ReactElement {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="3" y="4.5" width="18" height="15" rx="3.5" />
      <path d="M8.6 9h5.2" />
      <circle cx="11.7" cy="14.1" r="2.1" />
      <path d="M13.8 12.1v4.2" />
    </svg>
  );
}

/** 半身角色显隐:头肩剪影 + 一点闪光 */
export function CompanionIcon(): ReactElement {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="10.5" cy="7.5" r="3.5" />
      <path d="M4 21c0-3.8 2.8-6.5 6.5-6.5S17 17.2 17 21" />
      <path d="M19 3.5l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7z" />
    </svg>
  );
}

/** 关闭:两根线 */
export function CloseIcon(): ReactElement {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M6 6l12 12" />
      <path d="M18 6L6 18" />
    </svg>
  );
}

/** 删除:垃圾桶(盖子 + 桶身 + 两条竖线) */
export function TrashIcon(): ReactElement {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M4 7h16" />
      <path d="M9 7V5h6v2" />
      <path d="M6.5 7l.8 12.5h9.4L17.5 7" />
      <path d="M10 10.5v6" />
      <path d="M14 10.5v6" />
    </svg>
  );
}

/** 锁定:挂锁(锁体 + 锁梁) */
export function LockIcon(): ReactElement {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="5" y="10" width="14" height="10" rx="2.5" fill="currentColor" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

/** 五角星。filled=false 时只描边 */
export function StarIcon({ filled }: { readonly filled: boolean }): ReactElement {  return (
    <svg
      className="star-icon"
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 3.2l2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 17.1 6.6 20l1-6.1L3.2 9.6l6.1-.9z" />
    </svg>
  );
}

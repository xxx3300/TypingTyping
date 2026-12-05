import type { ReactElement } from 'react';

/**
 * 新手村完成章：手绘感的绿色对勾 + 抖动的圆环。
 *
 * 圆环用折线拼出，边缘故意不光滑；整体由 CSS 倾斜一点，像盖上去的。
 */
export default function NewbieStamp(): ReactElement {
  return (
    <svg
      className="newbie-stamp"
      viewBox="0 0 100 100"
      role="img"
      aria-label="新手村已通过"
    >
      <path
        d="M50 5 L58 7 L64 4 L71 9 L78 10 L81 17 L88 21 L86 29 L92 36 L87 43 L91 51 L85 58 L86 66 L79 70 L77 78 L69 80 L63 87 L55 85 L49 92 L42 86 L34 89 L28 82 L20 80 L17 73 L10 68 L13 60 L6 53 L10 46 L6 38 L12 32 L10 24 L17 19 L23 13 L31 14 L37 8 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="M31 51 L44 65 L70 36"
        fill="none"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

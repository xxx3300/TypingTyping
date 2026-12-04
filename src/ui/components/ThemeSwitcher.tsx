import type { ReactElement } from 'react';

import type { ThemeMode } from '../../storage/prefs';
import { useThemeStore } from '../state/theme-store';

/** 主题三档选项 */
const OPTIONS: readonly { readonly value: ThemeMode; readonly label: string }[] = [
  { value: 'light', label: '浅色' },
  { value: 'dark', label: '深色' },
  { value: 'system', label: '跟随系统' },
];

/** 主题切换。改用 CSS 变量 + <html data-theme>,不重新挂载组件树 */
export default function ThemeSwitcher(): ReactElement {
  const mode = useThemeStore((state) => state.mode);
  const setMode = useThemeStore((state) => state.setMode);

  return (
    <div className="segmented" role="radiogroup" aria-label="主题">
      {OPTIONS.map((option) => {
        const active = option.value === mode;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            className={active ? 'segmented__item segmented__item--active' : 'segmented__item'}
            onClick={() => {
              setMode(option.value);
            }}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

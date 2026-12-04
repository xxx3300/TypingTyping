import { create } from 'zustand';

import { readTheme, writeTheme, type ThemeMode } from '../../storage/prefs';

/**
 * 主题状态。
 *
 * 三档偏好(浅色 / 深色 / 跟随系统)在 UI 上是一份,
 * 落到 DOM 上只有两个实际取值,通过 <html data-theme> 切换 CSS 变量。
 */

/** 实际生效的主题 */
type ResolvedTheme = 'light' | 'dark';

/** 系统当前配色 */
function prefersDark(): boolean {
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function resolveTheme(mode: ThemeMode): ResolvedTheme {
  if (mode !== 'system') return mode;
  return prefersDark() ? 'dark' : 'light';
}

/** 把主题写到根元素,CSS 变量随之切换 */
function applyTheme(mode: ThemeMode): void {
  document.documentElement.dataset['theme'] = resolveTheme(mode);
}

interface ThemeStore {
  readonly mode: ThemeMode;
  readonly setMode: (mode: ThemeMode) => void;
}

export const useThemeStore = create<ThemeStore>((set) => ({
  mode: readTheme(),
  setMode: (mode) => {
    writeTheme(mode);
    applyTheme(mode);
    set({ mode });
  },
}));

/**
 * 启动时应用一次主题,并在「跟随系统」时监听系统配色变化。
 * 在渲染前调用,避免首屏闪一下浅色。
 */
export function initTheme(): void {
  const { mode } = useThemeStore.getState();
  applyTheme(mode);

  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    // 只有跟随系统时才需要响应
    if (useThemeStore.getState().mode === 'system') {
      applyTheme('system');
    }
  });
}

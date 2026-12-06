import { create } from 'zustand';

import { readTheme, writeTheme, type ThemeMode } from '../../storage/prefs';

/**
 * 主题状态。
 *
 * 三档偏好(浅色 / 深色 / 跟随系统)在 UI 上是一份,
 * 落到 DOM 上只有两个实际取值,通过 <html data-theme> 切换 CSS 变量。
 * resolved 是当前实际生效的浅 / 深色,皮肤与配色依赖它。
 */

/** 实际生效的主题 */
export type ResolvedTheme = 'light' | 'dark';

/** 系统当前配色 */
function prefersDark(): boolean {
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function resolveTheme(mode: ThemeMode): ResolvedTheme {
  if (mode !== 'system') return mode;
  return prefersDark() ? 'dark' : 'light';
}

/** 把主题写到根元素,CSS 变量随之切换 */
function applyTheme(mode: ThemeMode): ResolvedTheme {
  const resolved = resolveTheme(mode);
  document.documentElement.dataset['theme'] = resolved;
  return resolved;
}

interface ThemeStore {
  readonly mode: ThemeMode;
  readonly resolved: ResolvedTheme;
  readonly setMode: (mode: ThemeMode) => void;
  /** 系统配色变化时同步 resolved(只有跟随系统才需要外部调用) */
  readonly syncSystem: () => void;
}

export const useThemeStore = create<ThemeStore>((set, get) => ({
  mode: readTheme(),
  resolved: resolveTheme(readTheme()),
  setMode: (mode) => {
    writeTheme(mode);
    set({ mode, resolved: applyTheme(mode) });
  },
  syncSystem: () => {
    if (get().mode !== 'system') return;
    set({ resolved: applyTheme('system') });
  },
}));

/**
 * 启动时应用一次主题,并在「跟随系统」时监听系统配色变化。
 * 在渲染前调用,避免首屏闪一下浅色。
 */
export function initTheme(): void {
  applyTheme(useThemeStore.getState().mode);

  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    useThemeStore.getState().syncSystem();
  });
}

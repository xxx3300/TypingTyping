import { create } from 'zustand';

import type { RoutePath } from '../router';

/**
 * 关卡页 → 打字页的按键转场。
 *
 * 只记录一次「请求」和目标路由;真正的动画与导航由 KeyTransitionHost 执行,
 * 这样转场层可以挂在 App 上,不会随关卡页卸载。
 */
interface KeyTransitionStore {
  readonly request: number;
  readonly target: RoutePath | null;
  readonly start: (target: RoutePath) => void;
}

export const useKeyTransitionStore = create<KeyTransitionStore>((set) => ({
  request: 0,
  target: null,
  start: (target) => {
    set((state) => ({ request: state.request + 1, target }));
  },
}));

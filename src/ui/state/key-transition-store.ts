import { create } from 'zustand';

import type { RoutePath } from '../router';

/**
 * 关卡页 → 打字页的卡片转场。
 *
 * 记录被点击卡片的视口矩形与关卡编号；真正的动画与导航由
 * KeyTransitionHost 执行，这样转场层可以挂在 App 上，不会随关卡页卸载。
 */

/** 被点击卡片的初始位置与编号 */
export interface KeyTransitionSource {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  /** 卡片上的编号，例如 01 */
  readonly label: string;
  /** 卡片标题，例如 春（一） */
  readonly title: string;
  /** 卡片上的星级，0–5 */
  readonly stars: number;
}

interface KeyTransitionStore {
  readonly request: number;
  readonly target: RoutePath | null;
  readonly source: KeyTransitionSource | null;
  readonly start: (target: RoutePath, source?: KeyTransitionSource) => void;
}

export const useKeyTransitionStore = create<KeyTransitionStore>((set) => ({
  request: 0,
  target: null,
  source: null,
  start: (target, source) => {
    set((state) => ({ request: state.request + 1, target, source: source ?? null }));
  },
}));

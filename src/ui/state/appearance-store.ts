import { create } from 'zustand';

import {
  clampIntensity,
  DEFAULT_APPEARANCE,
  resolvePalette,
  type ThemeName,
} from '../../core/colors';
import type {
  AppearanceConfig,
  ColorPresetId,
  SkinId,
  TypingPalette,
} from '../../core/types';
import { readAppearance, writeAppearance } from '../../storage/prefs';
import { useThemeStore } from './theme-store';

/**
 * 皮肤与配色状态。
 *
 * 设置立即写进 <html> 的 data-skin 与 CSS 变量,不重新挂载页面;
 * 偏好存 localStorage,随备份导出 / 导入。
 */

/** 皮肤不透明度硬上限(§9.2):任何强度都不能超过它 */
export const MAX_SKIN_OPACITY = 0.18;

/** 把当前外观写到根元素,Canvas 皮肤与 CSS 都从这里取值 */
export function applyAppearance(config: AppearanceConfig, theme: ThemeName): void {
  const palette = resolvePalette(config, theme);
  const root = document.documentElement;

  root.dataset['skin'] = config.skin;
  root.style.setProperty('--color-correct', palette.correct);
  root.style.setProperty('--color-wrong', palette.wrong);
  root.style.setProperty('--color-cursor', palette.cursor);
  root.style.setProperty('--skin-opacity', String(MAX_SKIN_OPACITY * config.intensity));
  root.style.setProperty('--skin-color', config.effectColor);
}

/** 启动时在渲染前应用一次,避免首屏闪默认配色 */
export function initAppearance(): void {
  const theme = (document.documentElement.dataset['theme'] === 'dark'
    ? 'dark'
    : 'light') satisfies ThemeName;
  applyAppearance(readAppearance(), theme);
}

type PaletteKey = keyof TypingPalette;

interface AppearanceStore {
  readonly config: AppearanceConfig;
  readonly setSkin: (skin: SkinId) => void;
  readonly setIntensity: (intensity: number) => void;
  readonly setEffectColor: (color: string) => void;
  readonly setColorPreset: (preset: ColorPresetId) => void;
  readonly setCustomColor: (key: PaletteKey, color: string) => void;
}

export const useAppearanceStore = create<AppearanceStore>((set, get) => {
  /** 统一走这里:写偏好 + 应用到 DOM */
  const update = (patch: Partial<AppearanceConfig>): void => {
    const config: AppearanceConfig = { ...get().config, ...patch };
    writeAppearance(config);
    const theme = (document.documentElement.dataset['theme'] === 'dark'
      ? 'dark'
      : 'light') satisfies ThemeName;
    applyAppearance(config, theme);
    set({ config });
  };

  return {
    config: readAppearance(),

    setSkin: (skin) => {
      if (get().config.skin === skin) return;

      // 光晕本身就是深色皮肤:浅色主题下选中它时一并切到深色,
      // 避免用户点了「光晕」却什么都看不到。
      if (skin === 'glow' && useThemeStore.getState().resolved === 'light') {
        useThemeStore.getState().setMode('dark');
      }

      update({ skin });
    },

    setIntensity: (intensity) => {
      const next = clampIntensity(intensity);
      if (get().config.intensity === next) return;
      update({ intensity: next });
    },

    setEffectColor: (effectColor) => {
      if (get().config.effectColor === effectColor) return;
      update({ effectColor });
    },

    setColorPreset: (preset) => {
      const state = get();
      if (state.config.colorPreset === preset) return;

      // 切到自定义时,以当前主题实际显示的颜色作为起点,避免一进来就低对比
      if (preset === 'custom') {
        const theme = (document.documentElement.dataset['theme'] === 'dark'
          ? 'dark'
          : 'light') satisfies ThemeName;
        update({
          colorPreset: preset,
          customColors: resolvePalette(state.config, theme),
        });
        return;
      }

      update({ colorPreset: preset });
    },

    setCustomColor: (key, color) => {
      const state = get();
      update({
        customColors: {
          ...state.config.customColors,
          [key]: color,
        },
      });
    },
  };
});

/** 默认外观,导出给备份解析兜底 */
export { DEFAULT_APPEARANCE };

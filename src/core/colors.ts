/**
 * 打字字符配色与对比度校验(§9.3)。
 *
 * 纯逻辑:只做颜色计算,不碰 DOM、不读设置。
 * 预设只剩「默认」;自定义颜色允许保存,但设置页要用 paletteContrast 给出提示。
 */

import type { AppearanceConfig, ColorPresetId, TypingPalette } from './types';

/** 实际生效的主题 */
export type ThemeName = 'light' | 'dark';

/** 打字区所在的实底颜色;与 tokens.css 的 --color-surface 对应 */
export const SURFACE_COLORS: Readonly<Record<ThemeName, string>> = {
  light: '#ffffff',
  dark: '#1b1929',
};

/** 正文对比度下限(§9.2 / §9.3) */
export const MIN_CONTRAST = 4.5;

/** 预设配色 id;custom 不在这里 */
export type PresetColorId = Exclude<ColorPresetId, 'custom'>;

/** 默认配色;与 tokens.css 的字符颜色一致 */
export const PRESET_PALETTES: Readonly<
  Record<PresetColorId, Readonly<Record<ThemeName, TypingPalette>>>
> = {
  default: {
    light: { correct: '#157f3d', wrong: '#c02b2b', cursor: '#6c4cff' },
    dark: { correct: '#5fd08a', wrong: '#ff8a86', cursor: '#8b78ff' },
  },
};

/** 默认外观:无皮肤、默认字符配色 */
export const DEFAULT_APPEARANCE: AppearanceConfig = {
  skin: 'trail',
  colorPreset: 'default',
  customColors: PRESET_PALETTES.default.light,
};

/** 是否为 #rrggbb 形式的颜色 (input[type=color] 的值) */
export function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
}

/** #rrggbb -> 0-255 的 rgb;调用方保证已通过 isHexColor */
export function hexToRgb(hex: string): { readonly r: number; readonly g: number; readonly b: number } {
  const value = hex.replace('#', '');
  return {
    r: Number.parseInt(value.slice(0, 2), 16),
    g: Number.parseInt(value.slice(2, 4), 16),
    b: Number.parseInt(value.slice(4, 6), 16),
  };
}

function channelLuminance(channel: number): number {
  const c = channel / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** WCAG 相对亮度 */
export function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return (
    0.2126 * channelLuminance(r) +
    0.7152 * channelLuminance(g) +
    0.0722 * channelLuminance(b)
  );
}

/** WCAG 对比度:1-21 */
export function contrastRatio(foreground: string, background: string): number {
  const a = relativeLuminance(foreground);
  const b = relativeLuminance(background);
  const light = Math.max(a, b);
  const dark = Math.min(a, b);
  return (light + 0.05) / (dark + 0.05);
}

/**
 * 解析当前生效的三个颜色。
 *
 * 自定义颜色逐个校验,非 #rrggbb 的项退回当前主题的默认色;
 * 不因为一个颜色写坏就让整页失去配色。
 */
export function resolvePalette(config: AppearanceConfig, theme: ThemeName): TypingPalette {
  if (config.colorPreset !== 'custom') {
    return PRESET_PALETTES.default[theme];
  }

  const fallback = PRESET_PALETTES.default[theme];
  return {
    correct: isHexColor(config.customColors.correct)
      ? config.customColors.correct
      : fallback.correct,
    wrong: isHexColor(config.customColors.wrong) ? config.customColors.wrong : fallback.wrong,
    cursor: isHexColor(config.customColors.cursor)
      ? config.customColors.cursor
      : fallback.cursor,
  };
}

/** 三个颜色分别对打字区实底的对比度 */
export function paletteContrast(
  palette: TypingPalette,
  theme: ThemeName,
): { readonly correct: number; readonly wrong: number; readonly cursor: number } {
  const surface = SURFACE_COLORS[theme];
  return {
    correct: contrastRatio(palette.correct, surface),
    wrong: contrastRatio(palette.wrong, surface),
    cursor: contrastRatio(palette.cursor, surface),
  };
}

/** 三个颜色是否都达到 4.5:1 */
export function paletteMeetsContrast(palette: TypingPalette, theme: ThemeName): boolean {
  const ratios = paletteContrast(palette, theme);
  return (
    ratios.correct >= MIN_CONTRAST &&
    ratios.wrong >= MIN_CONTRAST &&
    ratios.cursor >= MIN_CONTRAST
  );
}

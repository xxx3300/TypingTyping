import { describe, expect, it } from 'vitest';

import {
  contrastRatio,
  DEFAULT_APPEARANCE,
  isHexColor,
  MIN_CONTRAST,
  paletteContrast,
  paletteMeetsContrast,
  PRESET_PALETTES,
  resolvePalette,
  type ThemeName,
} from './colors';
import type { AppearanceConfig } from './types';

const THEMES: readonly ThemeName[] = ['light', 'dark'];

describe('默认字符配色对比度(§9.3)', () => {
  for (const theme of THEMES) {
    it(`${theme} 三色都 ≥ ${MIN_CONTRAST}:1`, () => {
      const palette = PRESET_PALETTES.default[theme];
      expect(paletteMeetsContrast(palette, theme)).toBe(true);
      const ratios = paletteContrast(palette, theme);
      expect(ratios.correct).toBeGreaterThanOrEqual(MIN_CONTRAST);
      expect(ratios.wrong).toBeGreaterThanOrEqual(MIN_CONTRAST);
      expect(ratios.cursor).toBeGreaterThanOrEqual(MIN_CONTRAST);
    });
  }
});

describe('对比度计算', () => {
  it('黑白对比度是 21:1', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
  });

  it('同色对比度是 1:1', () => {
    expect(contrastRatio('#157f3d', '#157f3d')).toBeCloseTo(1, 5);
  });

  it('低对比自定义色会被判不达标', () => {
    const palette = {
      correct: '#eeeeee',
      wrong: '#dddddd',
      cursor: '#cccccc',
    };
    expect(paletteMeetsContrast(palette, 'light')).toBe(false);
  });
});

describe('自定义配色', () => {
  const base: AppearanceConfig = {
    ...DEFAULT_APPEARANCE,
    colorPreset: 'custom',
    customColors: {
      correct: '#123456',
      wrong: '#654321',
      cursor: '#abcdef',
    },
  };

  it('合法的自定义色原样生效', () => {
    expect(resolvePalette(base, 'light')).toEqual(base.customColors);
  });

  it('坏颜色逐项回退默认色,不整组失效', () => {
    const palette = resolvePalette(
      {
        ...base,
        customColors: { correct: 'red', wrong: '#654321', cursor: '#abcdef' },
      },
      'dark',
    );
    expect(palette.correct).toBe(PRESET_PALETTES.default.dark.correct);
    expect(palette.wrong).toBe('#654321');
    expect(palette.cursor).toBe('#abcdef');
  });

  it('默认预设忽略 customColors', () => {
    const palette = resolvePalette(
      {
        ...base,
        colorPreset: 'default',
        customColors: { correct: '#000000', wrong: '#000000', cursor: '#000000' },
      },
      'light',
    );
    expect(palette).toEqual(PRESET_PALETTES.default.light);
  });
});

describe('输入校验', () => {
  it('只接受 #rrggbb', () => {
    expect(isHexColor('#157f3d')).toBe(true);
    expect(isHexColor('#157F3D')).toBe(true);
    expect(isHexColor('157f3d')).toBe(false);
    expect(isHexColor('#157f3')).toBe(false);
    expect(isHexColor('#gggggg')).toBe(false);
  });
});

import type { CSSProperties, ReactElement } from 'react';

import {
  MIN_CONTRAST,
  paletteContrast,
  resolvePalette,
} from '../../core/colors';
import type { ColorPresetId, TypingPalette } from '../../core/types';
import { useAppearanceStore } from '../state/appearance-store';
import { useThemeStore } from '../state/theme-store';

/** 配色预设:默认 / 高对比 / 色盲友好 / 自定义 */
const PRESET_OPTIONS: readonly { readonly value: ColorPresetId; readonly label: string }[] = [
  { value: 'default', label: '默认' },
  { value: 'contrast', label: '高对比' },
  { value: 'colorblind', label: '色盲友好' },
  { value: 'custom', label: '自定义' },
];

type PaletteKey = keyof TypingPalette;

const CUSTOM_FIELDS: readonly { readonly key: PaletteKey; readonly label: string }[] = [
  { key: 'correct', label: '正确' },
  { key: 'wrong', label: '错误' },
  { key: 'cursor', label: '光标' },
];

/** 三套预设 + 自定义三色,并实时给出对比度校验 */
export default function PalettePicker(): ReactElement {
  const config = useAppearanceStore((state) => state.config);
  const setColorPreset = useAppearanceStore((state) => state.setColorPreset);
  const setCustomColor = useAppearanceStore((state) => state.setCustomColor);
  const theme = useThemeStore((state) => state.resolved);

  const palette = resolvePalette(config, theme);
  const ratios = paletteContrast(palette, theme);
  const isCustom = config.colorPreset === 'custom';
  const belowMinimum =
    ratios.correct < MIN_CONTRAST ||
    ratios.wrong < MIN_CONTRAST ||
    ratios.cursor < MIN_CONTRAST;

  return (
    <div className="palette-settings">
      <div className="segmented" role="radiogroup" aria-label="打字配色">
        {PRESET_OPTIONS.map((option) => {
          const active = option.value === config.colorPreset;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={active}
              className={active ? 'segmented__item segmented__item--active' : 'segmented__item'}
              onClick={() => {
                setColorPreset(option.value);
              }}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      {isCustom ? (
        <div className="palette-swatches">
          {CUSTOM_FIELDS.map((field) => (
            <label className="color-field" key={field.key}>
              {field.label}
              <input
                type="color"
                value={config.customColors[field.key]}
                aria-label={`自定义${field.label}颜色`}
                onChange={(event) => {
                  setCustomColor(field.key, event.target.value);
                }}
              />
            </label>
          ))}
        </div>
      ) : null}

      <div className="palette-swatches" aria-label="当前配色对比度">
        {CUSTOM_FIELDS.map((field) => {
          const ratio = ratios[field.key];
          const ok = ratio >= MIN_CONTRAST;
          return (
            <span
              className="palette-swatch"
              key={field.key}
              title={`${field.label}色对打字区实底的对比度`}
            >
              <span
                className="palette-swatch__dot"
                style={{ '--swatch-color': palette[field.key] } as CSSProperties}
                aria-hidden="true"
              />
              {field.label} {ratio.toFixed(1)}:1{ok ? '' : ' ✕'}
            </span>
          );
        })}
      </div>

      {belowMinimum ? (
        <p className="palette-warning" role="alert">
          对比度低于 {MIN_CONTRAST}:1，正文可能看不清，建议换回预设色
        </p>
      ) : (
        <p className="palette-ok">对比度均 ≥ {MIN_CONTRAST}:1</p>
      )}
    </div>
  );
}

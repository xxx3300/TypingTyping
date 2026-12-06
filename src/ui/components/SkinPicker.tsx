import type { ReactElement } from 'react';

import type { SkinId } from '../../core/types';
import { useAppearanceStore } from '../state/appearance-store';
import { useThemeStore } from '../state/theme-store';

/** 四档皮肤:无 / 键盘 / 光晕 / 拖尾 */
const SKIN_OPTIONS: readonly { readonly value: SkinId; readonly label: string }[] = [
  { value: 'none', label: '无' },
  { value: 'keyboard', label: '键盘' },
  { value: 'glow', label: '光晕' },
  { value: 'trail', label: '拖尾' },
];

/** 皮肤选择 + 强度 + 光晕 / 拖尾颜色 */
export default function SkinPicker(): ReactElement {
  const config = useAppearanceStore((state) => state.config);
  const setSkin = useAppearanceStore((state) => state.setSkin);
  const setIntensity = useAppearanceStore((state) => state.setIntensity);
  const setEffectColor = useAppearanceStore((state) => state.setEffectColor);
  const theme = useThemeStore((state) => state.resolved);

  const showColor = config.skin === 'glow' || config.skin === 'trail';
  const glowBlocked = config.skin === 'glow' && theme === 'light';

  return (
    <div className="skin-settings">
      <div className="segmented" role="radiogroup" aria-label="背景皮肤">
        {SKIN_OPTIONS.map((option) => {
          const active = option.value === config.skin;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={active}
              className={active ? 'segmented__item segmented__item--active' : 'segmented__item'}
              onClick={() => {
                setSkin(option.value);
              }}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      {config.skin === 'none' ? null : (
        <div className="range-field">
          <span>强度</span>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={Math.round(config.intensity * 100)}
            aria-label="皮肤强度"
            onChange={(event) => {
              setIntensity(Number(event.target.value) / 100);
            }}
          />
          <span className="range-field__value">{Math.round(config.intensity * 100)}%</span>
        </div>
      )}

      {showColor ? (
        <label className="color-field">
          颜色
          <input
            type="color"
            value={config.effectColor}
            aria-label="光晕或拖尾颜色"
            onChange={(event) => {
              setEffectColor(event.target.value);
            }}
          />
        </label>
      ) : null}

      {glowBlocked ? <p className="card__hint">光晕只在深色主题下显示</p> : null}
    </div>
  );
}

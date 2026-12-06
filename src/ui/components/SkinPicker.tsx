import type { ReactElement } from 'react';

import type { SkinId } from '../../core/types';
import { useAppearanceStore } from '../state/appearance-store';

/** 四档皮肤:无 / 键盘 / 光晕 / 拖尾 */
const SKIN_OPTIONS: readonly { readonly value: SkinId; readonly label: string }[] = [
  { value: 'none', label: '无' },
  { value: 'keyboard', label: '键盘' },
  { value: 'glow', label: '光晕' },
  { value: 'trail', label: '拖尾' },
];

/** 背景皮肤选择。强度固定，不提供调整 */
export default function SkinPicker(): ReactElement {
  const skin = useAppearanceStore((state) => state.config.skin);
  const setSkin = useAppearanceStore((state) => state.setSkin);

  return (
    <div className="segmented" role="radiogroup" aria-label="背景皮肤">
      {SKIN_OPTIONS.map((option) => {
        const active = option.value === skin;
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
  );
}

import type { ReactElement } from 'react';

import type { ZhFont } from '../../core/types';
import { useFontStore } from '../state/font-store';

/** 中文汉字字体三档:楷体 / 行书 / 宋体 */
const OPTIONS: readonly {
  readonly value: ZhFont;
  readonly label: string;
  readonly fontFamily: string;
}[] = [
  { value: 'kai', label: '楷体', fontFamily: 'var(--font-zh-kai)' },
  { value: 'xing', label: '行书', fontFamily: 'var(--font-zh-xing)' },
  { value: 'song', label: '宋体', fontFamily: 'var(--font-zh-song)' },
];

/**
 * 中文字体切换。
 *
 * 选项按钮用它自己的字体渲染,下面一行预览当前字体;
 * 只影响中文打字区的汉字,设置立即生效并持久化。
 */
export default function FontSwitcher(): ReactElement {
  const font = useFontStore((state) => state.font);
  const setFont = useFontStore((state) => state.setFont);

  return (
    <div className="font-switcher">
      <div className="segmented" role="radiogroup" aria-label="中文汉字字体">
        {OPTIONS.map((option) => {
          const active = option.value === font;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={active}
              className={active ? 'segmented__item segmented__item--active' : 'segmented__item'}
              style={{ fontFamily: option.fontFamily }}
              onClick={() => {
                setFont(option.value);
              }}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      <p className="font-preview" style={{ fontFamily: `var(--font-zh-${font})` }}>
        春风又绿江南岸
      </p>
    </div>
  );
}

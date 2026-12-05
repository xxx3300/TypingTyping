import { create } from 'zustand';

import type { ZhFont } from '../../core/types';
import { readZhFont, writeZhFont } from '../../storage/prefs';

/**
 * 中文汉字字体状态。
 *
 * 只改中文打字区汉字的 font-family,通过 <html data-zh-font="..."> 切换 CSS 变量;
 * 不重新挂载组件树,不影响拼音、英文和界面文字。
 */
function applyFont(font: ZhFont): void {
  document.documentElement.dataset['zhFont'] = font;
}

interface FontStore {
  readonly font: ZhFont;
  readonly setFont: (font: ZhFont) => void;
}

export const useFontStore = create<FontStore>((set) => ({
  font: readZhFont(),
  setFont: (font) => {
    writeZhFont(font);
    applyFont(font);
    set({ font });
  },
}));

/** 启动时应用一次,避免首屏先闪一下默认字体 */
export function initFont(): void {
  applyFont(useFontStore.getState().font);
}

import { useEffect, useState, type ReactElement } from 'react';
import { createPortal } from 'react-dom';

import PlayfulBubble from './PlayfulBubble';

/**
 * 宠物发言气泡。
 *
 * 首页气泡带尾巴并精确对齐嘴巴；练习页 / 页面宠物使用同一套手绘气泡样式，
 * 但不带尾巴，固定在屏幕边缘，避免遮住正文与卡片内容。
 * 关闭时先做淡出，满足「元素不突然消失」（§9.6）。
 */

export interface PetSpeechProps {
  readonly text: string;
  readonly open: boolean;
  readonly variant: 'practice' | 'page';
}

export default function PetSpeech({ text, open, variant }: PetSpeechProps): ReactElement | null {
  const [mounted, setMounted] = useState(open);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (open) {
      setMounted(true);
      setClosing(false);
      return undefined;
    }

    if (!mounted) return undefined;
    setClosing(true);
    const timer = window.setTimeout(() => {
      setMounted(false);
      setClosing(false);
    }, 220);
    return () => {
      window.clearTimeout(timer);
    };
  }, [open, mounted]);

  if (!mounted || text.length === 0) return null;

  const bubble = (
    <div
      className={`pet-speech pet-speech--${variant}${closing ? ' is-out' : ''}`}
      role="status"
      aria-live="polite"
    >
      <PlayfulBubble text={text} tail={false} />
    </div>
  );

  // 练习页 .practice-screen 有常驻 transform；fixed 子元素会被它当包含块，
  // 挂到 body 才能稳定贴视口，避免气泡出现时带出布局抖动。
  return variant === 'practice' ? createPortal(bubble, document.body) : bubble;
}

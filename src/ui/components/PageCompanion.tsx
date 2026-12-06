import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
} from 'react';

import { HALF_CHARACTERS, pickRandom, type HalfCharacter } from '../characters';
import { GREET_LINES, pickLine } from '../pet-lines';
import { useAngerClicks } from '../useAngerClicks';
import AngerMark from './AngerMark';
import CrossfadeImage from './CrossfadeImage';
import PetSpeech from './PetSpeech';

/**
 * 结果 / 统计 / 设置 / 关卡等页面的普通半身角色。
 *
 * 与打字页同款:低透明度、贴右下角、点击换图。
 * 星级情绪只用于打完一局后的 ResultOverlay,页面宠物只用普通三张。
 * 气泡贴在角色头部左侧,页面停留时会偶尔说一句。
 */
export interface PageCompanionProps {
  /** 新手村等页面右上角有操作按钮时关掉气泡 */
  readonly speech?: boolean;
}

export default function PageCompanion({ speech = true }: PageCompanionProps): ReactElement {
  const [character, setCharacter] = useState<HalfCharacter>(() => pickRandom(HALF_CHARACTERS));
  const [line, setLine] = useState<string>(() => pickLine(GREET_LINES));
  const [open, setOpen] = useState(false);
  const hideTimer = useRef<number | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const { angry, registerClick } = useAngerClicks();
  const [angerPoint, setAngerPoint] = useState<{ left: number; top: number } | null>(null);

  // 生气符号在触发后按当前人物的实际位置钉住，之后不再随点击换位置
  useLayoutEffect(() => {
    if (!angry) return;
    const rect = buttonRef.current?.getBoundingClientRect();
    if (rect === undefined) return;
    const zoom = Number.parseFloat(window.getComputedStyle(document.body).zoom) || 1;
    setAngerPoint({ left: (rect.left - 10) / zoom, top: (rect.top - 10) / zoom });
  }, [angry]);

  const say = useCallback((): void => {
    setLine((previous) => pickLine(GREET_LINES, previous));
    setOpen(true);
    if (hideTimer.current !== null) window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => {
      setOpen(false);
      hideTimer.current = null;
    }, 6_500);
  }, []);

  useEffect(() => {
    if (!speech) return undefined;
    // 进入页面先打个招呼；之后每 45 秒说一句
    const start = window.setTimeout(say, 1_200);
    const interval = window.setInterval(say, 45_000);
    // 页面一滚动就收起气泡,避免固定右上角的气泡压到滚上来的卡片
    const root = document.getElementById('root');
    const hideOnScroll = (): void => {
      setOpen(false);
    };
    root?.addEventListener('scroll', hideOnScroll, { passive: true });
    return () => {
      window.clearTimeout(start);
      window.clearInterval(interval);
      root?.removeEventListener('scroll', hideOnScroll);
      if (hideTimer.current !== null) window.clearTimeout(hideTimer.current);
    };
  }, [say, speech]);

  return (
    <>
      <button
        type="button"
        className="page-companion"
        ref={buttonRef}
        style={{ aspectRatio: character.aspect }}
        onClick={() => {
          const triggered = registerClick();
          // 生气期间不换角色，符号始终贴当前人物左上角；气泡照常更新
          if (!triggered && !angry) {
            setCharacter((current) => pickRandom(HALF_CHARACTERS, current));
          }
          if (speech) say();
        }}
        aria-label="换一个角色形象"
        title="主人，讨厌~"
      >
        <CrossfadeImage src={character.src} alt="" />
      </button>
      {angerPoint === null ? null : (
        <AngerMark
          visible={angry}
          className="anger-mark--pinned"
          style={{ left: `${angerPoint.left}px`, top: `${angerPoint.top}px` }}
        />
      )}
      {speech ? <PetSpeech text={line} open={open} variant="page" /> : null}
    </>
  );
}

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
} from 'react';

import type { Language } from '../../core/types';
import ConfirmDialog from '../components/ConfirmDialog';
import CrossfadeImage from '../components/CrossfadeImage';
import PlayfulBubble from '../components/PlayfulBubble';
import { SettingsIcon } from '../components/PracticeIcons';
import {
  FULL_CHARACTERS,
  pickIndex,
  pickRandom,
  type FullCharacter,
} from '../characters';
import { HOME_LINES } from '../pet-lines';
import { navigate } from '../router';
import { useOnboardingStore } from '../state/onboarding-store';
import { usePracticeStore } from '../state/practice-store';

/**
 * 首页:品牌 + 全身角色气泡 + 语言入口 + 小号结果/统计。
 *
 * 全身角色从 4 张图随机切换,和文案一起换;气泡按角色姿态选择左右侧。
 * 气泡显示 60 秒后淡出,隐藏 3.6 秒再换下一条;点击角色立即换图+换文案。
 */
const BUBBLE_SHOW_MS = 60_000;
const BUBBLE_OUT_MS = 320;
const BUBBLE_HIDDEN_MS = 3600;

type BubblePhase = 'in' | 'out' | 'off';

interface BubbleGeometry {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly mouthX: number;
  readonly mouthY: number;
  readonly stageWidth: number;
  readonly stageHeight: number;
}

export default function HomePage(): ReactElement {
  const language = usePracticeStore((state) => state.language);
  const setLanguage = usePracticeStore((state) => state.setLanguage);
  const engine = usePracticeStore((state) => state.engine);
  const onboardingChoice = useOnboardingStore((state) => state.choice);
  const showLanguageChoice = useOnboardingStore((state) => state.showLanguageChoice);
  const [pendingLanguage, setPendingLanguage] = useState<Language | null>(null);
  const [bubblePhase, setBubblePhase] = useState<BubblePhase>('in');
  const [bubbleIndex, setBubbleIndex] = useState(() => pickIndex(HOME_LINES.length));
  const [character, setCharacter] = useState<FullCharacter>(() => pickRandom(FULL_CHARACTERS));
  const stageRef = useRef<HTMLDivElement | null>(null);
  const bubbleRef = useRef<HTMLDivElement | null>(null);
  const characterRef = useRef<HTMLButtonElement | null>(null);
  const [bubbleBox, setBubbleBox] = useState<BubbleGeometry | null>(null);

  /**
   * 气泡贴着角色嘴巴放：气泡在角色脸侧、略低于嘴巴，
   * 尾巴向上收回嘴巴；左右按舞台内边距夹紧，避免被裁切。
   */
  useLayoutEffect(() => {
    if (bubblePhase === 'off') {
      setBubbleBox(null);
      return undefined;
    }

    const measure = (): void => {
      const stage = stageRef.current;
      const bubble = bubbleRef.current;
      const characterNode = characterRef.current;
      if (stage === null || bubble === null || characterNode === null) return;

      const stageWidth = stage.offsetWidth;
      const stageHeight = stage.offsetHeight;
      const bubbleWidth = bubble.offsetWidth;
      const bubbleHeight = bubble.offsetHeight;
      if (stageWidth === 0 || bubbleWidth === 0) return;

      const mouthX =
        characterNode.offsetLeft -
        characterNode.offsetWidth / 2 +
        characterNode.offsetWidth * character.mouthX;
      const mouthY =
        characterNode.offsetTop + characterNode.offsetHeight * character.mouthY;
      const characterLeft = characterNode.offsetLeft - characterNode.offsetWidth / 2;
      const characterRight = characterLeft + characterNode.offsetWidth;
      const gap = 18;

      let left =
        character.bubbleSide === 'right'
          ? characterRight + gap
          : characterLeft - bubbleWidth - gap;
      left = Math.min(Math.max(8, left), stageWidth - bubbleWidth - 8);

      // 气泡和嘴巴同高，放在角色脸侧；尾巴单独绘制，能跨过这段距离。
      let top = mouthY - bubbleHeight / 2;
      top = Math.min(Math.max(8, top), stageHeight - bubbleHeight - 8);

      setBubbleBox((current) => {
        if (
          current !== null &&
          Math.abs(current.left - left) < 0.5 &&
          Math.abs(current.top - top) < 0.5 &&
          Math.abs(current.mouthX - mouthX) < 0.5 &&
          Math.abs(current.mouthY - mouthY) < 0.5
        ) {
          return current;
        }
        return {
          left,
          top,
          width: bubbleWidth,
          height: bubbleHeight,
          mouthX,
          mouthY,
          stageWidth,
          stageHeight,
        };
      });
    };

    measure();
    const observer = new ResizeObserver(measure);
    if (stageRef.current !== null) observer.observe(stageRef.current);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [bubblePhase, bubbleIndex, character]);

  useEffect(() => {
    let timer: number;

    if (bubblePhase === 'in') {
      timer = window.setTimeout(() => {
        setBubblePhase('out');
      }, BUBBLE_SHOW_MS);
    } else if (bubblePhase === 'out') {
      timer = window.setTimeout(() => {
        setBubblePhase('off');
      }, BUBBLE_OUT_MS);
    } else {
      timer = window.setTimeout(() => {
        setCharacter((current) => pickRandom(FULL_CHARACTERS, current));
        setBubbleIndex((index) => pickIndex(HOME_LINES.length, index));
        setBubblePhase('in');
      }, BUBBLE_HIDDEN_MS);
    }

    return () => {
      window.clearTimeout(timer);
    };
  }, [bubblePhase, bubbleIndex]);

  const showNextBubble = (): void => {
    setCharacter((current) => pickRandom(FULL_CHARACTERS, current));
    setBubbleIndex((index) => pickIndex(HOME_LINES.length, index));
    setBubblePhase('in');
  };

  const characterSide = character.bubbleSide === 'left' ? 'right' : 'left';
  const bubbleText = HOME_LINES[bubbleIndex] ?? HOME_LINES[0];

  /** 真正进入所选语言；没选过新手 / 老手时先弹选择卡 */
  const enterLanguage = (next: Language): void => {
    if (onboardingChoice === null) {
      showLanguageChoice(next);
      return;
    }
    if (next !== language) setLanguage(next);
    navigate('/levels');
  };

  /** 练习还没结束就切语言会丢掉这一局,先确认(§9.4) */
  const requestLanguage = (next: Language): void => {
    const inProgress = engine.startedAt !== null && engine.endedAt === null;
    if (next !== language && inProgress) {
      setPendingLanguage(next);
      return;
    }
    enterLanguage(next);
  };

  const confirmLanguage = (): void => {
    if (pendingLanguage === null) return;
    const next = pendingLanguage;
    setPendingLanguage(null);
    enterLanguage(next);
  };

  // 首页尾巴单独画在舞台坐标系里，从气泡内侧弯到嘴巴，避免气泡为了对嘴而离人物太远。
  let tailPath: string | null = null;
  let tailMid: { x: number; y: number } | null = null;
  if (bubbleBox !== null) {
    const startX =
      character.bubbleSide === 'right'
        ? bubbleBox.left
        : bubbleBox.left + bubbleBox.width;
    const startY = Math.min(
      Math.max(bubbleBox.mouthY, bubbleBox.top + 20),
      bubbleBox.top + bubbleBox.height - 20,
    );
    const { mouthX, mouthY } = bubbleBox;
    const controlX = (startX + mouthX) / 2;
    const controlY = (startY + mouthY) / 2 - 10;
    tailPath = `M ${startX} ${startY} Q ${controlX} ${controlY} ${mouthX} ${mouthY}`;
    const dx = mouthX - startX;
    const dy = mouthY - startY;
    const length = Math.hypot(dx, dy) || 1;
    tailMid = {
      x: mouthX - (dx / length) * 12,
      y: mouthY - (dy / length) * 12,
    };
  }

  return (
    <section className="home">
      <div className="home__top">
        <button
          type="button"
          className="icon-button"
          aria-label="设置"
          title="设置"
          onClick={() => {
            navigate('/settings');
          }}
        >
          <SettingsIcon />
        </button>
      </div>

      <header className="home__hero">
        <h1 className="home__brand">TypingTyping</h1>
      </header>

      <div className="home__practice">
        <div
          className="home__pet-stage"
          ref={stageRef}
          style={
            {
              '--bubble-top': `${character.bubbleTop}px`,
              '--mouth-y': character.mouthY,
            } as CSSProperties
          }
        >
          {bubblePhase !== 'off' && (
            <div
              className={`home__bubble-stack home__bubble-stack--${character.bubbleSide}${
                bubblePhase === 'out' ? ' is-out' : ''
              }`}
              ref={bubbleRef}
              style={
                bubbleBox === null
                  ? { visibility: 'hidden' }
                  : { left: `${bubbleBox.left}px`, top: `${bubbleBox.top}px` }
              }
              role="status"
              aria-live="polite"
              key={bubbleIndex}
            >
              <PlayfulBubble text={bubbleText} tail={false} />
            </div>
          )}

          {tailPath !== null && bubbleBox !== null && tailMid !== null ? (
            <svg
              className="home__mouth-tail"
              viewBox={`0 0 ${bubbleBox.stageWidth} ${bubbleBox.stageHeight}`}
              aria-hidden="true"
            >
              <path className="home__mouth-tail-halo" d={tailPath} />
              <path className="home__mouth-tail-line" d={tailPath} />
              <circle
                className="home__mouth-tail-halo-ring"
                cx={tailMid.x}
                cy={tailMid.y}
                r="9"
              />
              <circle
                className="home__mouth-tail-halo-ring"
                cx={bubbleBox.mouthX}
                cy={bubbleBox.mouthY}
                r="5.5"
              />
              <circle
                className="home__mouth-tail-ring"
                cx={tailMid.x}
                cy={tailMid.y}
                r="9"
              />
              <circle
                className="home__mouth-tail-ring"
                cx={bubbleBox.mouthX}
                cy={bubbleBox.mouthY}
                r="5.5"
              />
            </svg>
          ) : null}

          <button
            type="button"
            className={`home__character home__character--${characterSide}`}
            ref={characterRef}
            style={{ '--character-aspect': character.aspect } as CSSProperties}
            aria-label="换一句小玩偶的话"
            title="主人，讨厌~"
            onClick={showNextBubble}
          >
            <CrossfadeImage src={character.src} alt="" />
          </button>
        </div>

        <div className="language-grid">
          <button
            type="button"
            className={
              language === 'en' ? 'language-card language-card--en is-active' : 'language-card language-card--en'
            }
            onClick={() => {
              requestLanguage('en');
            }}
          >
            <span className="language-card__code" aria-hidden="true">
              EN
            </span>
            <span className="language-card__title">英文打字</span>
          </button>

          <button
            type="button"
            className={
              language === 'zh' ? 'language-card language-card--zh is-active' : 'language-card language-card--zh'
            }
            onClick={() => {
              requestLanguage('zh');
            }}
          >
            <span className="language-card__code" aria-hidden="true">
              中
            </span>
            <span className="language-card__title">中文打字</span>
          </button>
        </div>
      </div>

      <div className="home__links">
        <button
          type="button"
          className="home__link"
          onClick={() => {
            navigate('/result');
          }}
        >
          结果
        </button>
        <button
          type="button"
          className="home__link"
          onClick={() => {
            navigate('/stats');
          }}
        >
          统计
        </button>
      </div>

      <ConfirmDialog
        open={pendingLanguage !== null}
        title="切换语言？"
        confirmLabel="放弃并切换"
        onCancel={() => {
          setPendingLanguage(null);
        }}
        onConfirm={confirmLanguage}
      >
        <p>当前这一局还没结束，切换语言会放弃它。</p>
      </ConfirmDialog>
    </section>
  );
}

import { useEffect, useState, type CSSProperties, type ReactElement } from 'react';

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
import { navigate } from '../router';
import { useOnboardingStore } from '../state/onboarding-store';
import { usePracticeStore } from '../state/practice-store';

/**
 * 首页:品牌 + 全身角色气泡 + 语言入口 + 小号结果/统计。
 *
 * 全身角色从 4 张图随机切换,和文案一起换;气泡按角色姿态选择左右侧。
 * 气泡显示 60 秒后淡出,隐藏 3.6 秒再换下一条;点击角色立即换图+换文案。
 */
const MASCOT_LINES = [
  '主人，欢迎回来\n今天也来练十分钟吧……',
  '先求准，再求快，\n别急着冲呀 ( •̀ ω •́ )y',
  '打完一局，\n活动一下嘛 (￣▽￣)~*',
  '主人，我好想让你\n练习一下呀……',
  '卡住的时候\n深呼吸，再继续 (｡•̀ᴗ-)✧',
  '每天十分钟，\n手感会回来的 (๑>؂<๑)',
] as const;

const BUBBLE_SHOW_MS = 60_000;
const BUBBLE_OUT_MS = 320;
const BUBBLE_HIDDEN_MS = 3600;

type BubblePhase = 'in' | 'out' | 'off';

export default function HomePage(): ReactElement {
  const language = usePracticeStore((state) => state.language);
  const setLanguage = usePracticeStore((state) => state.setLanguage);
  const engine = usePracticeStore((state) => state.engine);
  const onboardingChoice = useOnboardingStore((state) => state.choice);
  const showLanguageChoice = useOnboardingStore((state) => state.showLanguageChoice);
  const [pendingLanguage, setPendingLanguage] = useState<Language | null>(null);
  const [bubblePhase, setBubblePhase] = useState<BubblePhase>('in');
  const [bubbleIndex, setBubbleIndex] = useState(() => pickIndex(MASCOT_LINES.length));
  const [character, setCharacter] = useState<FullCharacter>(() => pickRandom(FULL_CHARACTERS));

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
        setBubbleIndex((index) => pickIndex(MASCOT_LINES.length, index));
        setBubblePhase('in');
      }, BUBBLE_HIDDEN_MS);
    }

    return () => {
      window.clearTimeout(timer);
    };
  }, [bubblePhase, bubbleIndex]);

  const showNextBubble = (): void => {
    setCharacter((current) => pickRandom(FULL_CHARACTERS, current));
    setBubbleIndex((index) => pickIndex(MASCOT_LINES.length, index));
    setBubblePhase('in');
  };

  const characterSide = character.bubbleSide === 'left' ? 'right' : 'left';
  const bubbleText = MASCOT_LINES[bubbleIndex] ?? MASCOT_LINES[0];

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
          style={{ '--bubble-top': `${character.bubbleTop}px` } as CSSProperties}
        >
          {bubblePhase !== 'off' && (
            <div
              className={`home__bubble-stack home__bubble-stack--${character.bubbleSide}${
                bubblePhase === 'out' ? ' is-out' : ''
              }`}
              role="status"
              aria-live="polite"
              key={bubbleIndex}
            >
              <PlayfulBubble text={bubbleText} />
            </div>
          )}

          <button
            type="button"
            className={`home__character home__character--${characterSide}`}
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

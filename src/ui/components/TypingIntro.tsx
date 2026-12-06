import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
} from 'react';

/**
 * 冷启动打字动画。
 *
 * 时间线：键帽弹入 → 逐键下压、字母飞出 → 拼成 typing → 品牌字与提示浮现。
 * 全程约 2.5 秒，点击 / 按任意键提前结束；prefers-reduced-motion 时外层直接跳过。
 * 动画只用 transform / opacity，保证 60fps。
 */

/** 六个键帽拼出 typing */
const WORD = ['t', 'y', 'p', 'i', 'n', 'g'] as const;

/** 背景漂浮键帽：位置与旋转在 CSS 里按变量播放 */
const FLOATERS = [
  { key: 'q', x: 9, y: 20, size: 46, delay: 0, rotate: -12 },
  { key: 'w', x: 18, y: 72, size: 36, delay: 1.2, rotate: 8 },
  { key: 'e', x: 82, y: 18, size: 40, delay: 0.6, rotate: 14 },
  { key: 'r', x: 90, y: 66, size: 52, delay: 1.8, rotate: -8 },
  { key: 'a', x: 26, y: 42, size: 32, delay: 2.4, rotate: 6 },
  { key: 's', x: 74, y: 48, size: 34, delay: 0.9, rotate: -16 },
  { key: 'k', x: 7, y: 55, size: 30, delay: 1.5, rotate: 12 },
  { key: 'p', x: 94, y: 38, size: 30, delay: 2.1, rotate: -4 },
] as const;

/** 字幕 / 键帽 / 品牌动画全部结束约在 2.62s；再额外停留 1s，然后开始退场 */
const INTRO_ANIMATION_MS = 2_620;
const INTRO_HOLD_MS = 1_000;
const INTRO_MS = INTRO_ANIMATION_MS + INTRO_HOLD_MS;
const LEAVE_MS = 280;

export interface TypingIntroProps {
  readonly onDone: () => void;
}

export default function TypingIntro({ onDone }: TypingIntroProps): ReactElement {
  const [leaving, setLeaving] = useState(false);
  const finishedRef = useRef(false);
  const leaveTimer = useRef<number | null>(null);

  const finish = useCallback((): void => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setLeaving(true);
    leaveTimer.current = window.setTimeout(() => {
      onDone();
    }, LEAVE_MS);
  }, [onDone]);

  useEffect(() => {
    const timer = window.setTimeout(finish, INTRO_MS);
    const main = document.querySelector<HTMLElement>('.app__main');
    main?.setAttribute('inert', '');

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      // 不拦浏览器的刷新 / 开发者工具
      if (event.key === 'F5' || event.key === 'F12') return;
      event.preventDefault();
      finish();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
      main?.removeAttribute('inert');
      if (leaveTimer.current !== null) window.clearTimeout(leaveTimer.current);
    };
  }, [finish]);

  return (
    <div
      className={leaving ? 'intro intro--leaving' : 'intro'}
      role="presentation"
      onClick={finish}
    >
      <div className="intro__aurora" aria-hidden="true" />
      <div className="intro__grid" aria-hidden="true" />

      <div className="intro__floaters" aria-hidden="true">
        {FLOATERS.map((floater) => (
          <span
            className="intro__floater"
            key={floater.key}
            style={
              {
                '--x': `${floater.x}%`,
                '--y': `${floater.y}%`,
                '--size': `${floater.size}px`,
                '--delay': `${floater.delay}s`,
                '--rotate': `${floater.rotate}deg`,
              } as CSSProperties
            }
          >
            {floater.key.toUpperCase()}
          </span>
        ))}
      </div>

      <div className="intro__stage">
        <div className="intro__word" aria-label="typing">
          {WORD.map((letter, index) => (
            <span
              className="intro__word-letter"
              key={letter}
              style={{ '--i': index } as CSSProperties}
            >
              {letter}
            </span>
          ))}
          <span className="intro__caret" aria-hidden="true" />
        </div>

        <div className="intro__keyboard" aria-hidden="true">
          {WORD.map((letter, index) => (
            <span
              className="intro__key-wrap"
              key={letter}
              style={{ '--i': index } as CSSProperties}
            >
              <span className="intro__key">
                <span className="intro__key-face">{letter.toUpperCase()}</span>
              </span>
              <span className="intro__ghost">{letter}</span>
              <span className="intro__ring" />
            </span>
          ))}
        </div>

        <p className="intro__brand">
          Typing<span>Typing</span>
        </p>
      </div>

      <button
        type="button"
        className="intro__skip"
        onClick={(event) => {
          event.stopPropagation();
          finish();
        }}
      >
        跳过
      </button>
    </div>
  );
}

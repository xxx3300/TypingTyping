import { useEffect, useId, type ReactElement } from 'react';

import type { OnboardingIntent } from '../state/onboarding-store';

/**
 * 新手 / 老手选择卡。
 *
 * 背景压暗并轻微模糊；两张卡分别是「进入新手村」和「跳过引导」。
 * 「先随便逛逛」不写选择结果，只关闭卡片；下次点语言卡还会出现。
 */

export interface OnboardingChoiceProps {
  readonly intent: OnboardingIntent;
  readonly onNewbie: () => void;
  readonly onVeteran: () => void;
  readonly onSkip: () => void;
}

export default function OnboardingChoice({
  intent,
  onNewbie,
  onVeteran,
  onSkip,
}: OnboardingChoiceProps): ReactElement {
  const titleId = useId();
  const fromLanguage = intent.kind === 'language';

  // 打开期间锁滚动；Escape 等同「先逛逛」
  useEffect(() => {
    const root = document.getElementById('root');
    const main = document.querySelector<HTMLElement>('.app__main');
    const previousBody = document.body.style.overflow;
    const previousRoot = root?.style.overflow ?? '';
    document.body.style.overflow = 'hidden';
    if (root) root.style.overflow = 'hidden';
    main?.setAttribute('inert', '');

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onSkip();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousBody;
      if (root) root.style.overflow = previousRoot;
      main?.removeAttribute('inert');
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onSkip]);

  return (
    <div className="onboard">
      <div className="onboard__backdrop" aria-hidden="true" onClick={onSkip} />

      <section
        className="onboard__card"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <span className="onboard__eyebrow">
          {fromLanguage ? '开始之前' : '第一次见面'}
        </span>
        <h1 className="onboard__title" id={titleId}>
          先选个起点
        </h1>
        <p className="onboard__lead">
          {fromLanguage
            ? '会盲打就直接开始；想从头认识键位，就先进新手村。'
            : '第一次来，建议从 F / J 的两个小凸点开始；已经会盲打，直接跳过。'}
        </p>

        <div className="onboard__options">
          <button
            type="button"
            className="onboard-option onboard-option--newbie"
            // 让键盘用户一进来就能选择
            autoFocus
            onClick={onNewbie}
          >
            <span className="onboard-option__keys" aria-hidden="true">
              <span className="onboard-kbd onboard-kbd--left">
                F<span className="onboard-kbd__bump" />
              </span>
              <span className="onboard-kbd onboard-kbd--right">
                J<span className="onboard-kbd__bump" />
              </span>
            </span>

            <span className="onboard-option__body">
              <strong className="onboard-option__title">我是新手</strong>
              <span className="onboard-option__desc">
                从基准位开始，16 关把盲打键位走一遍
              </span>
            </span>

            <span className="onboard-option__go">
              进新手村
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </span>
          </button>

          <button
            type="button"
            className="onboard-option onboard-option--veteran"
            onClick={onVeteran}
          >
            <span className="onboard-option__keys" aria-hidden="true">
              <span className="onboard-kbd onboard-kbd--go">
                <svg viewBox="0 0 24 24" focusable="false">
                  <path d="M5 12h12M13 7l5 5-5 5" />
                </svg>
              </span>
            </span>

            <span className="onboard-option__body">
              <strong className="onboard-option__title">我是老手</strong>
              <span className="onboard-option__desc">
                跳过引导，直接开始；设置里还能重看
              </span>
            </span>

            <span className="onboard-option__go">
              跳过引导
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </span>
          </button>
        </div>

        <button type="button" className="onboard__skip" onClick={onSkip}>
          {fromLanguage ? '以后再说，先让我打字' : '先随便逛逛'}
        </button>

        <p className="onboard__foot">先随便逛逛也行；之后点语言卡还能再选</p>
      </section>
    </div>
  );
}

import { useEffect, type ReactElement } from 'react';

/**
 * 新手 / 老手选择卡。
 *
 * 只保留三个元素：我是新手卡、我是老手卡、先随便逛逛。
 * 背景压暗；卡片打开时锁滚动并把主界面设为 inert。
 */

export interface OnboardingChoiceProps {
  readonly onNewbie: () => void;
  readonly onVeteran: () => void;
  readonly onSkip: () => void;
}

export default function OnboardingChoice({
  onNewbie,
  onVeteran,
  onSkip,
}: OnboardingChoiceProps): ReactElement {
  // 打开期间锁滚动；Escape 等同「先随便逛逛」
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
        className="onboard__content"
        role="dialog"
        aria-modal="true"
        aria-label="选择新手或老手"
      >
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
            <strong className="onboard-option__title">我是新手</strong>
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
            <strong className="onboard-option__title">我是老手</strong>
          </button>
        </div>

        <button type="button" className="onboard__skip" onClick={onSkip}>
          先随便逛逛
        </button>
      </section>
    </div>
  );
}

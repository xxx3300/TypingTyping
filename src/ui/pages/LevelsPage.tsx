import type { ReactElement } from 'react';

import { LEVELS } from '../../core/levels';
import { levelBaseSpeed } from '../../core/rating';
import { BackIcon, StarIcon } from '../components/PracticeIcons';
import { navigate } from '../router';
import { useKeyTransitionStore } from '../state/key-transition-store';
import { usePracticeStore } from '../state/practice-store';

/**
 * 英文关卡页:20 个生成式关卡 + 无尽模式。
 *
 * 只保留关数、目标 WPM 和星级;不显示「20 关」计数或操作说明。
 */
export default function LevelsPage(): ReactElement {
  const startLevel = usePracticeStore((state) => state.startLevel);
  const startEndless = usePracticeStore((state) => state.startEndless);
  const levelStars = usePracticeStore((state) => state.levelStars);
  const startKeyTransition = useKeyTransitionStore((state) => state.start);

  const openLevel = (levelId: number): void => {
    startLevel(levelId);
    startKeyTransition('/practice');
  };

  const openEndless = (): void => {
    startEndless();
    startKeyTransition('/practice');
  };

  return (
    <section className="levels">
      <header className="levels__head">
        <button
          type="button"
          className="icon-button"
          aria-label="返回首页"
          onClick={() => {
            navigate('/');
          }}
        >
          <BackIcon />
        </button>
        <h1 className="levels__title">英文打字</h1>
      </header>

      <button type="button" className="endless-card" onClick={openEndless}>
        <span className="endless-card__symbol" aria-hidden="true">
          ∞
        </span>
        <span className="endless-card__title">无尽模式</span>
        <span className="endless-card__action">开始</span>
      </button>

      <section className="levels__section">
        <div className="levels__section-head">
          <h2 className="levels__section-title">闯关模式</h2>
        </div>

        <div className="level-grid">
          {LEVELS.map((level) => {
            const stars = levelStars[level.id] ?? 0;
            return (
              <button
                type="button"
                className="level-card"
                key={level.id}
                onClick={() => {
                  openLevel(level.id);
                }}
              >
                <span className="level-card__top">
                  <span className="level-card__num">{String(level.id).padStart(2, '0')}</span>
                  <span className="level-card__goal">
                    {level.id === 1 ? '入门关' : `目标 ${Math.round(levelBaseSpeed(level.id))} WPM`}
                  </span>
                </span>

                <span className="level-card__stars" aria-label={`${stars} 星`}>
                  {[1, 2, 3, 4, 5].map((index) => (
                    <span
                      className={index <= stars ? 'level-star level-star--on' : 'level-star'}
                      key={index}
                    >
                      <StarIcon filled={index <= stars} />
                    </span>
                  ))}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </section>
  );
}

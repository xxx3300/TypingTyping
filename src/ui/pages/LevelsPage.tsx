import { useEffect, type ReactElement } from 'react';

import { bestStarsByLevel } from '../../core/history';
import { levelsFor } from '../../core/levels';
import { levelBaseSpeed } from '../../core/rating';
import { listSessions } from '../../storage/sessions';
import { BackIcon, StarIcon } from '../components/PracticeIcons';
import { navigate } from '../router';
import { useKeyTransitionStore } from '../state/key-transition-store';
import { usePracticeStore } from '../state/practice-store';

/**
 * 关卡页:中英各一条 20 关 + 无尽模式。
 *
 * 只保留关数、目标速度与星级;不显示「20 关」计数或操作说明。
 * 星级从 IndexedDB 的历史记录回填,按语言分开,刷新后不再丢。
 */
export default function LevelsPage(): ReactElement {
  const language = usePracticeStore((state) => state.language);
  const startLevel = usePracticeStore((state) => state.startLevel);
  const startEndless = usePracticeStore((state) => state.startEndless);
  const levelStars = usePracticeStore((state) => state.levelStars);
  const hydrateLevelStars = usePracticeStore((state) => state.hydrateLevelStars);
  const startKeyTransition = useKeyTransitionStore((state) => state.start);

  const levels = levelsFor(language);
  const starsForLanguage = levelStars[language];

  // 读历史里的关卡最高星;读失败不阻塞关卡页,本次会话的星仍然有效
  useEffect(() => {
    let cancelled = false;
    void listSessions()
      .then((sessions) => {
        if (!cancelled) hydrateLevelStars(language, bestStarsByLevel(sessions, language));
      })
      .catch((error: unknown) => {
        console.error('读取关卡星级失败', error);
      });

    return () => {
      cancelled = true;
    };
  }, [hydrateLevelStars, language]);

  const openLevel = (levelId: number): void => {
    startLevel(levelId);
    startKeyTransition('/practice');
  };

  const openEndless = (): void => {
    startEndless();
    startKeyTransition('/practice');
  };

  const speedUnit = language === 'zh' ? '字/分' : 'WPM';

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
        <h1 className="levels__title">{language === 'zh' ? '中文打字' : '英文打字'}</h1>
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
          {levels.map((level) => {
            const stars = starsForLanguage[level.id] ?? 0;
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
                    {level.id === 1
                      ? '入门关'
                      : `目标 ${Math.round(levelBaseSpeed(level.id))} ${speedUnit}`}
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

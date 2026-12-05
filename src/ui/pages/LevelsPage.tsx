import { useEffect, useState, type ReactElement } from 'react';

import { bestStarsByLevel } from '../../core/history';
import { levelsFor } from '../../core/levels';
import { readNewbieDone } from '../../storage/prefs';
import { listSessions } from '../../storage/sessions';
import BackButton from '../components/BackButton';
import NewbieStamp from '../components/NewbieStamp';
import { StarIcon } from '../components/PracticeIcons';
import { navigate } from '../router';
import { useKeyTransitionStore } from '../state/key-transition-store';
import { usePracticeStore } from '../state/practice-store';

/**
 * 关卡页:中英各一条 20 关 + 自定义文本。
 *
 * 只保留关数、目标速度与星级;不显示「20 关」计数或操作说明。
 * 星级从 IndexedDB 的历史记录回填,按语言分开,刷新后不再丢。
 */
export default function LevelsPage(): ReactElement {
  const language = usePracticeStore((state) => state.language);
  const startLevel = usePracticeStore((state) => state.startLevel);
  const startNewbie = usePracticeStore((state) => state.startNewbie);
  const levelStars = usePracticeStore((state) => state.levelStars);
  const [newbieDone] = useState(readNewbieDone);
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

  const openCustom = (): void => {
    navigate('/custom');
  };

  const openDrills = (): void => {
    navigate('/drills');
  };

  const openNewbie = (): void => {
    startNewbie();
    navigate('/practice');
  };

  return (
    <section className="levels">
      <header className="levels__head">
        <BackButton
          label="返回首页"
          onClick={() => {
            navigate('/');
          }}
        />
        <h1 className="levels__title">{language === 'zh' ? '中文打字' : '英文打字'}</h1>
      </header>

      <div className="entry-grid">
        <button type="button" className="custom-card" onClick={openCustom}>
          <span className="custom-card__symbol" aria-hidden="true">
            TXT
          </span>
          <span className="custom-card__title">自定义文本</span>
          <span className="custom-card__action">开始</span>
        </button>

        <button type="button" className="custom-card custom-card--drill" onClick={openDrills}>
          <span className="custom-card__symbol" aria-hidden="true">
            练
          </span>
          <span className="custom-card__title">专项练习</span>
          <span className="custom-card__action">开始</span>
        </button>
      </div>

      <section className="levels__section">
        <div className="levels__section-head">
          <h2 className="levels__section-title">闯关模式</h2>
        </div>

        <div className="level-grid">
          <button
            type="button"
            className={newbieDone ? 'newbie-card newbie-card--done' : 'newbie-card'}
            data-testid="newbie-card"
            onClick={openNewbie}
          >
            <span className="newbie-card__symbol" aria-hidden="true">
              新手
            </span>
            <span className="newbie-card__title">新手村</span>
            {newbieDone ? null : <span className="newbie-card__action">开始</span>}
            {newbieDone ? <NewbieStamp /> : null}
          </button>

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
                <span className="level-card__num">{String(level.id).padStart(2, '0')}</span>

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

import { useEffect, useMemo, useState, type ReactElement } from 'react';

import { chaptersFor, levelsFor } from '../../content/levels';
import { bestStarsByLevel } from '../../core/history';
import {
  completedInChapter,
  completedLevelSet,
  isLevelUnlocked,
  LEVEL_CONTENT_ID,
} from '../../core/levels';
import {
  readCurrentLevel,
  readNewbieDone,
  readUnlockedLevels,
  writeCurrentLevel,
  writeUnlockedLevels,
} from '../../storage/prefs';
import { listSessions } from '../../storage/sessions';
import BackButton from '../components/BackButton';
import ConfirmDialog from '../components/ConfirmDialog';
import NewbieStamp from '../components/NewbieStamp';
import PageCompanion from '../components/PageCompanion';
import { LockIcon, StarIcon } from '../components/PracticeIcons';
import { navigate } from '../router';
import { useKeyTransitionStore } from '../state/key-transition-store';
import { usePracticeStore } from '../state/practice-store';

/**
 * 关卡页（M6）：新手村 / 自定义文本 / 专项练习同排入口，下面是章节化闯关。
 *
 * 中英各 100 章 × 10 关。卡片显示文本标题（如「春（一）」），
 * 英语标题过长由 CSS 省略。解锁只看上一关是否完成，不看星数。
 */
export default function LevelsPage(): ReactElement {
  const language = usePracticeStore((state) => state.language);
  const startLevel = usePracticeStore((state) => state.startLevel);
  const levelStars = usePracticeStore((state) => state.levelStars);
  const run = usePracticeStore((state) => state.run);
  const [newbieDone] = useState(readNewbieDone);
  const [lockedLevelId, setLockedLevelId] = useState<number | null>(null);
  const [unlockedLevelIds, setUnlockedLevelIds] = useState<ReadonlySet<number>>(
    () => readUnlockedLevels(language),
  );
  const [currentLevelId, setCurrentLevelId] = useState<number | null>(() =>
    readCurrentLevel(language),
  );
  const hydrateLevelStars = usePracticeStore((state) => state.hydrateLevelStars);
  const startKeyTransition = useKeyTransitionStore((state) => state.start);

  const levels = levelsFor(language);
  const chapters = useMemo(() => chaptersFor(language), [language]);
  const starsForLanguage = levelStars[language];
  const completed = useMemo(
    () => completedLevelSet(starsForLanguage),
    [starsForLanguage],
  );
  const completedTotal = completed.size;

  const initialChapterId = useMemo(() => {
    if (run.kind !== 'level') return chapters[0]?.id ?? '';
    return (
      chapters.find((chapter) =>
        chapter.levels.some((level) => level.id === run.level.id),
      )?.id ??
      chapters[0]?.id ??
      ''
    );
  }, [chapters, run]);

  const [activeChapterId, setActiveChapterId] = useState(initialChapterId);
  const [jumpTick, setJumpTick] = useState(0);
  const activeChapter =
    chapters.find((chapter) => chapter.id === activeChapterId) ?? chapters[0];

  // 读历史里的关卡最高星；读失败不阻塞关卡页，本次会话的星仍然有效
  useEffect(() => {
    let cancelled = false;
    void listSessions()
      .then((sessions) => {
        if (!cancelled) {
          hydrateLevelStars(
            language,
            bestStarsByLevel(sessions, language, LEVEL_CONTENT_ID),
          );
        }
      })
      .catch((error: unknown) => {
        console.error('读取关卡星级失败', error);
      });

    return () => {
      cancelled = true;
    };
  }, [hydrateLevelStars, language]);

  // 切换语言后重新读取手动解锁的关卡
  useEffect(() => {
    setUnlockedLevelIds(readUnlockedLevels(language));
    setCurrentLevelId(readCurrentLevel(language));
  }, [language]);

  // 切换语言后回到第一章（页面通常会重新挂载，这里兜底）
  useEffect(() => {
    setActiveChapterId(initialChapterId);
  }, [initialChapterId]);

  const openLevel = (
    levelId: number,
    title: string,
    stars: number,
    element?: HTMLElement,
  ): void => {
    startLevel(levelId);

    if (
      element !== undefined &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      const rect = element.getBoundingClientRect();
      element.style.opacity = '0';
      startKeyTransition('/practice', {
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
        label: String(levelId).padStart(2, '0'),
        title,
        stars,
      });
      return;
    }

    startKeyTransition('/practice');
  };

  const openCustom = (): void => {
    navigate('/custom');
  };

  const openDrills = (): void => {
    navigate('/drills');
  };

  const openNewbie = (): void => {
    navigate('/newbie');
  };

  const activeDone =
    activeChapter === undefined
      ? 0
      : completedInChapter(
          activeChapter.levels.map((level) => level.id),
          completed,
        );

  // 当前关卡：优先用本地记录；没有记录时从「已完成的最高关 + 1」推导。
  const resolvedCurrentId = useMemo(() => {
    if (currentLevelId !== null && levels.some((level) => level.id === currentLevelId)) {
      return currentLevelId;
    }
    if (completed.size === 0) return levels[0]?.id ?? 1;
    const highest = Math.max(...completed);
    return Math.min(highest + 1, levels.length);
  }, [currentLevelId, levels, completed]);

  const currentChapter = chapters.find((chapter) =>
    chapter.levels.some((level) => level.id === resolvedCurrentId),
  );

  // 点「回到当前关卡」后，等章节切换渲染完成再把当前卡片滚到视野中间
  useEffect(() => {
    if (jumpTick === 0) return;
    const card = document.querySelector<HTMLElement>('.level-card--current');
    if (card === null) return;
    card.scrollIntoView({
      block: 'center',
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth',
    });
  }, [jumpTick, activeChapterId]);

  const lockedLevel =
    lockedLevelId === null
      ? undefined
      : levels.find((level) => level.id === lockedLevelId);

  const closeLockedDialog = (): void => {
    setLockedLevelId(null);
  };

  const unlockLockedLevel = (): void => {
    if (lockedLevel === undefined) return;
    const next = new Set(unlockedLevelIds);
    next.add(lockedLevel.id);
    setUnlockedLevelIds(next);
    writeUnlockedLevels(language, next);
    setCurrentLevelId(lockedLevel.id);
    writeCurrentLevel(language, lockedLevel.id);
    setLockedLevelId(null);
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
          <span className="levels__progress">
            {completedTotal} / {levels.length}
          </span>
        </div>

        <div className="chapter-tabs" role="tablist" aria-label="闯关章节">
          {chapters.map((chapter, index) => {
            const done = completedInChapter(
              chapter.levels.map((level) => level.id),
              completed,
            );
            const active = chapter.id === activeChapter?.id;
            return (
              <button
                type="button"
                role="tab"
                aria-selected={active}
                className={active ? 'chapter-tab chapter-tab--active' : 'chapter-tab'}
                key={chapter.id}
                title={`${chapter.title}${
                  chapter.titleZh === undefined ? '' : `（${chapter.titleZh}）`
                } · ${chapter.author}`}
                onClick={() => {
                  setActiveChapterId(chapter.id);
                }}
              >
                <span className="chapter-tab__index">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="chapter-tab__title">{chapter.title}</span>
                <span className="chapter-tab__done">
                  {done}/{chapter.levels.length}
                </span>
              </button>
            );
          })}
        </div>

        {activeChapter === undefined ? null : (
          <>
            <div className="levels__chapter-head">
              <h3 className="levels__chapter-title">
                {activeChapter.title}
                {activeChapter.titleZh === undefined ? null : (
                  <span className="levels__chapter-title-zh">
                    （{activeChapter.titleZh}）
                  </span>
                )}
              </h3>
              <span className="levels__chapter-meta">
                {activeChapter.author} · 本章 {activeDone}/{activeChapter.levels.length}
              </span>
            </div>

            <div className="level-grid">
              {activeChapter.levels.map((level) => {
                const stars = starsForLanguage[level.id] ?? 0;
                const unlocked =
                  isLevelUnlocked(level.id, completed) || unlockedLevelIds.has(level.id);
                const current = resolvedCurrentId === level.id;
                return (
                  <button
                    type="button"
                    className={[
                      'level-card',
                      unlocked ? '' : 'level-card--locked',
                      current ? 'level-card--current' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    key={level.id}
                    aria-disabled={!unlocked}
                    aria-label={`${level.title}，${stars} 星${
                      unlocked ? '' : '，未解锁'
                    }${current ? '，当前关卡' : ''}`}
                    onClick={(event) => {
                      if (!unlocked) {
                        setLockedLevelId(level.id);
                        return;
                      }
                      openLevel(level.id, level.title, stars, event.currentTarget);
                    }}
                  >
                    <span className="level-card__top">
                      <span className="level-card__num">
                        {String(level.id).padStart(2, '0')}
                      </span>
                      {unlocked ? null : (
                        <span className="level-card__lock" aria-hidden="true">
                          <LockIcon />
                        </span>
                      )}
                    </span>

                    <span className="level-card__title" title={level.title}>
                      {level.title}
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

            {currentChapter !== undefined &&
            activeChapter !== undefined &&
            currentChapter.id !== activeChapter.id ? (
              <button
                type="button"
                className="levels__jump"
                onClick={() => {
                  setActiveChapterId(currentChapter.id);
                  setJumpTick((tick) => tick + 1);
                }}
              >
                回到当前关卡
              </button>
            ) : null}
          </>
        )}
      </section>

      <ConfirmDialog
        open={lockedLevel !== undefined}
        title="解锁关卡"
        confirmLabel="解锁"
        showCancel={false}
        onConfirm={unlockLockedLevel}
        onCancel={closeLockedDialog}
      >
        {lockedLevel === undefined ? null : (
          <p>
            第 {String(lockedLevel.id).padStart(2, '0')} 关「{lockedLevel.title}」
          </p>
        )}
      </ConfirmDialog>

      <PageCompanion />
    </section>
  );
}

import { useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';

import {
  getNewbieLesson,
  isNewbieLessonUnlocked,
  learnedKeysThrough,
  NEWBIE_CHAPTERS,
  NEWBIE_LESSON_COUNT,
  NEWBIE_LESSONS,
  NEWBIE_PASS_ACCURACY,
  nextNewbieLessonId,
  type NewbieLesson,
} from '../../core/newbie';
import {
  readNewbieDone,
  readNewbieProgress,
  writeNewbieDone,
  writeNewbieProgress,
  writeOnboardingChoice,
  type NewbieProgress,
} from '../../storage/prefs';
import BackButton from '../components/BackButton';
import ConfirmDialog from '../components/ConfirmDialog';
import FingerGuide, { FINGER_LABELS } from '../components/FingerGuide';
import KeyboardDiagram from '../components/KeyboardDiagram';
import NewbieDrill from '../components/NewbieDrill';
import { navigate } from '../router';
import { useOnboardingStore } from '../state/onboarding-store';

/**
 * 新手村（M7）。
 *
 * 地图 → 指法介绍 → 跟打 → 过关 / 重练；16 关顺序解锁。
 * 进度与最佳准确率只写 localStorage，不写 Session、不评星、不进 PB。
 */

type View =
  | { readonly kind: 'map' }
  | { readonly kind: 'intro'; readonly lessonId: number }
  | { readonly kind: 'drill'; readonly lessonId: number };

/** 卡片上只显示「·」后面的短标题，键帽已经表达了左右键 */
function shortTitle(lesson: NewbieLesson): string {
  if (lesson.chapter === 'finale') return '毕业挑战';
  return lesson.title.split(' · ')[1] ?? lesson.title;
}

function keyLabel(key: string): string {
  return key === ';' || key === ',' || key === '.' || key === '/' ? key : key.toUpperCase();
}

function fingerHint(lesson: NewbieLesson): string {
  if (lesson.chapter === 'finale') return '双手十指 · 全键盘';
  const left = lesson.leftFinger === null ? '' : FINGER_LABELS[lesson.leftFinger];
  const right = lesson.rightFinger === null ? '' : FINGER_LABELS[lesson.rightFinger];
  return `左${left} · 右${right}`;
}

export default function NewbieVillagePage(): ReactElement {
  const [progress, setProgress] = useState<NewbieProgress>(() => readNewbieProgress());
  const [done, setDone] = useState(() => readNewbieDone());
  const [view, setView] = useState<View>({ kind: 'map' });
  const [skipOpen, setSkipOpen] = useState(false);
  const currentCardRef = useRef<HTMLButtonElement>(null);

  const completed = useMemo(() => new Set(progress.completed), [progress.completed]);
  const currentId = nextNewbieLessonId(completed);
  const allDone = completed.size === NEWBIE_LESSON_COUNT;

  // 切视图时回到顶部，避免从长地图滚到一半进关卡
  useEffect(() => {
    const root = document.getElementById('root');
    if (root) root.scrollTop = 0;
    window.scrollTo(0, 0);
  }, [view]);

  // 回到地图时把「从这里开始」滚进视野，长地图不用自己找
  useEffect(() => {
    if (view.kind !== 'map' || currentId === null || completed.size === 0) return;
    currentCardRef.current?.scrollIntoView({ block: 'center' });
  }, [view, currentId, completed.size]);

  // 16 关全部完成才盖章；跳过也盖章，但这条只在真正全完成时触发
  useEffect(() => {
    if (!allDone) return;
    writeNewbieDone();
    if (useOnboardingStore.getState().choice === null) {
      writeOnboardingChoice('newbie');
      useOnboardingStore.getState().setChoice('newbie');
    }
    setDone(true);
  }, [allDone]);

  const recordPass = useCallback((lessonId: number, accuracy: number): void => {
    setProgress((previous) => {
      const best = previous.bestAccuracy[String(lessonId)] ?? 0;
      if (previous.completed.includes(lessonId) && accuracy <= best) return previous;

      const nextCompleted = Array.from(new Set([...previous.completed, lessonId])).sort(
        (a, b) => a - b,
      );
      const nextBest = {
        ...previous.bestAccuracy,
        [String(lessonId)]: Math.max(best, accuracy),
      };
      const next: NewbieProgress = {
        completed: nextCompleted,
        bestAccuracy: nextBest,
      };
      writeNewbieProgress(next);
      return next;
    });
  }, []);

  const openLesson = useCallback(
    (lessonId: number): void => {
      if (!isNewbieLessonUnlocked(lessonId, completed)) return;
      setView({ kind: 'intro', lessonId });
    },
    [completed],
  );

  const startDrill = useCallback((): void => {
    setView((current) =>
      current.kind === 'intro'
        ? { kind: 'drill', lessonId: current.lessonId }
        : current,
    );
  }, []);

  const backToMap = useCallback((): void => {
    setView({ kind: 'map' });
  }, []);

  const handleNext = useCallback((lessonId: number): void => {
    if (lessonId >= NEWBIE_LESSON_COUNT) {
      navigate('/levels');
      return;
    }
    setView({ kind: 'intro', lessonId: lessonId + 1 });
  }, []);

  const confirmSkip = useCallback((): void => {
    setSkipOpen(false);
    writeNewbieDone();
    if (useOnboardingStore.getState().choice === null) {
      writeOnboardingChoice('veteran');
      useOnboardingStore.getState().setChoice('veteran');
    }
    setDone(true);
    navigate('/levels');
  }, []);

  if (view.kind === 'intro' || view.kind === 'drill') {
    const lesson = getNewbieLesson(view.lessonId);
    if (lesson === undefined) {
      return <section className="newbie" />;
    }

    if (view.kind === 'drill') {
      return (
        <section className="newbie newbie--drill">
          <header className="newbie__head">
            <BackButton
              label="返回指法介绍"
              onClick={() => {
                setView({ kind: 'intro', lessonId: lesson.id });
              }}
            />
            <div className="newbie__heading">
              <span className="newbie__eyebrow">
                第 {lesson.id} 关 / {NEWBIE_LESSON_COUNT} · 跟打
              </span>
              <h1 className="newbie__title">{lesson.title}</h1>
            </div>
            <span className="newbie__rule-badge">准确率 ≥ {NEWBIE_PASS_ACCURACY}% 过关</span>
          </header>

          <NewbieDrill
            key={lesson.id}
            lesson={lesson}
            hasNext={lesson.id < NEWBIE_LESSON_COUNT}
            onPass={recordPass}
            onNext={() => {
              handleNext(lesson.id);
            }}
            onExit={backToMap}
          />
        </section>
      );
    }

    const isFinale = lesson.chapter === 'finale';
    const activeKeys =
      lesson.leftKey === null || lesson.rightKey === null
        ? []
        : [lesson.leftKey, lesson.rightKey];

    return (
      <section className="newbie newbie--lesson">
        <header className="newbie__head">
          <BackButton label="返回新手村地图" onClick={backToMap} />
          <div className="newbie__heading">
            <span className="newbie__eyebrow">
              第 {lesson.id} 关 / {NEWBIE_LESSON_COUNT} · 指法
            </span>
            <h1 className="newbie__title">{lesson.title}</h1>
          </div>
          {completed.has(lesson.id) ? (
            <span className="newbie__done-badge">已通过</span>
          ) : (
            <span className="newbie__rule-badge">准确率 ≥ {NEWBIE_PASS_ACCURACY}% 过关</span>
          )}
        </header>

        <div className="newbie-lesson">
          <p className="newbie-lesson__hint">{lesson.hint}</p>

          <div className="newbie-lesson__visual">
            <div className="newbie-lesson__keyboard">
              <KeyboardDiagram
                activeKeys={activeKeys}
                learnedKeys={learnedKeysThrough(lesson.id)}
              />
              {isFinale ? null : (
                <p className="newbie-lesson__legend">
                  亮紫 / 亮粉是本关左右键，其他彩色键是已学，灰键是还没学。
                </p>
              )}
            </div>

            <div className="newbie-lesson__hands">
              <FingerGuide
                leftFinger={lesson.leftFinger}
                rightFinger={lesson.rightFinger}
              />
              {isFinale ? (
                <p className="newbie-lesson__finger-label">A – Z · 双手十指全部上场</p>
              ) : null}
            </div>
          </div>

          <div className="newbie-lesson__tip">
            <span className="newbie-lesson__tip-label">小提示</span>
            <p>{lesson.tip}</p>
          </div>

          <div className="newbie-lesson__actions">
            <button type="button" className="button button--primary" onClick={startDrill}>
              开始跟打
            </button>
            <button type="button" className="button" onClick={backToMap}>
              回地图
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="newbie">
      <header className="newbie__head">
        <BackButton
          label="返回关卡"
          onClick={() => {
            navigate('/levels');
          }}
        />
        <div className="newbie__heading">
          <span className="newbie__eyebrow">盲打入门 · {completed.size} / {NEWBIE_LESSON_COUNT}</span>
          <h1 className="newbie__title">新手村</h1>
        </div>

        <div className="newbie__head-actions">
          {allDone ? (
            <button
              type="button"
              className="button button--primary"
              onClick={() => {
                navigate('/levels');
              }}
            >
              进入闯关
            </button>
          ) : (
            <button
              type="button"
              className="newbie__skip"
              onClick={() => {
                setSkipOpen(true);
              }}
            >
              跳过新手村
            </button>
          )}
        </div>
      </header>

      <div
        className="newbie__progress"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={NEWBIE_LESSON_COUNT}
        aria-valuenow={completed.size}
        aria-label="新手村进度"
      >
        <span
          className="newbie__progress-fill"
          style={{ width: `${(completed.size / NEWBIE_LESSON_COUNT) * 100}%` }}
        />
      </div>
      <p className="newbie__rule">
        每关先看指法，再跟打；准确率 ≥ {NEWBIE_PASS_ACCURACY}% 解锁下一关。
      </p>

      {allDone ? (
        <div className="newbie__graduate">
          <span className="newbie__graduate-seal" aria-hidden="true">
            <svg viewBox="0 0 48 48" focusable="false">
              <circle cx="24" cy="24" r="20" />
              <path d="M14 24.5l6.5 6.5L34 17" />
            </svg>
          </span>
          <div className="newbie__graduate-text">
            <strong>新手村毕业</strong>
            <span>16 关的键位都见过了，去闯关里打一篇真正的文章吧。</span>
          </div>
          <button
            type="button"
            className="button button--primary"
            onClick={() => {
              navigate('/levels');
            }}
          >
            去闯关
          </button>
        </div>
      ) : done ? (
        <p className="newbie__skipped">已跳过新手村，进度保留，随时可以回来继续。</p>
      ) : null}

      <div className="newbie__chapters">
        {NEWBIE_CHAPTERS.map((chapter) => {
          const lessons = NEWBIE_LESSONS.filter((lesson) => lesson.chapter === chapter.id);
          if (lessons.length === 0) return null;

          return (
            <section className="newbie__chapter" key={chapter.id}>
              <div className="newbie__chapter-head">
                <h2 className="newbie__chapter-title">{chapter.title}</h2>
                <p className="newbie__chapter-sub">{chapter.subtitle}</p>
              </div>

              <div
                className={
                  chapter.id === 'finale' ? 'newbie-grid newbie-grid--finale' : 'newbie-grid'
                }
              >
                {lessons.map((lesson) => {
                  const isDone = completed.has(lesson.id);
                  const unlocked = isNewbieLessonUnlocked(lesson.id, completed);
                  const isCurrent = lesson.id === currentId;
                  const best = progress.bestAccuracy[String(lesson.id)];
                  const classes = ['newbie-level'];
                  if (isDone) classes.push('newbie-level--done');
                  if (!unlocked) classes.push('newbie-level--locked');
                  if (isCurrent) classes.push('newbie-level--current');
                  if (lesson.chapter === 'finale') classes.push('newbie-level--finale');

                  return (
                    <button
                      type="button"
                      className={classes.join(' ')}
                      key={lesson.id}
                      ref={isCurrent ? currentCardRef : undefined}
                      disabled={!unlocked}
                      aria-label={`${lesson.title}，${
                        isDone ? '已通过' : unlocked ? '可开始' : '未解锁'
                      }`}
                      onClick={() => {
                        openLesson(lesson.id);
                      }}
                    >
                      <span className="newbie-level__top">
                        <span className="newbie-level__num">
                          {String(lesson.id).padStart(2, '0')}
                        </span>
                        {isDone ? (
                          <span className="newbie-level__check" aria-hidden="true">
                            <svg viewBox="0 0 24 24" focusable="false">
                              <path d="M5 12.5l4.5 4.5L19 7" />
                            </svg>
                          </span>
                        ) : null}
                      </span>

                      {lesson.chapter === 'finale' ? (
                        <span className="newbie-level__keys newbie-level__keys--finale">
                          A–Z
                        </span>
                      ) : (
                        <span className="newbie-level__keys">
                          <span className="newbie-level__key">
                            {lesson.leftKey === null ? '' : keyLabel(lesson.leftKey)}
                          </span>
                          <span className="newbie-level__slash">·</span>
                          <span className="newbie-level__key">
                            {lesson.rightKey === null ? '' : keyLabel(lesson.rightKey)}
                          </span>
                        </span>
                      )}

                      <span className="newbie-level__title">{shortTitle(lesson)}</span>
                      <span className="newbie-level__meta">{fingerHint(lesson)}</span>

                      <span className="newbie-level__state">
                        {isDone
                          ? best === undefined
                            ? '已通过'
                            : `最佳 ${Math.round(best)}%`
                          : !unlocked
                            ? '未解锁'
                            : isCurrent
                              ? '从这里开始'
                              : '开始'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <ConfirmDialog
        open={skipOpen}
        title="跳过新手村？"
        confirmLabel="跳过并返回关卡"
        onCancel={() => {
          setSkipOpen(false);
        }}
        onConfirm={confirmSkip}
      >
        <p>
          已完成 <b>{completed.size}</b> / {NEWBIE_LESSON_COUNT} 关。进度会保留，之后还能回来继续。
        </p>
        <p>关卡页的新手村卡会盖上「已通过」章。</p>
      </ConfirmDialog>
    </section>
  );
}

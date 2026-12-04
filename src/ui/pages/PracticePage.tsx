import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import { createPortal } from 'react-dom';

import { computeMetrics } from '../../core/metrics';
import { LEVEL_COUNT } from '../../core/levels';
import { computeRating } from '../../core/rating';
import CrossfadeImage from '../components/CrossfadeImage';
import { BackIcon } from '../components/PracticeIcons';
import PracticeToolbar from '../components/PracticeToolbar';
import ResultOverlay from '../components/ResultOverlay';
import SpeedChart from '../components/SpeedChart';
import TypingArea from '../components/TypingArea';
import {
  HALF_CHARACTERS,
  pickRandom,
  type HalfCharacter,
} from '../characters';
import { navigate } from '../router';
import { usePracticeStore } from '../state/practice-store';

/**
 * 打字页:只留大语料、四项指标、折线,以及右上角三个工具。
 *
 * M1.1 去掉了档位、说明文字、页脚、进度条和连击标签。
 * 一局的来源(关卡 / 无尽)在 store 里,由首页/关卡页设置。
 */
export default function PracticePage(): ReactElement {
  const config = usePracticeStore((state) => state.config);
  const engine = usePracticeStore((state) => state.engine);
  const sessionId = usePracticeStore((state) => state.sessionId);
  const target = usePracticeStore((state) => state.target);
  const targetTitle = usePracticeStore((state) => state.targetTitle);
  const run = usePracticeStore((state) => state.run);
  const resultVisible = usePracticeStore((state) => state.resultVisible);
  const companionVisible = usePracticeStore((state) => state.companionVisible);
  const toast = usePracticeStore((state) => state.toast);
  const toastNonce = usePracticeStore((state) => state.toastNonce);

  const restart = usePracticeStore((state) => state.restart);
  const startLevel = usePracticeStore((state) => state.startLevel);
  const nextEndless = usePracticeStore((state) => state.nextEndless);
  const tick = usePracticeStore((state) => state.tick);
  const pause = usePracticeStore((state) => state.pause);
  const setStrict = usePracticeStore((state) => state.setStrict);
  const toggleCompanion = usePracticeStore((state) => state.toggleCompanion);
  const recordLevelStars = usePracticeStore((state) => state.recordLevelStars);
  const dismissResult = usePracticeStore((state) => state.dismissResult);

  const [practiceCompanion, setPracticeCompanion] = useState<HalfCharacter>(() =>
    pickRandom(HALF_CHARACTERS),
  );

  // 每开一局随机换一个半身角色
  useEffect(() => {
    setPracticeCompanion((current) => pickRandom(HALF_CHARACTERS, current));
  }, [sessionId]);

  const frameRef = useRef<HTMLDivElement>(null);
  const focusTyping = useCallback((): void => {
    frameRef.current?.focus({ preventScroll: true });
  }, []);

  const levelIndex = run.kind === 'level' ? run.level.id : null;
  const metrics = useMemo(() => computeMetrics(engine), [engine]);
  const rating = useMemo(
    () =>
      computeRating({
        speed: metrics.netWpm,
        accuracy: metrics.accuracy,
        durationMs: metrics.durationMs,
        levelIndex,
      }),
    [metrics.netWpm, metrics.accuracy, metrics.durationMs, levelIndex],
  );

  const paused = engine.pausedAt !== null;
  const finished = engine.endedAt !== null;

  // 100ms 心跳:刷新实时用时、触发 10 秒空闲暂停
  useEffect(() => {
    const timer = window.setInterval(() => {
      tick(performance.now());
    }, 100);
    return () => {
      window.clearInterval(timer);
    };
  }, [tick]);

  // 打开页面就聚焦打字区;离开页面时自动暂停
  useEffect(() => {
    focusTyping();
  }, [focusTyping]);

  useEffect(() => {
    return () => {
      pause(performance.now(), 'manual');
    };
  }, [pause]);

  // 切走标签页/窗口也暂停,别把看不见的时间算进成绩
  useEffect(() => {
    const handleVisibility = (): void => {
      if (document.hidden) pause(performance.now(), 'manual');
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [pause]);

  // 本局结束且拿到星级时,记进本次会话的关卡星图(不落盘)
  useEffect(() => {
    if (!resultVisible || run.kind !== 'level' || rating.stars === null) return;
    recordLevelStars(run.level.id, rating.stars);
  }, [resultVisible, run, rating.stars, recordLevelStars]);

  // 全局键盘:引擎只收规范化事件,不碰 DOM Event
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      const store = usePracticeStore.getState();

      if (store.resultVisible) {
        if (event.key === 'Escape') {
          event.preventDefault();
          store.dismissResult();
          navigate('/levels');
        }
        return;
      }

      const targetElement = event.target;
      if (
        targetElement instanceof HTMLElement &&
        targetElement.closest('input, textarea, select, button, a, [contenteditable="true"]')
      ) {
        return;
      }

      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.isComposing) return;

      if (event.key === 'Tab' && !event.shiftKey) {
        event.preventDefault();
        store.restart(performance.now());
        focusTyping();
        return;
      }

      if (event.key === 'Backspace') {
        event.preventDefault();
        store.dispatch({ type: 'backspace', t: performance.now() });
        return;
      }

      if (event.key.length === 1) {
        event.preventDefault();
        store.dispatch({ type: 'char', ch: event.key, t: performance.now() });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [focusTyping]);

  // 连击每满 25 次,让 WPM 卡片闪一次(不循环);不再显示连击文字
  const milestone = Math.floor(engine.consecutiveCorrect / 25);
  const previousMilestone = useRef(0);
  const [pulse, setPulse] = useState(0);
  useEffect(() => {
    if (milestone > previousMilestone.current && milestone > 0) {
      setPulse((value) => value + 1);
    }
    previousMilestone.current = milestone;
  }, [milestone]);

  const handleRestart = useCallback((): void => {
    restart(performance.now());
    focusTyping();
  }, [restart, focusTyping]);

  const handleToggleStrict = useCallback((): void => {
    setStrict(!config.strict);
    focusTyping();
  }, [setStrict, config.strict, focusTyping]);

  const handleToggleCompanion = useCallback((): void => {
    toggleCompanion();
    focusTyping();
  }, [toggleCompanion, focusTyping]);

  const handleChangeCompanion = useCallback((): void => {
    setPracticeCompanion((current) => pickRandom(HALF_CHARACTERS, current));
    focusTyping();
  }, [focusTyping]);

  const handleOpenSettings = useCallback((): void => {
    pause(performance.now(), 'manual');
    navigate('/settings');
  }, [pause]);

  const handleCloseResult = useCallback((): void => {
    dismissResult();
    navigate('/levels');
  }, [dismissResult]);

  const handleSecondary = useCallback((): void => {
    if (run.kind === 'level') {
      if (run.level.id < LEVEL_COUNT) {
        startLevel(run.level.id + 1);
        focusTyping();
        return;
      }
      dismissResult();
      navigate('/levels');
      return;
    }
    nextEndless();
    focusTyping();
  }, [run, startLevel, dismissResult, nextEndless, focusTyping]);

  const isLevel = run.kind === 'level';

  return (
    <section className="practice-screen">
      <header className="practice-top">
        <div className="practice-top__left">
          <button
            type="button"
            className="icon-button"
            aria-label="返回闯关页"
            title="返回闯关页"
            onClick={() => {
              navigate('/levels');
            }}
          >
            <BackIcon />
          </button>

          <div className="practice-top__heading">
            <span className="practice-top__eyebrow">{isLevel ? '闯关模式' : '自由练习'}</span>
            <span className="practice-top__title">{targetTitle}</span>
          </div>

          <span
            className={paused && !finished ? 'practice-top__paused is-visible' : 'practice-top__paused'}
            aria-hidden={!paused || finished}
          >
            已暂停
          </span>
        </div>

        <PracticeToolbar
          strict={config.strict}
          companionVisible={companionVisible}
          onRestart={handleRestart}
          onToggleStrict={handleToggleStrict}
          onToggleCompanion={handleToggleCompanion}
          onOpenSettings={handleOpenSettings}
        />
      </header>

      <div className="stats" aria-label="实时指标">
        <div className="stat">
          <span className="stat__label">净 WPM</span>
          <span className="stat__value" data-testid="stat-wpm">
            {Math.round(metrics.netWpm)}
          </span>
          {pulse > 0 ? <span className="stat__flash" key={pulse} aria-hidden="true" /> : null}
        </div>
        <div className="stat">
          <span className="stat__label">准确率</span>
          <span className="stat__value" data-testid="stat-accuracy">
            {Math.round(metrics.accuracy)}%
          </span>
        </div>
        <div className="stat">
          <span className="stat__label">一致性</span>
          <span className="stat__value" data-testid="stat-consistency">
            {metrics.consistency === null ? '—' : Math.round(metrics.consistency)}
          </span>
        </div>
        <div className="stat">
          <span className="stat__label">每秒击键 KPS</span>
          <span className="stat__value" data-testid="stat-kps">
            {metrics.kps.toFixed(1)}
          </span>
        </div>
      </div>

      <TypingArea
        target={target}
        status={engine.status}
        cursor={engine.cursor}
        sessionId={sessionId}
        paused={paused}
        finished={finished}
        frameRef={frameRef}
      />

      <SpeedChart samples={engine.samples} />

      {companionVisible ? (
        <button
          type="button"
          className="practice-companion"
          style={{ aspectRatio: practiceCompanion.aspect }}
          onClick={handleChangeCompanion}
          aria-label="换一个角色形象"
          title="主人，讨厌~"
        >
          <CrossfadeImage src={practiceCompanion.src} alt="" />
        </button>
      ) : null}

      {createPortal(
        <div
          className={toast === null ? 'toast' : 'toast is-visible'}
          role="status"
          aria-live="polite"
        >
          <span className="toast__text" key={toastNonce}>
            {toast ?? ''}
          </span>
        </div>,
        document.body,
      )}

      <ResultOverlay
        visible={resultVisible}
        modeLabel={targetTitle}
        secondaryLabel={isLevel ? (run.level.id < LEVEL_COUNT ? '下一关' : '返回闯关页') : '换一组'}
        metrics={metrics}
        rating={rating}
        onRestart={handleRestart}
        onNext={handleSecondary}
        onClose={handleCloseResult}
      />
    </section>
  );
}

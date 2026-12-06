import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import { createPortal } from 'react-dom';

import { buildChinesePinyinLookup, drillTextsFor } from '../../content';
import { detectReversal, type DrillSuggestion } from '../../core/drills';
import { sessionBucketKey, summarizePersonalBest } from '../../core/history';
import { computeMetrics } from '../../core/metrics';
import { LEVEL_COUNT } from '../../core/levels';
import { computeRating } from '../../core/rating';
import { splitChars } from '../../core/text';
import { isHanChar } from '../../core/zh';
import BackButton from '../components/BackButton';
import CrossfadeImage from '../components/CrossfadeImage';
import PetSpeech from '../components/PetSpeech';
import PracticeToolbar from '../components/PracticeToolbar';
import ResultOverlay from '../components/ResultOverlay';
import SpeedChart from '../components/SpeedChart';
import TypingArea from '../components/TypingArea';
import {
  HALF_CHARACTERS,
  pickRandom,
  type HalfCharacter,
} from '../characters';
import { COMBO_LINES, ERROR_LINES, GREET_LINES, RECORD_LINES, pickLine } from '../pet-lines';
import { writeNewbieDone } from '../../storage/prefs';
import { listSessions } from '../../storage/sessions';
import { navigate } from '../router';
import { usePracticeStore } from '../state/practice-store';

/**
 * 打字页:只留大语料、四项指标、折线,以及右上角工具。
 *
 * M3 起中文在同一页完成:Ime 适配层负责把系统输入法的上屏文本交给引擎;
 * 拼音模式用英文键盘逐字母比对。模式与输入环境不符时只提示、不记分。
 */

/** 汉字模式下可接受的 ASCII 字符(标点、空格、换行由引擎的等价判断处理) */
const ASCII_PRINTABLE = /^[\x20-\x7e]$/;

/** 打反检测用的语料注音表;只读,模块加载时建一次 */
const ZH_PINYIN_LOOKUP = buildChinesePinyinLookup();

/** 连击里程碑;每达到一档说一句 */
const COMBO_MILESTONES = [10, 25, 50, 100, 200, 400] as const;

/** 当前这一局对应的 PB 桶;新手村不入库 */
function runBucketKey(run: PracticePageRun): string | null {
  if (run.kind === 'level') {
    return sessionBucketKey({
      runKind: 'level',
      language: run.level.language,
      levelId: run.level.id,
    });
  }
  if (run.kind === 'custom') {
    return sessionBucketKey({
      runKind: 'custom',
      language: run.language,
      contentId: run.contentId,
    });
  }
  if (run.kind === 'drill') {
    return sessionBucketKey({
      runKind: 'drill',
      language: run.language,
      drillId: run.groupId,
    });
  }
  return null;
}

type PracticePageRun = ReturnType<typeof usePracticeStore.getState>['run'];

export default function PracticePage(): ReactElement {
  const config = usePracticeStore((state) => state.config);
  const engine = usePracticeStore((state) => state.engine);
  const sessionId = usePracticeStore((state) => state.sessionId);
  const target = usePracticeStore((state) => state.target);
  const displayTarget = usePracticeStore((state) => state.displayTarget);
  const targetTitle = usePracticeStore((state) => state.targetTitle);
  const run = usePracticeStore((state) => state.run);
  const language = usePracticeStore((state) => state.language);
  const zhMode = usePracticeStore((state) => state.zhMode);
  const zh = usePracticeStore((state) => state.zh);
  const units = usePracticeStore((state) => state.units);
  const resultVisible = usePracticeStore((state) => state.resultVisible);
  const companionVisible = usePracticeStore((state) => state.companionVisible);
  const toast = usePracticeStore((state) => state.toast);
  const toastNonce = usePracticeStore((state) => state.toastNonce);
  const imeNotice = usePracticeStore((state) => state.imeNotice);

  const restart = usePracticeStore((state) => state.restart);
  const startLevel = usePracticeStore((state) => state.startLevel);
  const startDrill = usePracticeStore((state) => state.startDrill);
  const tick = usePracticeStore((state) => state.tick);
  const pause = usePracticeStore((state) => state.pause);
  const setStrict = usePracticeStore((state) => state.setStrict);
  const setZhMode = usePracticeStore((state) => state.setZhMode);
  const toggleCompanion = usePracticeStore((state) => state.toggleCompanion);
  const recordLevelStars = usePracticeStore((state) => state.recordLevelStars);
  const dismissResult = usePracticeStore((state) => state.dismissResult);

  const [practiceCompanion, setPracticeCompanion] = useState<HalfCharacter>(() =>
    pickRandom(HALF_CHARACTERS),
  );
  const [bestWpm, setBestWpm] = useState<number | null>(null);
  const [petLine, setPetLine] = useState<string | null>(null);
  const petTimer = useRef<number | null>(null);
  const lastPetLine = useRef<string>('');
  const comboIndex = useRef(0);
  const recordShown = useRef(false);
  const lastErrorAt = useRef(0);
  const bucketKey = useMemo(() => runBucketKey(run), [run]);

  const showPetLine = useCallback((pool: readonly string[]): void => {
    const text = pickLine(pool, lastPetLine.current);
    lastPetLine.current = text;
    setPetLine(text);
    if (petTimer.current !== null) window.clearTimeout(petTimer.current);
    petTimer.current = window.setTimeout(() => {
      setPetLine(null);
      petTimer.current = null;
    }, 4_500);
  }, []);

  // 每开一局随机换一个半身角色
  useEffect(() => {
    setPracticeCompanion((current) => pickRandom(HALF_CHARACTERS, current));
  }, [sessionId]);

  // 换局:重置连击 / 破纪录 / 错误冷却,并打一声招呼
  useEffect(() => {
    comboIndex.current = 0;
    recordShown.current = false;
    lastErrorAt.current = 0;
    setBestWpm(null);
    setPetLine(null);
    const greeting = window.setTimeout(() => {
      showPetLine(GREET_LINES);
    }, 900);
    return () => {
      window.clearTimeout(greeting);
    };
  }, [sessionId, showPetLine]);

  // 读取当前桶的历史最快净速度,用于「破纪录」提示
  useEffect(() => {
    if (bucketKey === null) {
      setBestWpm(null);
      return undefined;
    }
    let cancelled = false;
    void listSessions()
      .then((all) => {
        if (cancelled) return;
        const best = summarizePersonalBest(
          all.filter((item) => sessionBucketKey(item) === bucketKey),
        );
        setBestWpm(best?.bestWpm ?? null);
      })
      .catch((error: unknown) => {
        console.error('读取 PB 失败', error);
      });
    return () => {
      cancelled = true;
    };
  }, [bucketKey]);

  const frameRef = useRef<HTMLDivElement>(null);
  const imeInputRef = useRef<HTMLTextAreaElement>(null);
  const focusTyping = useCallback((): void => {
    if (language === 'zh') {
      imeInputRef.current?.focus({ preventScroll: true });
    } else {
      frameRef.current?.focus({ preventScroll: true });
    }
  }, [language]);

  const levelIndex = run.kind === 'level' ? run.level.id : null;
  const metrics = useMemo(
    () =>
      computeMetrics(engine, {
        language,
        units: language === 'zh' ? units : undefined,
      }),
    [engine, language, units],
  );
  const rating = useMemo(
    () =>
      computeRating({
        speed: metrics.netWpm,
        accuracy: metrics.accuracy,
        durationMs: metrics.durationMs,
        levelIndex,
        strictness: config.strictness,
      }),
    [metrics.netWpm, metrics.accuracy, metrics.durationMs, levelIndex, config.strictness],
  );

  /** 末尾连续错误的次数;用来触发「连续错误」反应 */
  const trailingErrors = useMemo(() => {
    let count = 0;
    for (let index = engine.keystrokes.length - 1; index >= 0; index -= 1) {
      if (engine.keystrokes[index]?.correct === true) break;
      count += 1;
    }
    return count;
  }, [engine.keystrokes]);

  // 连击里程碑
  useEffect(() => {
    if (resultVisible || engine.endedAt !== null) return;
    while (
      comboIndex.current < COMBO_MILESTONES.length &&
      engine.consecutiveCorrect >= (COMBO_MILESTONES[comboIndex.current] ?? Infinity)
    ) {
      comboIndex.current += 1;
      showPetLine(COMBO_LINES);
    }
  }, [engine.consecutiveCorrect, engine.endedAt, resultVisible, showPetLine]);

  // 连续错误:3 个以上,且 10 秒内不重复
  useEffect(() => {
    if (resultVisible || engine.endedAt !== null || trailingErrors < 3) return;
    const now = performance.now();
    if (now - lastErrorAt.current < 10_000) return;
    lastErrorAt.current = now;
    showPetLine(ERROR_LINES);
  }, [trailingErrors, engine.endedAt, resultVisible, showPetLine]);

  // 破纪录:本局实时净速度超过该桶历史最快
  useEffect(() => {
    if (
      resultVisible ||
      engine.endedAt !== null ||
      recordShown.current ||
      bestWpm === null ||
      metrics.durationMs < 8_000
    ) {
      return;
    }
    if (metrics.netWpm > bestWpm + 1) {
      recordShown.current = true;
      showPetLine(RECORD_LINES);
    }
  }, [
    metrics.netWpm,
    metrics.durationMs,
    bestWpm,
    engine.endedAt,
    resultVisible,
    showPetLine,
  ]);

  // 长时间停在一局里偶尔说一句,避免一直沉默
  useEffect(() => {
    if (resultVisible) return undefined;
    const timer = window.setInterval(() => {
      const state = usePracticeStore.getState();
      if (state.engine.startedAt !== null && state.engine.endedAt === null) {
        showPetLine(GREET_LINES);
      }
    }, 75_000);
    return () => {
      window.clearInterval(timer);
    };
  }, [resultVisible, showPetLine]);

  // 结算层打开时收起宠物气泡,避免和结算气泡打架
  useEffect(() => {
    if (!resultVisible) return;
    setPetLine(null);
    if (petTimer.current !== null) {
      window.clearTimeout(petTimer.current);
      petTimer.current = null;
    }
  }, [resultVisible]);

  // 卸载时清掉气泡定时器
  useEffect(
    () => () => {
      if (petTimer.current !== null) window.clearTimeout(petTimer.current);
    },
    [],
  );

  /**
   * 打反检测(§10.3):只在结算时算一次。
   * 专项 / 新手村不重复提示;关闭检测时不计算;中文汉字模式依赖预注音推断。
   */
  const suggestion = useMemo<DrillSuggestion | null>(() => {
    if (!resultVisible || !config.detectReversal) return null;
    if (run.kind === 'drill' || run.kind === 'newbie') return null;

    return detectReversal({
      language,
      ...(language === 'zh' ? { zhMode } : {}),
      target,
      keystrokes: engine.keystrokes,
      ...(language === 'zh' && zhMode === 'hanzi'
        ? {
            targetPinyin: zh?.pinyin,
            pinyinOfChar: (char: string): string | null =>
              ZH_PINYIN_LOOKUP.get(char) ?? null,
          }
        : {}),
      ...(language === 'zh' && zhMode === 'pinyin' ? { units } : {}),
      enabled: config.detectReversal,
    });
  }, [
    resultVisible,
    config.detectReversal,
    run.kind,
    language,
    zhMode,
    target,
    engine.keystrokes,
    zh,
    units,
  ]);

  const paused = engine.pausedAt !== null;
  const finished = engine.endedAt !== null;
  const speedLabel = language === 'zh' ? '字/分' : '净 WPM';
  const speedUnit = language === 'zh' ? '字/分' : 'WPM';

  // 100ms 心跳:刷新实时用时、触发 10 秒空闲暂停
  useEffect(() => {
    const timer = window.setInterval(() => {
      tick(performance.now());
    }, 100);
    return () => {
      window.clearInterval(timer);
    };
  }, [tick]);

  // 打开页面就聚焦输入区;离开页面时自动暂停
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
    recordLevelStars(run.level.language, run.level.id, rating.stars);
  }, [resultVisible, run, rating.stars, recordLevelStars]);

  // 新手村完成即盖章；跳过也走同一个标记
  useEffect(() => {
    if (resultVisible && run.kind === 'newbie') {
      writeNewbieDone();
    }
  }, [resultVisible, run.kind]);

  /**
   * 汉字模式下的上屏提交。纯英文说明输入法没开,只提示、不记分(§7.3)。
   */
  const handleImeCommit = useCallback(
    (text: string): void => {
      const store = usePracticeStore.getState();
      if (store.language !== 'zh') return;

      if (store.zhMode === 'pinyin') {
        store.notifyImeMismatch('need-english', performance.now());
        return;
      }

      if (/[A-Za-z0-9]/.test(text) && !/[一-鿿]/.test(text)) {
        store.notifyImeMismatch('need-ime', performance.now());
        return;
      }

      store.clearImeNotice();
      store.dispatch({ type: 'commit', text, t: performance.now() });
    },
    [],
  );

  const handleImeCompositionStart = useCallback((): void => {
    const store = usePracticeStore.getState();
    if (store.language !== 'zh') return;
    // 拼音模式应该用英文键盘;检测到 composition 就暂停记分并提示
    if (store.zhMode === 'pinyin') {
      store.notifyImeMismatch('need-english', performance.now());
    }
  }, []);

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
      if (targetElement instanceof HTMLElement) {
        // 隐藏的输入法输入框由本页接管;其他表单控件/按钮保持原生行为
        const imeInput = targetElement.closest('[data-ime-input="true"]');
        if (
          imeInput === null &&
          targetElement.closest('input, textarea, select, button, a, [contenteditable="true"]')
        ) {
          return;
        }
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

      const state = usePracticeStore.getState();
      const expected = splitChars(state.target)[state.engine.cursor] ?? '';

      if (event.key === 'Enter') {
        if (expected === '\n') {
          event.preventDefault();
          store.clearImeNotice();
          store.dispatch({ type: 'char', ch: '\n', t: performance.now() });
        }
        return;
      }

      if (event.key.length !== 1) return;

      if (state.language === 'zh' && state.zhMode === 'hanzi') {
        // 目标位置是汉字却收到半角字符:输入法没开,不记分
        if (isHanChar(expected) && ASCII_PRINTABLE.test(event.key)) {
          event.preventDefault();
          store.notifyImeMismatch('need-ime', performance.now());
          return;
        }
      }

      event.preventDefault();
      store.clearImeNotice();
      const ch =
        state.language === 'zh' && state.zhMode === 'pinyin'
          ? event.key.toLowerCase()
          : event.key;
      store.dispatch({ type: 'char', ch, t: performance.now() });
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [focusTyping]);

  // 连击每满 25 次,让速度卡片闪一次(不循环);不再显示连击文字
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
    if (run.kind === 'custom') navigate('/custom');
    else if (run.kind === 'drill') navigate('/drills');
    else navigate('/levels');
  }, [dismissResult, run.kind]);

  const handleSkipNewbie = useCallback((): void => {
    writeNewbieDone();
    dismissResult();
    navigate('/levels');
  }, [dismissResult]);

  const handleOpenSuggestedDrill = useCallback((): void => {
    if (suggestion === null) return;

    const text = drillTextsFor(suggestion.group.id)[0];
    if (text === undefined) return;

    dismissResult();
    startDrill(text.id);
    focusTyping();
  }, [suggestion, dismissResult, startDrill, focusTyping]);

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

    if (run.kind === 'newbie') {
      writeNewbieDone();
      dismissResult();
      navigate('/levels');
      return;
    }

    if (run.kind === 'drill') {
      dismissResult();
      navigate('/drills');
      return;
    }

    // 自定义文本没有「下一组」,主按钮重开同一篇,次按钮回文本页
    dismissResult();
    navigate('/custom');
  }, [run, startLevel, dismissResult]);

  const handleSwitchMode = useCallback(
    (mode: 'hanzi' | 'pinyin'): void => {
      setZhMode(mode);
      // 切换后焦点要落到新的输入元素上(汉字模式用隐藏 textarea)
      window.setTimeout(() => {
        const store = usePracticeStore.getState();
        if (store.language === 'zh') {
          if (store.zhMode === 'hanzi') imeInputRef.current?.focus({ preventScroll: true });
          else frameRef.current?.focus({ preventScroll: true });
        }
      }, 0);
    },
    [setZhMode],
  );

  const handleTogglePinyin = useCallback((): void => {
    handleSwitchMode(zhMode === 'pinyin' ? 'hanzi' : 'pinyin');
  }, [handleSwitchMode, zhMode]);

  const isLevel = run.kind === 'level';
  const isNewbie = run.kind === 'newbie';

  return (
    <section className="practice-screen">
      <header className="practice-top">
        <div className="practice-top__left">
          <BackButton
            label={
              run.kind === 'custom'
                ? '返回自定义文本'
                : run.kind === 'drill'
                  ? '返回专项练习'
                  : '返回关卡'
            }
            onClick={() => {
              if (run.kind === 'custom') navigate('/custom');
              else if (run.kind === 'drill') navigate('/drills');
              else navigate('/levels');
            }}
          />

          <div className="practice-top__heading">
            {isNewbie ? null : (
              <span className="practice-top__eyebrow">
                {run.kind === 'level'
                  ? `闯关模式 · 第 ${run.level.id} 关`
                  : run.kind === 'custom'
                    ? '自定义'
                    : run.kind === 'drill'
                      ? '专项练习'
                      : '自由练习'}
              </span>
            )}
            <span className="practice-top__title">{targetTitle}</span>
          </div>

          {isNewbie ? (
            <button type="button" className="practice-skip" onClick={handleSkipNewbie}>
              跳过
            </button>
          ) : null}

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
          pinyinMode={language === 'zh' && zh !== null ? zhMode : undefined}
          onRestart={handleRestart}
          onToggleStrict={handleToggleStrict}
          onToggleCompanion={handleToggleCompanion}
          onOpenSettings={handleOpenSettings}
          onTogglePinyin={language === 'zh' && zh !== null ? handleTogglePinyin : undefined}
        />
      </header>

      {imeNotice !== null ? (
        <div
          className={`ime-banner ime-banner--${imeNotice.kind}`}
          role="status"
          aria-live="polite"
        >
          <span className="ime-banner__dot" aria-hidden="true" />
          <span>{imeNotice.text}</span>
        </div>
      ) : null}

      <div className="stats" aria-label="实时指标">
        <div className="stat">
          <span className="stat__label">{speedLabel}</span>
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
        displayTarget={displayTarget}
        status={engine.status}
        cursor={engine.cursor}
        sessionId={sessionId}
        paused={paused}
        finished={finished}
        frameRef={frameRef}
        language={language}
        zhMode={zhMode}
        zh={zh}
        imeInputRef={imeInputRef}
        onImeCommit={handleImeCommit}
        onImeCompositionStart={handleImeCompositionStart}
        onRequestFocus={focusTyping}
      />

      <SpeedChart samples={engine.samples} unit={speedUnit} />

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

      <PetSpeech text={petLine ?? ''} open={petLine !== null} variant="practice" />

      <ResultOverlay
        visible={resultVisible}
        modeLabel={targetTitle}
        secondaryLabel={
          isLevel
            ? run.level.id < LEVEL_COUNT
              ? '下一关'
              : '返回闯关页'
            : '完成'
        }
        metrics={metrics}
        rating={rating}
        speedLabel={speedLabel}
        closeLabel={
          run.kind === 'custom'
            ? '返回自定义文本'
            : run.kind === 'newbie'
              ? '返回关卡'
              : run.kind === 'drill'
                ? '返回专项练习'
                : '返回闯关页'
        }
        suggestion={suggestion}
        onOpenSuggestion={
          suggestion === null ? undefined : handleOpenSuggestedDrill
        }
        onRestart={handleRestart}
        onNext={handleSecondary}
        onClose={handleCloseResult}
        showSecondary={run.kind !== 'level' || rating.stars !== null}
      />
    </section>
  );
}

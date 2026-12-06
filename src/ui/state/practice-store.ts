import { create } from 'zustand';

import { getDrillText } from '../../content';
import { getLevel } from '../../content/levels';
import { getDrillGroup } from '../../core/drills';
import {
  activeElapsedMs,
  applyEvent,
  createEngine,
  isRunning,
  setStrict as withStrict,
} from '../../core/engine';
import { NEWBIE_TEXT } from '../../core/levels';
import { computeMetrics } from '../../core/metrics';
import { computeRating } from '../../core/rating';
import { buildSession } from '../../core/session';
import {
  annotateChinese,
  buildHanziUnits,
  buildZhTarget,
  convertZhEngine,
  isChinesePunctuationEquivalent,
} from '../../core/zh';
import type {
  AnnotatedChinese,
  EngineState,
  InputEvent,
  Language,
  PauseReason,
  PracticeConfig,
  PracticeRun,
  StarRating,
  ZhMode,
  ZhRunTarget,
  ZhUnit,
} from '../../core/types';
import {
  readLanguage,
  readPracticeConfig,
  writeCurrentLevel,
  writeLanguage,
  writePracticeConfig,
} from '../../storage/prefs';
import { saveSession } from '../../storage/sessions';

/**
 * 练习状态。
 *
 * 一局的来源是「关卡」或「自定义文本」;M3 增加中文:同一份原文在
 * 汉字模式(输入法上屏)与拼音模式(英文键盘逐字母)下对应不同的引擎目标,
 * 两者都保留在 store 里,随时可切且不重置本局。
 * 状态留在 Zustand 里:去设置页会卸载 PracticePage,回来这一局不丢。
 * M2 起一局结束会自动存进 IndexedDB;关卡星级可从历史记录回填。
 */

interface BuiltRun {
  readonly run: PracticeRun;
  /** 引擎目标:汉字模式是原文,拼音模式是字母串 */
  readonly target: string;
  /** 展示用原文 */
  readonly displayTarget: string;
  readonly title: string;
  readonly engine: EngineState;
  readonly zh: AnnotatedChinese | null;
  readonly units: readonly ZhUnit[];
}

/** 模式与输入环境不符时的顶部提示 */
export interface ImeNotice {
  readonly kind: 'need-ime' | 'need-english';
  readonly text: string;
}

const IME_NOTICE_TEXT: Readonly<Record<ImeNotice['kind'], string>> = {
  'need-ime': '请切换到中文输入法（Win + 空格）后再输入',
  'need-english': '检测到输入法仍在中文状态，已暂停计时；请切换到英文键盘（Win + 空格）',
};

/** 一局的语言:关卡自身带语言,自定义文本单独记,新手村固定英文 */
function runLanguage(run: PracticeRun): Language {
  if (run.kind === 'level') return run.level.language;
  if (run.kind === 'newbie') return 'en';
  return run.language;
}

/** 按关卡 / 自定义文本生成一局 */
function createRun(run: PracticeRun, config: PracticeConfig, zhMode: ZhMode): BuiltRun {
  let target: string;
  let displayTarget: string;
  let title: string;
  let zh: AnnotatedChinese | null = null;
  let units: readonly ZhUnit[] = [];
  let built: ZhRunTarget | null = null;

  if (run.kind === 'level') {
    title = run.level.title;
    if (run.level.language === 'zh') {
      if (run.level.pinyin !== undefined) {
        zh = annotateChinese(run.level.text, run.level.pinyin);
        built = buildZhTarget(zh, zhMode);
        target = built.target;
        displayTarget = zh.text;
        units = built.units;
      } else {
        target = run.level.text;
        displayTarget = run.level.text;
        units = buildHanziUnits(run.level.text);
      }
    } else {
      target = run.level.text;
      displayTarget = run.level.text;
    }
  } else if (run.kind === 'custom') {
    // 自定义文本没有预注音：中文只按汉字计字，标点 / 空格不计
    title = '自定义文本';
    target = run.text;
    displayTarget = run.text;
    if (run.language === 'zh') {
      units = buildHanziUnits(run.text);
    }
  } else if (run.kind === 'drill') {
    // 专项：中文有预注音，和普通中文关一样支持汉字 / 拼音两种判分
    const group = getDrillGroup(run.groupId);
    title = group === undefined ? '专项练习' : `${group.label} 专项`;
    displayTarget = run.text;
    if (run.language === 'zh' && run.pinyin !== undefined) {
      zh = annotateChinese(run.text, run.pinyin);
      built = buildZhTarget(zh, zhMode);
      target = built.target;
      units = built.units;
    } else {
      target = run.text;
    }
  } else {
    // 新手村：中英入口共用同一篇英文范文，不记 Session、不进 PB
    title = '新手村';
    target = run.text;
    displayTarget = run.text;
  }

  const language = runLanguage(run);
  return {
    run,
    target,
    displayTarget,
    title,
    engine: createEngine(target, {
      strict: config.strict,
      limitMs: null,
      speedUnit: language === 'zh' ? 'cpm' : 'wpm',
      equivalent: language === 'zh' && zhMode === 'hanzi' ? isChinesePunctuationEquivalent : undefined,
    }),
    zh,
    units,
  };
}

function defaultRun(language: Language): PracticeRun {
  const level = getLevel(language, 1);
  if (!level) throw new Error(`关卡定义为空,检查 core/levels.ts (${language})`);
  return { kind: 'level', level };
}

interface PracticeStore {
  readonly config: PracticeConfig;
  /** 每重开一局 +1,用来重播文本淡入动画 */
  readonly sessionId: number;
  /** 全局练习语言;切换后关卡、语料、判分口径一起切 */
  readonly language: Language;
  /** 中文判分模式;英文局忽略 */
  readonly zhMode: ZhMode;
  readonly run: PracticeRun;
  readonly target: string;
  readonly displayTarget: string;
  readonly targetTitle: string;
  readonly engine: EngineState;
  readonly zh: AnnotatedChinese | null;
  readonly units: readonly ZhUnit[];
  readonly resultVisible: boolean;
  /** 打字页底部的半身角色是否显示;只存在于本次会话 */
  readonly companionVisible: boolean;
  /** 本次会话内拿到的关卡星级,按语言 × levelId 索引;M2 起会从历史回填 */
  readonly levelStars: Readonly<Record<Language, Readonly<Record<number, StarRating>>>>;
  readonly toast: string | null;
  readonly toastNonce: number;
  readonly imeNotice: ImeNotice | null;

  readonly setLanguage: (language: Language) => void;
  readonly setZhMode: (mode: ZhMode) => void;
  readonly startLevel: (levelId: number) => void;
  /** 用当前自定义文本开一局；contentId 用于当前文本 PB */
  readonly startCustom: (text: string, contentId: string) => void;
  /** 用一篇专项文本开一局；查不到文本时不动 */
  readonly startDrill: (textId: string) => void;
  /** 进入新手村：中英共用同一篇固定文本 */
  readonly startNewbie: () => void;
  /** 重开当前文本(同一段),Tab 与工具栏都用它 */
  readonly restart: (now: number) => void;
  readonly dispatch: (event: InputEvent) => void;
  readonly tick: (now: number) => void;
  readonly pause: (now: number, reason: PauseReason) => void;
  readonly setStrict: (strict: boolean) => void;
  /** 评级严格度 0-1;只影响之后结算的星级(§8.3) */
  readonly setStrictness: (strictness: number) => void;
  /** 打反检测开关;写入偏好,下一局起生效 */
  readonly setDetectReversal: (enabled: boolean) => void;
  /** 模式与输入环境不符:显示提示;拼音模式还会暂停计时 */
  readonly notifyImeMismatch: (kind: ImeNotice['kind'], now: number) => void;
  readonly clearImeNotice: () => void;
  readonly recordLevelStars: (language: Language, levelId: number, stars: StarRating) => void;
  /** 从历史记录回填某语言每关最高星级,不覆盖本次会话里更高的星 */
  readonly hydrateLevelStars: (
    language: Language,
    stars: Readonly<Record<number, StarRating>>,
  ) => void;
  /** 等本局存档落库;结果页打开前用它避免读到旧数据 */
  readonly awaitPendingSave: () => Promise<void>;
  readonly toggleCompanion: () => void;
  readonly dismissResult: () => void;
  readonly showToast: (message: string) => void;
}

let toastTimer: number | null = null;
/** 正在写入 IndexedDB 的那一局;结果页读历史前先等它 */
let pendingSave: Promise<void> | null = null;
/**
 * 本局第一个字符键按下的墙钟时间。
 * 引擎内部的 startedAt 是 performance.now,不能直接当历史记录时间。
 */
let runStartedAt: number | null = null;

/** 生成记录 id。浏览器支持 randomUUID 时优先用它 */
function createSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function clearToastLater(): void {
  if (toastTimer !== null) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    usePracticeStore.setState({ toast: null });
    toastTimer = null;
  }, 1_800);
}

const initialConfig = readPracticeConfig();
const initialLanguage = readLanguage();
const initialZhMode: ZhMode = 'hanzi';
const initialSession = createRun(defaultRun(initialLanguage), initialConfig, initialZhMode);

export const usePracticeStore = create<PracticeStore>((set, get) => {
  /**
   * 本局刚刚结束:计算指标与评级,组装 Session 并异步落库。
   * 保存失败只提示一次,不阻塞结算层;结果页读历史前会等这个 Promise。
   */
  const persistFinishedRun = (engine: EngineState): void => {
    const state = get();
    // 新手村是引导局，不写 Session、不进 PB / 星级 / 趋势
    if (state.run.kind === 'newbie') return;

    const language = runLanguage(state.run);
    const metrics = computeMetrics(engine, {
      language,
      units: language === 'zh' ? state.units : undefined,
    });
    const levelIndex = state.run.kind === 'level' ? state.run.level.id : null;
    const rating = computeRating({
      speed: metrics.netWpm,
      accuracy: metrics.accuracy,
      durationMs: metrics.durationMs,
      levelIndex,
      strictness: state.config.strictness,
    });

    const endedAt = Date.now();
    const startedAt = runStartedAt ?? endedAt - metrics.durationMs;

    // 过关后把「当前关卡」推进到下一关；没过关则停留在本关
    if (state.run.kind === 'level' && rating.stars !== null && rating.stars >= 1) {
      const next = getLevel(language, state.run.level.id + 1);
      if (next !== undefined) writeCurrentLevel(language, next.id);
    }

    const session = buildSession({
      id: createSessionId(),
      engine,
      metrics,
      rating,
      run: state.run,
      language,
      ...(language === 'zh' ? { zhMode: state.zhMode, units: state.units } : {}),
      startedAt,
      endedAt,
    });

    pendingSave = saveSession(session)
      .catch((error: unknown) => {
        console.error('保存练习记录失败', error);
        get().showToast('成绩保存失败，请检查浏览器存储权限');
      })
      .finally(() => {
        pendingSave = null;
      });
  };

  /** 写引擎状态,并在本局刚刚结束时打开结算层 + 存档 */
  const commitEngine = (engine: EngineState): void => {
    const state = get();
    if (engine === state.engine) {
      return;
    }
    const justFinished = state.engine.endedAt === null && engine.endedAt !== null;
    set(justFinished ? { engine, resultVisible: true } : { engine });

    if (justFinished) {
      persistFinishedRun(engine);
    }
  };

  /** 换一局:重置计时起点、结算层与输入提示 */
  const replaceRun = (built: BuiltRun): void => {
    runStartedAt = null;
    set({
      run: built.run,
      target: built.target,
      displayTarget: built.displayTarget,
      targetTitle: built.title,
      engine: built.engine,
      zh: built.zh,
      units: built.units,
      sessionId: get().sessionId + 1,
      resultVisible: false,
      imeNotice: null,
      // 每开一局默认显示底部角色；避免上一局手动隐藏后新一局也看不到
      companionVisible: true,
    });
  };

  return {
    config: initialConfig,
    sessionId: 1,
    language: initialLanguage,
    zhMode: initialZhMode,
    run: initialSession.run,
    target: initialSession.target,
    displayTarget: initialSession.displayTarget,
    targetTitle: initialSession.title,
    engine: initialSession.engine,
    zh: initialSession.zh,
    units: initialSession.units,
    resultVisible: false,
    companionVisible: true,
    levelStars: { en: {}, zh: {} },
    toast: null,
    toastNonce: 0,
    imeNotice: null,

    setLanguage: (language) => {
      if (get().language === language) return;
      writeLanguage(language);
      set({ language, zhMode: language === 'zh' ? get().zhMode : 'hanzi' });
      replaceRun(createRun(defaultRun(language), get().config, get().zhMode));
    },

    setZhMode: (mode) => {
      const state = get();
      if (state.language !== 'zh' || state.zhMode === mode) return;

      if (state.zh === null) {
        set({ zhMode: mode });
        return;
      }

      const built = buildZhTarget(state.zh, mode);
      // 练习进行中切换:保留计时与已完成进度(§7.2「不重置本局」)
      const nextEngine =
        state.engine.startedAt !== null && state.engine.endedAt === null
          ? convertZhEngine(state.engine, state.zh, state.zhMode, mode)
          : createEngine(built.target, {
              strict: state.config.strict,
              limitMs: null,
              speedUnit: 'cpm',
              equivalent: mode === 'hanzi' ? isChinesePunctuationEquivalent : undefined,
            });

      set({
        zhMode: mode,
        target: built.target,
        units: built.units,
        engine: nextEngine,
        imeNotice: null,
        resultVisible: false,
      });
    },

    startLevel: (levelId) => {
      const state = get();
      const level = getLevel(state.language, levelId);
      if (!level) return;
      writeCurrentLevel(state.language, level.id);
      replaceRun(createRun({ kind: 'level', level }, state.config, state.zhMode));
    },

    startCustom: (text, contentId) => {
      const state = get();
      replaceRun(
        createRun(
          { kind: 'custom', language: state.language, text, contentId },
          state.config,
          state.zhMode,
        ),
      );
    },

    startDrill: (textId) => {
      const state = get();
      const text = getDrillText(textId);
      if (text === undefined) return;

      replaceRun(
        createRun(
          {
            kind: 'drill',
            language: text.language,
            groupId: text.groupId,
            textId: text.id,
            text: text.text,
            ...(text.pinyin === undefined ? {} : { pinyin: text.pinyin }),
          },
          state.config,
          state.zhMode,
        ),
      );
    },

    startNewbie: () => {
      const state = get();
      replaceRun(
        createRun({ kind: 'newbie', text: NEWBIE_TEXT }, state.config, state.zhMode),
      );
    },

    restart: (now) => {
      const state = get();
      const duration = activeElapsedMs(state.engine, now);
      const language = runLanguage(state.run);
      const engine = createEngine(state.target, {
        strict: state.config.strict,
        limitMs: null,
        speedUnit: language === 'zh' ? 'cpm' : 'wpm',
        equivalent:
          language === 'zh' && state.zhMode === 'hanzi'
            ? isChinesePunctuationEquivalent
            : undefined,
      });

      runStartedAt = null;
      set({
        engine,
        sessionId: state.sessionId + 1,
        resultVisible: false,
        imeNotice: null,
      });

      // §9.5:本局超过 5 秒才提示,免得高频操作一直闪
      if (duration > 5_000) get().showToast('已重新开始');
    },

    dispatch: (event) => {
      const state = get();

      // 第一个字符键按下时记墙钟时间,历史列表用它显示日期
      if (
        (event.type === 'char' || (event.type === 'commit' && event.text.length > 0)) &&
        state.engine.startedAt === null &&
        runStartedAt === null
      ) {
        runStartedAt = Date.now();
      }

      commitEngine(applyEvent(state.engine, event));
    },

    tick: (now) => {
      const state = get();
      if (!isRunning(state.engine)) return;
      commitEngine(applyEvent(state.engine, { type: 'tick', t: now }));
    },

    pause: (now, reason) => {
      const state = get();
      if (
        state.engine.startedAt === null ||
        state.engine.endedAt !== null ||
        state.engine.pausedAt !== null
      ) {
        return;
      }
      set({ engine: applyEvent(state.engine, { type: 'pause', t: now, reason }) });
    },

    setStrict: (strict) => {
      const state = get();
      if (state.config.strict === strict) return;

      const config: PracticeConfig = { ...state.config, strict };
      writePracticeConfig(config);
      set({
        config,
        engine: withStrict(state.engine, strict),
      });
    },

    setStrictness: (strictness) => {
      const state = get();
      const next = Math.min(1, Math.max(0, strictness));
      if (state.config.strictness === next) return;

      const config: PracticeConfig = { ...state.config, strictness: next };
      writePracticeConfig(config);
      set({ config });
    },

    setDetectReversal: (detectReversal) => {
      const state = get();
      if (state.config.detectReversal === detectReversal) return;

      const config: PracticeConfig = { ...state.config, detectReversal };
      writePracticeConfig(config);
      set({ config });
    },

    notifyImeMismatch: (kind, now) => {
      const state = get();
      set({ imeNotice: { kind, text: IME_NOTICE_TEXT[kind] } });

      if (
        kind === 'need-english' &&
        state.engine.startedAt !== null &&
        state.engine.endedAt === null &&
        state.engine.pausedAt === null
      ) {
        set({ engine: applyEvent(state.engine, { type: 'pause', t: now, reason: 'manual' }) });
      }
    },

    clearImeNotice: () => {
      if (get().imeNotice !== null) set({ imeNotice: null });
    },

    recordLevelStars: (language, levelId, stars) => {
      const state = get();
      const current = state.levelStars[language];
      const previous = current[levelId] ?? 0;
      if (stars <= previous) return;
      set({
        levelStars: {
          ...state.levelStars,
          [language]: {
            ...current,
            [levelId]: stars,
          },
        },
      });
    },

    hydrateLevelStars: (language, stars) => {
      const state = get();
      const merged: Record<number, StarRating> = { ...state.levelStars[language] };
      for (const [rawId, value] of Object.entries(stars)) {
        const levelId = Number(rawId);
        if (!Number.isInteger(levelId) || levelId <= 0) continue;
        if (value > (merged[levelId] ?? 0)) {
          merged[levelId] = value;
        }
      }
      set({
        levelStars: {
          ...state.levelStars,
          [language]: merged,
        },
      });
    },

    awaitPendingSave: async () => {
      const pending = pendingSave;
      if (pending !== null) await pending;
    },

    toggleCompanion: () => {
      set({ companionVisible: !get().companionVisible });
    },

    dismissResult: () => {
      set({ resultVisible: false });
    },

    showToast: (message) => {
      set({ toast: message, toastNonce: get().toastNonce + 1 });
      clearToastLater();
    },
  };
});

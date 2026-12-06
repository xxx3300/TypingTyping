/**
 * 把一局结束时的引擎状态、指标与评级组装成可存档的 Session。
 *
 * 纯函数:时间、id 都由调用方传入,便于单测。
 * 结果页展示的四项指标直接取这里存下的未取整值,
 * 保证与练习页实时值同源、只差展示层的四舍五入。
 */

import type {
  EngineState,
  Language,
  PracticeMetrics,
  PracticeRun,
  RatingResult,
  Session,
  ZhMode,
  ZhUnit,
} from './types';
import { LEVEL_CONTENT_ID } from './levels';

export interface BuildSessionInput {
  readonly id: string;
  readonly engine: EngineState;
  readonly metrics: PracticeMetrics;
  readonly rating: RatingResult;
  readonly run: PracticeRun;
  readonly language: Language;
  /** 中文这一局用的判分模式;英文不传 */
  readonly zhMode?: ZhMode;
  /** 中文计字单元;传了就用单元数当 textLength(汉字数) */
  readonly units?: readonly ZhUnit[];
  /** 第一个字符键按下的墙钟时间(不是 performance.now) */
  readonly startedAt: number;
  /** 本局结束的墙钟时间 */
  readonly endedAt: number;
}

/** 组装一条练习记录。调用前必须保证这一局已经结束 */
export function buildSession(input: BuildSessionInput): Session {
  const { id, engine, metrics, rating, run, language, zhMode, units, startedAt, endedAt } = input;
  // 系统时钟回拨等极端情况也不让 endedAt 早于 startedAt
  const safeEndedAt = Math.max(endedAt, startedAt);

  const base = {
    id,
    startedAt,
    endedAt: safeEndedAt,
    language,
    durationMs: metrics.durationMs,
    textLength: units !== undefined ? units.length : Array.from(engine.target).length,
    correctChars: metrics.correctChars,
    typedChars: metrics.typedChars,
    submittedChars: metrics.submittedChars,
    errors: metrics.errors,
    wpm: metrics.netWpm,
    rawWpm: metrics.rawWpm,
    accuracy: metrics.accuracy,
    consistency: metrics.consistency,
    kps: metrics.kps,
    errorsByKey: {} as Readonly<Record<string, number>>,
    stars: rating.stars,
    score: rating.score,
    samples: engine.samples,
    ...(zhMode === undefined ? {} : { zhMode }),
  };

  if (run.kind === 'level') {
    return {
      ...base,
      runKind: 'level',
      levelId: run.level.id,
      contentId: LEVEL_CONTENT_ID,
    };
  }

  if (run.kind === 'newbie') {
    throw new Error('新手村不写 Session');
  }

  if (run.kind === 'drill') {
    return {
      ...base,
      runKind: 'drill',
      drillId: run.groupId,
      contentId: run.textId,
    };
  }

  return {
    ...base,
    runKind: 'custom',
    contentId: run.contentId,
  };
}

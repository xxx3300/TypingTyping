/**
 * 统计页的纯数据口径 —— M4。
 *
 * 这里只做聚合,不碰 DOM、不碰存储:
 * - 趋势:按本地日历日汇总「日均净速度」,再算 7 日滑动平均。
 * - 热力图:按本地日历日汇总练习时长,分 5 档。
 * - 连续练习:从今天(或昨天)往前数连续有记录的天数。
 * - PB:沿用 M2 的分桶口径(语言 × 关卡 / 语言 × 无尽),中英不混排。
 *
 * 速度类统计只算「有评级」的局(≥15 秒),避免 2 秒爆发把日均拉飞;
 * 热力图与连续天数算全部记录,因为它们衡量的是「有没有练」。
 */

import type { PersonalBest } from './history';
import { countsForPersonalBest, summarizePersonalBest } from './history';
import { LEVEL_CONTENT_ID } from './levels';
import type { Language, Session } from './types';
import { LANGUAGES } from './types';

/** 一天的毫秒数。只用于把「本地日历日」编码成整数,不直接做日期加减 */
const DAY_MS = 24 * 60 * 60 * 1_000;

/** 7 日滑动平均的窗口长度 */
export const MOVING_AVERAGE_DAYS = 7;

/** 热力图颜色档位:0 = 没练,4 = 练得最多 */
export type HeatLevel = 0 | 1 | 2 | 3 | 4;

/** 趋势图上的一个日历日 */
export interface DailyStats {
  /** 本地日期,YYYY-MM-DD */
  readonly date: string;
  /** 星期几:0 = 周日,6 = 周六 */
  readonly weekday: number;
  /** 当天全部记录数 */
  readonly sessions: number;
  /** 当天参与速度统计的记录数(有评级) */
  readonly ratedSessions: number;
  /** 当天有效输入时长合计(毫秒) */
  readonly practiceMs: number;
  /** 当天日均净速度;当天没有有评级的局时为 null */
  readonly averageSpeed: number | null;
  /** 以当天结尾的 7 日滑动平均;窗口内没有有评级的局时为 null */
  readonly movingAverageSpeed: number | null;
}

/** 连续练习天数 */
export interface PracticeStreak {
  /** 当前连续天数;今天没练但昨天练了,仍从昨天往前数 */
  readonly current: number;
  /** 历史最长连续天数 */
  readonly longest: number;
  /** 最近一次练习的本地日期;从未练习为 null */
  readonly lastPracticedOn: string | null;
}

/** 全部记录的汇总,用于统计页顶部四块 */
export interface PracticeSummary {
  readonly totalSessions: number;
  readonly totalPracticeMs: number;
  /** 有评级的局数(≥15 秒) */
  readonly ratedSessions: number;
  /** 有记录的不同日历日数 */
  readonly practiceDays: number;
}

/** 一个关卡桶的 PB */
export interface LevelPersonalBest {
  readonly levelId: number;
  readonly best: PersonalBest;
}

/** 一种语言的 PB 榜:闯关按关卡分桶,自定义文本按当前文本标识分桶 */
export interface LanguagePersonalBestBoard {
  readonly language: Language;
  readonly ratedSessions: number;
  /** 当前自定义文本的 PB;没有当前文本时为 null */
  readonly custom: PersonalBest | null;
  /** 旧无尽记录,只做历史兼容;界面不再展示 */
  readonly endless: PersonalBest | null;
  readonly levels: readonly LevelPersonalBest[];
}

/** 把时间戳编码成「本地日历日」整数。用 UTC 表示本地年月日,避免夏令时偏移 */
function localDayNumber(timestamp: number): number {
  const date = new Date(timestamp);
  return Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS,
  );
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/** 日历日整数 → YYYY-MM-DD */
function dayKey(dayNumber: number): string {
  const date = new Date(dayNumber * DAY_MS);
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
}

/** 日历日整数 → 星期几(0 = 周日) */
function weekdayOfDay(dayNumber: number): number {
  return new Date(dayNumber * DAY_MS).getUTCDay();
}

/** 某一天的速度合计。只用于内部汇总 */
interface DayAggregate {
  sessions: number;
  ratedSessions: number;
  practiceMs: number;
  speedSum: number;
}

/**
 * 最近 days 个日历日(含今天)的每日统计,按时间从旧到新排列。
 *
 * - 传 language 只统计该语言;不传统计中英合计。
 * - 日均净速度只算有评级的局。
 * - 7 日滑动平均会额外回看 6 天,所以范围开始那几天也有平滑值;
 *   窗口内没有数据的日期跳过,不会把空档当成 0 拉低平均。
 */
export function buildDailyStats(
  sessions: readonly Session[],
  days: number,
  now: number,
  language?: Language,
): DailyStats[] {
  const safeDays = Number.isFinite(days) ? Math.max(1, Math.floor(days)) : 1;
  const today = localDayNumber(now);
  const firstDay = today - (safeDays - 1);
  // 滑动平均要看 firstDay 之前 6 天
  const aggregateStart = firstDay - (MOVING_AVERAGE_DAYS - 1);

  const aggregate = new Map<number, DayAggregate>();

  for (const session of sessions) {
    if (language !== undefined && session.language !== language) continue;

    const day = localDayNumber(session.startedAt);
    if (day < aggregateStart || day > today) continue;

    const current = aggregate.get(day) ?? {
      sessions: 0,
      ratedSessions: 0,
      practiceMs: 0,
      speedSum: 0,
    };

    current.sessions += 1;
    current.practiceMs += Math.max(0, session.durationMs);

    if (countsForPersonalBest(session)) {
      current.ratedSessions += 1;
      current.speedSum += Math.max(0, session.wpm);
    }

    aggregate.set(day, current);
  }

  // 先算每个日历日的日均速度,滑动平均直接查这张表
  const averageByDay = new Map<number, number>();
  for (const [day, value] of aggregate) {
    if (value.ratedSessions > 0) {
      averageByDay.set(day, value.speedSum / value.ratedSessions);
    }
  }

  const result: DailyStats[] = [];

  for (let day = firstDay; day <= today; day += 1) {
    const value = aggregate.get(day);
    let movingSum = 0;
    let movingCount = 0;

    for (let cursor = day - (MOVING_AVERAGE_DAYS - 1); cursor <= day; cursor += 1) {
      const average = averageByDay.get(cursor);
      if (average !== undefined) {
        movingSum += average;
        movingCount += 1;
      }
    }

    result.push({
      date: dayKey(day),
      weekday: weekdayOfDay(day),
      sessions: value?.sessions ?? 0,
      ratedSessions: value?.ratedSessions ?? 0,
      practiceMs: value?.practiceMs ?? 0,
      averageSpeed: averageByDay.get(day) ?? null,
      movingAverageSpeed: movingCount > 0 ? movingSum / movingCount : null,
    });
  }

  return result;
}

/**
 * 连续练习天数。
 *
 * 今天练过就从今天往前数;今天还没练但昨天练过,顺延从昨天数,
 * 这样上午打开统计页不会先显示 0 天。两天以上没练则当前连续为 0。
 */
export function buildPracticeStreak(
  sessions: readonly Session[],
  now: number,
): PracticeStreak {
  const today = localDayNumber(now);
  const days = new Set<number>();

  for (const session of sessions) {
    const day = localDayNumber(session.startedAt);
    if (day <= today) days.add(day);
  }

  let current = 0;
  let cursor: number | null = days.has(today)
    ? today
    : days.has(today - 1)
      ? today - 1
      : null;

  while (cursor !== null && days.has(cursor)) {
    current += 1;
    cursor -= 1;
  }

  let longest = 0;
  let run = 0;
  let previous: number | null = null;

  for (const day of [...days].sort((a, b) => a - b)) {
    run = previous !== null && day === previous + 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = day;
  }

  let latest: number | null = null;
  for (const day of days) {
    latest = latest === null ? day : Math.max(latest, day);
  }

  return {
    current,
    longest,
    lastPracticedOn: latest === null ? null : dayKey(latest),
  };
}

/**
 * 练习时长 → 热力图档位。
 * 阈值:0 / <5 分钟 / <15 分钟 / <30 分钟 / ≥30 分钟。
 */
export function heatmapLevel(practiceMs: number): HeatLevel {
  if (!Number.isFinite(practiceMs) || practiceMs <= 0) return 0;

  const minutes = practiceMs / 60_000;
  if (minutes < 5) return 1;
  if (minutes < 15) return 2;
  if (minutes < 30) return 3;
  return 4;
}

/** 全部记录的汇总。热力图和顶部数字用 */
export function summarizePractice(sessions: readonly Session[]): PracticeSummary {
  let totalPracticeMs = 0;
  let ratedSessions = 0;
  const days = new Set<number>();

  for (const session of sessions) {
    totalPracticeMs += Math.max(0, session.durationMs);
    if (countsForPersonalBest(session)) ratedSessions += 1;

    const day = localDayNumber(session.startedAt);
    if (Number.isFinite(day)) days.add(day);
  }

  return {
    totalSessions: sessions.length,
    totalPracticeMs,
    ratedSessions,
    practiceDays: days.size,
  };
}

/**
 * 中英分开的 PB 榜。
 *
 * 关卡按 `level:<语言>:<关卡>` 分桶；当前文本按内容标识分桶，
 * 文本一变标识就变，旧文本的局不会计入。不同语言不混排。
 */
export function buildPersonalBestBoards(
  sessions: readonly Session[],
  currentCustomIds: Partial<Record<Language, string | null>> = {},
): readonly LanguagePersonalBestBoard[] {
  return LANGUAGES.map((language) => {
    const rated = sessions.filter(
      (session) => session.language === language && countsForPersonalBest(session),
    );

    const currentCustomId = currentCustomIds[language] ?? null;
    const custom =
      currentCustomId === null
        ? null
        : summarizePersonalBest(
            rated.filter(
              (session) =>
                session.runKind === 'custom' && session.contentId === currentCustomId,
            ),
          );

    const endless = summarizePersonalBest(
      rated.filter((session) => session.runKind === 'endless'),
    );

    const byLevel = new Map<number, Session[]>();
    for (const session of rated) {
      if (session.runKind !== 'level' || session.levelId === undefined) continue;
      // 旧版 20 关与新 300 关是不同语料，旧关卡不再进入新 PB
      if (session.contentId !== LEVEL_CONTENT_ID) continue;
      const list = byLevel.get(session.levelId) ?? [];
      list.push(session);
      byLevel.set(session.levelId, list);
    }

    const levels: LevelPersonalBest[] = [];
    for (const levelId of [...byLevel.keys()].sort((a, b) => a - b)) {
      const best = summarizePersonalBest(byLevel.get(levelId) ?? []);
      if (best !== null) {
        levels.push({ levelId, best });
      }
    }

    return {
      language,
      ratedSessions: rated.length,
      custom,
      endless,
      levels,
    };
  });
}

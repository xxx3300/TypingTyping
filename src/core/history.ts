/**
 * 历史记录与 PB(个人最佳)口径 —— M2 决策。
 *
 * 分桶:
 * - 关卡:语言 + levelId 各自一个桶
 * - 无尽:语言一个桶
 *
 * PB 只统计「有评级」的局(时长 ≥ 15 秒),局太短的记录仍进历史,
 * 但不参与 PB、不显示「新纪录」——避免用几秒钟的爆发刷 PB。
 * PB 主指标是净速度(wpm);同时记录该桶内的最佳准确率、KPS 与星级。
 */

import type { Session, StarRating } from './types';

/** 一个 PB 桶的汇总 */
export interface PersonalBest {
  /** 参与 PB 的局数(已排除局太短) */
  readonly sessions: number;
  readonly bestWpm: number;
  readonly bestAccuracy: number;
  readonly bestKps: number;
  readonly bestStars: StarRating | null;
  readonly bestScore: number | null;
  readonly bestConsistency: number | null;
  /** 净速度最高的那局 */
  readonly bestSessionId: string;
}

/** 分桶键。同一个键的局互相比较 */
export function sessionBucketKey(
  session: Pick<Session, 'language' | 'runKind' | 'levelId' | 'drillId' | 'contentId'>,
): string {
  if (session.runKind === 'level') {
    return `level:${session.language}:${session.levelId ?? 0}`;
  }
  if (session.runKind === 'custom') {
    return `custom:${session.language}:${session.contentId ?? 'unknown'}`;
  }
  if (session.runKind === 'drill') {
    return `drill:${session.language}:${session.drillId ?? 'unknown'}`;
  }
  return `endless:${session.language}`;
}

/** 是否参与 PB:必须有评级(局太短不算) */
export function countsForPersonalBest(session: Session): boolean {
  return session.stars !== null;
}

/**
 * 汇总一组（同一个桶的）记录。
 * 没有可参与 PB 的局时返回 null。
 */
export function summarizePersonalBest(sessions: readonly Session[]): PersonalBest | null {
  let best: PersonalBest | null = null;

  for (const session of sessions) {
    if (!countsForPersonalBest(session)) continue;

    const stars = session.stars;
    const score = session.score;
    const consistency = session.consistency;

    if (best === null) {
      best = {
        sessions: 1,
        bestWpm: session.wpm,
        bestAccuracy: session.accuracy,
        bestKps: session.kps,
        bestStars: stars,
        bestScore: score,
        bestConsistency: consistency,
        bestSessionId: session.id,
      };
      continue;
    }

    const bestStars: StarRating | null = best.bestStars;
    const bestScore: number | null = best.bestScore;
    const bestConsistency: number | null = best.bestConsistency;
    best = {
      sessions: best.sessions + 1,
      bestWpm: Math.max(best.bestWpm, session.wpm),
      bestAccuracy: Math.max(best.bestAccuracy, session.accuracy),
      bestKps: Math.max(best.bestKps, session.kps),
      bestStars:
        bestStars === null
          ? stars
          : stars === null
            ? bestStars
            : (Math.max(bestStars, stars) as StarRating),
      bestScore:
        bestScore === null ? score : score === null ? bestScore : Math.max(bestScore, score),
      bestConsistency:
        bestConsistency === null
          ? consistency
          : consistency === null
            ? bestConsistency
            : Math.max(bestConsistency, consistency),
      bestSessionId: session.wpm > best.bestWpm ? session.id : best.bestSessionId,
    };
  }

  return best;
}

/**
 * 本局是否是所在桶的新 PB。
 * 无评级的局永远返回 false;桶里没有其他有评级的局时,第一局就是 PB。
 */
export function isPersonalBest(session: Session, sessions: readonly Session[]): boolean {
  if (!countsForPersonalBest(session)) return false;
  // 专项成绩单独统计,不进 PB、不显示「新纪录」(§10.3)
  if (session.runKind === 'drill') return false;

  const key = sessionBucketKey(session);
  let hasOther = false;
  let bestOtherWpm = Number.NEGATIVE_INFINITY;

  for (const other of sessions) {
    if (other.id === session.id) continue;
    if (sessionBucketKey(other) !== key) continue;
    if (!countsForPersonalBest(other)) continue;

    hasOther = true;
    bestOtherWpm = Math.max(bestOtherWpm, other.wpm);
  }

  return !hasOther || session.wpm > bestOtherWpm;
}

/**
 * 从历史记录推出每关的最高星级,用于关卡页回显。
 * 只认有评级的关卡局;传了 language 就只统计该语言,中文和英文不串星。
 */
export function bestStarsByLevel(
  sessions: readonly Session[],
  language?: Session['language'],
  contentId?: string,
): Readonly<Record<number, StarRating>> {
  const result: Record<number, StarRating> = {};

  for (const session of sessions) {
    if (session.runKind !== 'level') continue;
    if (session.levelId === undefined) continue;
    if (session.stars === null) continue;
    if (language !== undefined && session.language !== language) continue;
    if (contentId !== undefined && session.contentId !== contentId) continue;

    const previous = result[session.levelId] ?? 0;
    if (session.stars > previous) {
      result[session.levelId] = session.stars;
    }
  }

  return result;
}

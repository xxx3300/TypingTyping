/**
 * 结算评级 —— AGENTS.md §8.3 与 §8.3.1。
 *
 * 速度分 = 100 × min(1, 速度 ÷ 满分线)
 * 准确分 = 100 × clamp((准确率 − 80) ÷ 20, 0, 1)
 * 综合分 = 0.5 × 速度分 + 0.5 × 准确分,四舍五入
 *
 * 封顶规则防止用一个维度刷分；第 1 关准确率 ≥80% 且完成输入时保送 5 星。
 * 这里的校准样例是硬约束,改参数前先让 rating.test.ts 继续通过。
 */

import type { RatingInput, RatingResult, StarRating } from './types';

/** 一局短于 15 秒不给评级 */
export const MIN_RATED_DURATION_MS = 15_000;

/** 闯关难度曲线长度;第 21 关起固定最终标准 */
const LEVEL_CURVE_LENGTH = 20;

/** 最终标准的速度满分线 */
const FINAL_TARGET_SPEED = 100;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * 关卡速度满分线(未乘严格度)。
 * 第 2 关 40,第 20 关 100,线性;自由练习 / 无尽 / 专项一律 100。
 */
export function levelBaseSpeed(levelIndex: number | null | undefined): number {
  if (levelIndex === null || levelIndex === undefined) return FINAL_TARGET_SPEED;
  if (levelIndex <= 1) return FINAL_TARGET_SPEED;
  if (levelIndex >= LEVEL_CURVE_LENGTH) return FINAL_TARGET_SPEED;

  return (
    40 +
    (60 * (levelIndex - 2)) / (LEVEL_CURVE_LENGTH - 2)
  );
}

/** 综合分 -> 星级 */
function starsFromScore(score: number): StarRating {
  if (score >= 80) return 5;
  if (score >= 60) return 4;
  if (score >= 40) return 3;
  if (score >= 20) return 2;
  return 1;
}

/** 计算一局的星级与综合分 */
export function computeRating(input: RatingInput): RatingResult {
  const strictness = clamp(input.strictness ?? 1, 0, 1);
  const levelIndex = input.levelIndex ?? null;

  // 严格度只缩放速度满分线:最右端 ×1.0,最左端 ×0.5
  const targetSpeed = levelBaseSpeed(levelIndex) * (0.5 + 0.5 * strictness);
  const speed = Math.max(0, input.speed);
  const accuracy = clamp(input.accuracy, 0, 100);

  const speedScore = targetSpeed > 0 ? 100 * Math.min(1, speed / targetSpeed) : 0;
  const accuracyScore = 100 * clamp((accuracy - 80) / 20, 0, 1);
  const score = Math.round(0.5 * speedScore + 0.5 * accuracyScore);
  const tooShort = input.durationMs < MIN_RATED_DURATION_MS;

  if (tooShort) {
    return {
      stars: null,
      score: null,
      speedScore,
      accuracyScore,
      targetSpeed,
      tooShort: true,
    };
  }

  // 第 1 关是入门关：完成输入且准确率 ≥80% 时保送 5 星；
  // 全错 / 准确率过低仍按正常封顶评级，避免 0% 准确率也拿 5 星。
  if (levelIndex === 1 && accuracy >= 80 && speed > 0) {
    return {
      stars: 5,
      score: 100,
      speedScore,
      accuracyScore,
      targetSpeed,
      tooShort: false,
    };
  }

  let cap: number = 5;
  if (accuracy < 95) cap = Math.min(cap, 4);
  if (accuracy < 90) cap = Math.min(cap, 3);
  if (speed < targetSpeed * 0.4) cap = Math.min(cap, 3);
  if (speed < targetSpeed * 0.25) cap = Math.min(cap, 2);

  const stars = Math.min(starsFromScore(score), cap) as StarRating;

  return {
    stars,
    score,
    speedScore,
    accuracyScore,
    targetSpeed,
    tooShort: false,
  };
}

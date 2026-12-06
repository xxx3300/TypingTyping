import { describe, expect, it } from 'vitest';

import { computeRating, levelBaseSpeed, MIN_RATED_DURATION_MS } from './rating';

const RATED_DURATION = 60_000;

describe('§8.3 校准样例(严格度最右端 = 1)', () => {
  const cases: readonly {
    speed: number;
    accuracy: number;
    score: number;
    stars: number;
  }[] = [
    { speed: 30, accuracy: 92, score: 45, stars: 3 },
    { speed: 45, accuracy: 99, score: 70, stars: 4 },
    { speed: 50, accuracy: 95, score: 63, stars: 4 },
    { speed: 60, accuracy: 90, score: 55, stars: 3 },
    { speed: 75, accuracy: 97, score: 80, stars: 5 },
    { speed: 100, accuracy: 99, score: 98, stars: 5 },
    { speed: 20, accuracy: 100, score: 60, stars: 2 },
    { speed: 39, accuracy: 98, score: 65, stars: 3 },
    { speed: 120, accuracy: 85, score: 63, stars: 3 },
  ];

  for (const item of cases) {
    it(`${item.speed} WPM / ${item.accuracy}% => 综合 ${item.score},${item.stars} 星`, () => {
      const result = computeRating({
        speed: item.speed,
        accuracy: item.accuracy,
        durationMs: RATED_DURATION,
      });
      expect(result.score).toBe(item.score);
      expect(result.stars).toBe(item.stars);
      expect(result.tooShort).toBe(false);
    });
  }
});

describe('§8.3.1 闯关难度曲线', () => {
  it('第 1 关打完即 5 星', () => {
    const result = computeRating({
      speed: 30,
      accuracy: 92,
      durationMs: RATED_DURATION,
      levelIndex: 1,
    });
    expect(result.stars).toBe(5);
    expect(result.score).toBe(100);
  });

  it('第 1 关全错不能拿 5 星', () => {
    const result = computeRating({
      speed: 0,
      accuracy: 0,
      durationMs: RATED_DURATION,
      levelIndex: 1,
    });
    expect(result.stars).toBe(1);
    expect(result.score).toBe(0);
  });

  it('30 WPM / 92% 在第 2 / 10 / 20 关分别是 4 / 3 / 3 星', () => {
    const stars = [2, 10, 20].map(
      (levelIndex) =>
        computeRating({
          speed: 30,
          accuracy: 92,
          durationMs: RATED_DURATION,
          levelIndex,
        }).stars,
    );
    expect(stars).toEqual([4, 3, 3]);
  });

  it('速度满分线从 40 递增到 100,第 21 关起固定', () => {
    expect(levelBaseSpeed(2)).toBe(40);
    expect(levelBaseSpeed(10)).toBeCloseTo(40 + (60 * 8) / 18, 6);
    expect(levelBaseSpeed(20)).toBe(100);
    expect(levelBaseSpeed(21)).toBe(100);
    expect(levelBaseSpeed(null)).toBe(100);
  });

  it('准确率封顶不随关卡变宽:第 2 关 60 WPM / 90% 仍最高 4 星', () => {
    const result = computeRating({
      speed: 60,
      accuracy: 90,
      durationMs: RATED_DURATION,
      levelIndex: 2,
    });
    // 速度分 100,准确分 50 => 75 分本应 4 星,且准确率 < 95% 封顶 4
    expect(result.score).toBe(75);
    expect(result.stars).toBe(4);
  });
});

describe('局太短', () => {
  it('14999ms 不评级,15000ms 可以评级', () => {
    const short = computeRating({ speed: 80, accuracy: 100, durationMs: 14_999 });
    expect(short.tooShort).toBe(true);
    expect(short.stars).toBeNull();
    expect(short.score).toBeNull();

    const justEnough = computeRating({
      speed: 80,
      accuracy: 100,
      durationMs: MIN_RATED_DURATION_MS,
    });
    expect(justEnough.tooShort).toBe(false);
    expect(justEnough.stars).toBe(5);
  });
});

describe('严格度滑块', () => {
  it('s = 0 时满分线减半,60 WPM / 100% 拿满', () => {
    const result = computeRating({
      speed: 60,
      accuracy: 100,
      durationMs: RATED_DURATION,
      strictness: 0,
    });
    expect(result.targetSpeed).toBe(50);
    expect(result.speedScore).toBe(100);
    expect(result.score).toBe(100);
    expect(result.stars).toBe(5);
  });

  it('s = 0 时 30 WPM / 92% = 4 星', () => {
    const result = computeRating({
      speed: 30,
      accuracy: 92,
      durationMs: RATED_DURATION,
      strictness: 0,
    });
    expect(result.score).toBe(60);
    expect(result.stars).toBe(4);
  });

  it('滑块只缩放速度满分线,不改准确率分', () => {
    const strict = computeRating({
      speed: 30,
      accuracy: 92,
      durationMs: RATED_DURATION,
      strictness: 1,
    });
    const loose = computeRating({
      speed: 30,
      accuracy: 92,
      durationMs: RATED_DURATION,
      strictness: 0,
    });
    expect(strict.accuracyScore).toBe(loose.accuracyScore);
  });
});

describe('封顶规则', () => {
  it('准确率 < 90% 最高 3 星', () => {
    const result = computeRating({ speed: 120, accuracy: 85, durationMs: RATED_DURATION });
    expect(result.stars).toBe(3);
  });

  it('速度 < 满分线 × 0.25 最高 2 星', () => {
    const result = computeRating({ speed: 20, accuracy: 100, durationMs: RATED_DURATION });
    expect(result.stars).toBe(2);
  });

  it('准确率 80% 时准确分为 0,不是负数', () => {
    const result = computeRating({ speed: 100, accuracy: 80, durationMs: RATED_DURATION });
    expect(result.accuracyScore).toBe(0);
  });

  it('准确率低于 80% 仍钳制为 0 分', () => {
    const result = computeRating({ speed: 100, accuracy: 60, durationMs: RATED_DURATION });
    expect(result.accuracyScore).toBe(0);
  });
});

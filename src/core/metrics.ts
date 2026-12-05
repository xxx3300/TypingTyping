/**
 * 指标计算。全部是纯函数,输入引擎状态,输出 AGENTS.md §8 口径的数字。
 *
 * 关键口径:
 * - 净 WPM 用「最终文本」的正确字符数(改正后算对)
 * - 原始 WPM 用历史总提交字符数(退格不抹除)
 * - 准确率用历史提交,退格不抹除历史错误
 * - 一致性用每秒采样点的即时速度序列,样本不足 10 秒返回 null
 */

import { activeElapsedMs } from './engine';
import type {
  EngineState,
  Language,
  PracticeMetrics,
  SamplePoint,
  ZhUnit,
} from './types';

/** 一致性至少需要的采样点数(1 秒 1 点,即 10 秒) */
export const CONSISTENCY_MIN_SAMPLES = 10;

/**
 * 指标口径选项。
 *
 * 英文按「字符 / 5」算 WPM;中文按「字」算 CPM,`units` 给出每 1 个字
 * 在引擎目标里的下标区间(汉字模式 1 个字 = 1 个字符,拼音模式 1 个字 =
 * 一个音节的所有字母)。不传 units 时按单个字符计。
 */
export interface MetricsOptions {
  readonly language: Language;
  readonly units?: readonly ZhUnit[];
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * 一致性 = 100 × (1 − 标准差 ÷ 均值),钳制到 0–100。
 *
 * 用总体标准差(除以 n),不是样本标准差。均值 <= 0 时返回 0:
 * 一个字符都没打对,谈不上「稳定」。
 */
export function computeConsistency(samples: readonly SamplePoint[]): number | null {
  if (samples.length < CONSISTENCY_MIN_SAMPLES) return null;

  const speeds = samples.map((sample) => sample.speed);
  const mean = speeds.reduce((sum, value) => sum + value, 0) / speeds.length;
  if (mean <= 0) return 0;

  const variance =
    speeds.reduce((sum, value) => sum + (value - mean) * (value - mean), 0) / speeds.length;
  const standardDeviation = Math.sqrt(variance);

  return clamp(100 * (1 - standardDeviation / mean), 0, 100);
}

/** 计算实时/结算指标。时间用引擎状态里的 now,结束后自动冻结 */
export function computeMetrics(
  state: EngineState,
  options: MetricsOptions = { language: 'en' },
): PracticeMetrics {
  const durationMs = activeElapsedMs(state);

  let correctChars = 0;
  let typedChars = 0;
  let submittedUnits = 0;

  if (options.language === 'zh' && options.units !== undefined && options.units.length > 0) {
    // 中文:一个字 = 一个单元;拼音模式的单元是音节里的全部字母
    for (const unit of options.units) {
      let allCorrect = true;
      let touched = false;
      for (let index = unit.start; index < unit.end; index += 1) {
        const status = state.status[index] ?? 'idle';
        if (status !== 'idle') touched = true;
        if (status !== 'correct' && status !== 'fixed') allCorrect = false;
      }
      if (allCorrect) correctChars += 1;
      if (touched) typedChars += 1;
    }

    const owner = new Int32Array(state.target.length + 1).fill(-1);
    for (let unitIndex = 0; unitIndex < options.units.length; unitIndex += 1) {
      const unit = options.units[unitIndex];
      if (unit === undefined) continue;
      for (let index = unit.start; index < unit.end; index += 1) {
        owner[index] = unitIndex;
      }
    }

    const touchedUnits = new Set<number>();
    for (const keystroke of state.keystrokes) {
      const unitIndex = owner[keystroke.index] ?? -1;
      if (unitIndex >= 0) touchedUnits.add(unitIndex);
    }
    submittedUnits = touchedUnits.size;
  } else {
    for (const status of state.status) {
      if (status !== 'idle') typedChars += 1;
      if (status === 'correct' || status === 'fixed') correctChars += 1;
    }
    submittedUnits = state.keystrokes.length;
  }

  const submittedChars = state.keystrokes.length;
  let correctSubmissions = 0;
  for (const keystroke of state.keystrokes) {
    if (keystroke.correct) correctSubmissions += 1;
  }

  const minutes = durationMs / 60_000;
  // 中文净速度按「字/分」,英文按「词/分」(5 字符 1 词)
  const netWpm =
    minutes > 0 ? (options.language === 'zh' ? correctChars / minutes : correctChars / 5 / minutes) : 0;
  const rawWpm =
    minutes > 0
      ? options.language === 'zh'
        ? submittedUnits / minutes
        : submittedChars / 5 / minutes
      : 0;
  const accuracy =
    submittedChars > 0 ? (correctSubmissions / submittedChars) * 100 : 100;
  const kps = durationMs > 0 ? submittedChars / (durationMs / 1_000) : 0;

  return {
    durationMs,
    correctChars,
    typedChars,
    submittedChars,
    correctSubmissions,
    errors: submittedChars - correctSubmissions,
    submittedUnits,
    netWpm,
    rawWpm,
    accuracy,
    kps,
    consistency: computeConsistency(state.samples),
  };
}

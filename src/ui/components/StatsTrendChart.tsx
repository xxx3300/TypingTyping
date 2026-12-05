import type { ReactElement } from 'react';

import type { DailyStats } from '../../core/stats';
import type { Language } from '../../core/types';

/**
 * 统计页的净速度趋势:手写 SVG,不引图表库。
 *
 * 一日一个点,上面叠一条 7 日滑动平均虚线。
 * 中英各画一张图,各自用自己的单位,不把 WPM 和字/分放在同一根纵轴上。
 */

const WIDTH = 640;
const HEIGHT = 260;
const PAD_LEFT = 54;
const PAD_RIGHT = 18;
const PAD_TOP = 18;
const PAD_BOTTOM = 34;
const PLOT_WIDTH = WIDTH - PAD_LEFT - PAD_RIGHT;
const PLOT_HEIGHT = HEIGHT - PAD_TOP - PAD_BOTTOM;

export interface StatsTrendChartProps {
  readonly language: Language;
  readonly days: readonly DailyStats[];
}

interface ChartPoint {
  readonly x: number;
  readonly y: number;
  readonly value: number;
  readonly date: string;
}

/** 2026-12-05 → 12/5 */
function formatDateLabel(date: string): string {
  const match = /^\d{4}-(\d{2})-(\d{2})$/.exec(date);
  if (match === null) return date;
  return `${Number(match[1])}/${Number(match[2])}`;
}

export default function StatsTrendChart({
  language,
  days,
}: StatsTrendChartProps): ReactElement {
  const hasData = days.some(
    (day) => day.averageSpeed !== null || day.movingAverageSpeed !== null,
  );

  if (!hasData) {
    return (
      <div className="stats-empty stats-empty--chart">
        <span className="stats-empty__title">这段时间还没有记录</span>
      </div>
    );
  }

  const peak = Math.max(
    10,
    ...days.map((day) => day.averageSpeed ?? 0),
    ...days.map((day) => day.movingAverageSpeed ?? 0),
  );
  const maxSpeed = Math.max(60, Math.ceil(peak / 20) * 20);

  const xFor = (index: number): number => {
    if (days.length <= 1) return PAD_LEFT + PLOT_WIDTH / 2;
    return PAD_LEFT + (index / (days.length - 1)) * PLOT_WIDTH;
  };
  const yFor = (value: number): number =>
    PAD_TOP + (1 - value / maxSpeed) * PLOT_HEIGHT;

  /** 把带空档的序列拆成连续段,空档处断开,不画跨天空线 */
  const buildRuns = (values: readonly (number | null)[]): ChartPoint[][] => {
    const runs: ChartPoint[][] = [];
    let current: ChartPoint[] = [];

    values.forEach((value, index) => {
      const day = days[index];
      if (value === null || day === undefined) {
        if (current.length > 0) runs.push(current);
        current = [];
        return;
      }

      current.push({
        x: xFor(index),
        y: yFor(value),
        value,
        date: day.date,
      });
    });

    if (current.length > 0) runs.push(current);
    return runs;
  };

  const dailyRuns = buildRuns(days.map((day) => day.averageSpeed));
  const movingRuns = buildRuns(days.map((day) => day.movingAverageSpeed));

  const lastIndex = days.length - 1;
  const labelStep = Math.max(1, Math.ceil(days.length / 6));
  const labelIndices: number[] = [];
  for (let index = 0; index <= lastIndex; index += labelStep) {
    labelIndices.push(index);
  }
  if (lastIndex >= 0 && labelIndices[labelIndices.length - 1] !== lastIndex) {
    const previous = labelIndices[labelIndices.length - 1] ?? -99;
    if (lastIndex - previous >= 2) {
      labelIndices.push(lastIndex);
    } else {
      labelIndices[labelIndices.length - 1] = lastIndex;
    }
  }

  const languageLabel = language === 'zh' ? '中文' : '英文';
  const unit = language === 'zh' ? '字/分' : 'WPM';
  const latest = dailyRuns[dailyRuns.length - 1];
  const latestPoint = latest?.[latest.length - 1] ?? null;

  return (
    <div className="stats-chart">
      <svg
        className="stats-chart__svg"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={
          latestPoint === null
            ? `${languageLabel}净速度趋势，这段时间还没有记录`
            : `${languageLabel}净速度趋势，最近一天 ${Math.round(latestPoint.value)} ${unit}`
        }
      >
        {[0, 0.5, 1].map((ratio) => {
          const y = PAD_TOP + ratio * PLOT_HEIGHT;
          const value = Math.round(maxSpeed * (1 - ratio));
          return (
            <g key={ratio}>
              <line
                x1={PAD_LEFT}
                y1={y}
                x2={WIDTH - PAD_RIGHT}
                y2={y}
                className="stats-chart__grid"
                strokeDasharray={ratio === 1 ? '0' : '3 6'}
              />
              <text
                x={PAD_LEFT - 9}
                y={y + 4}
                textAnchor="end"
                className="stats-chart__axis"
              >
                {value}
              </text>
            </g>
          );
        })}

        {movingRuns.map((run, runIndex) => (
          <polyline
            key={`ma-${runIndex}`}
            points={run.map((point) => `${point.x.toFixed(2)},${point.y.toFixed(2)}`).join(' ')}
            className={`stats-chart__line stats-chart__line--ma stats-chart__line--${language}`}
            vectorEffect="non-scaling-stroke"
          />
        ))}

        {dailyRuns.map((run, runIndex) => (
          <polyline
            key={`daily-${runIndex}`}
            points={run.map((point) => `${point.x.toFixed(2)},${point.y.toFixed(2)}`).join(' ')}
            className={`stats-chart__line stats-chart__line--${language}`}
            vectorEffect="non-scaling-stroke"
          />
        ))}

        {/* 长时间范围不画满屏圆点,但用透明热区保留逐日悬停数值 */}
        {days.length > 31
          ? dailyRuns.map((run, runIndex) =>
              run.map((point, pointIndex) => (
                <circle
                  key={`hit-${runIndex}-${pointIndex}`}
                  cx={point.x}
                  cy={point.y}
                  r={7}
                  className="stats-chart__hit"
                >
                  <title>
                    {`${formatDateLabel(point.date)} · ${languageLabel}日均 ${Math.round(
                      point.value,
                    )} ${unit}`}
                  </title>
                </circle>
              )),
            )
          : null}

        {dailyRuns.map((run, runIndex) =>
          run.map((point, pointIndex) => {
            const isLastOfRun = pointIndex === run.length - 1;
            if (days.length > 31 && !isLastOfRun) return null;

            return (
              <circle
                key={`dot-${runIndex}-${pointIndex}`}
                cx={point.x}
                cy={point.y}
                r={days.length > 31 ? 3.5 : 3}
                className={`stats-chart__dot stats-chart__dot--${language}`}
              >
                <title>
                  {`${formatDateLabel(point.date)} · ${languageLabel}日均 ${Math.round(
                    point.value,
                  )} ${unit}`}
                </title>
              </circle>
            );
          }),
        )}

        {labelIndices.map((index) => {
          const day = days[index];
          if (day === undefined) return null;

          return (
            <text
              key={day.date}
              x={xFor(index)}
              y={HEIGHT - 9}
              textAnchor={index === 0 ? 'start' : index === lastIndex ? 'end' : 'middle'}
              className="stats-chart__axis"
            >
              {formatDateLabel(day.date)}
            </text>
          );
        })}
      </svg>

      <div className="stats-chart__legend">
        <span className="stats-chart__legend-item">
          <span className={`stats-chart__key stats-chart__key--${language}`} />
          每日
        </span>
        <span className="stats-chart__legend-item">
          <span
            className={`stats-chart__key stats-chart__key--ma stats-chart__key--${language}`}
          />
          7 日均
        </span>
      </div>
    </div>
  );
}

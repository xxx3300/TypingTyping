import type { ReactElement } from 'react';

import type { DailyStats } from '../../core/stats';
import { heatmapLevel } from '../../core/stats';

/**
 * 练习日历热力图:最近一年(按周排列),手写 SVG。
 *
 * 颜色按「当天有效练习时长」分 5 档:0 / <5 / <15 / <30 / ≥30 分钟。
 * 每格的可访问标题里同时给出局数与分钟数,颜色不是唯一信息。
 */

const CELL = 18;
const GAP = 4;
const STEP = CELL + GAP;
const LEFT = 30;
const TOP = 22;
const WEEKDAY_LABELS = ['一', '二', '三', '四', '五', '六', '日'] as const;

function parseDateParts(date: string): { month: number; day: number } | null {
  const match = /^\d{4}-(\d{2})-(\d{2})$/.exec(date);
  if (match === null) return null;
  return { month: Number(match[1]), day: Number(match[2]) };
}

function formatPracticeMinutes(practiceMs: number): string {
  if (practiceMs <= 0) return '0 分钟';
  const minutes = practiceMs / 60_000;
  if (minutes < 1) return '不到 1 分钟';
  return `${Math.round(minutes)} 分钟`;
}

export interface StatsHeatmapProps {
  readonly days: readonly DailyStats[];
}

export default function StatsHeatmap({ days }: StatsHeatmapProps): ReactElement {
  const hasPractice = days.some((day) => day.sessions > 0);

  if (!hasPractice) {
    return (
      <div className="stats-empty stats-empty--chart">
        <span className="stats-empty__title">最近一年还没有练习</span>
      </div>
    );
  }

  const first = days[0];
  const leading = first === undefined ? 0 : (first.weekday + 6) % 7;
  const columns = Math.ceil((leading + days.length) / 7);

  const width = LEFT + columns * STEP;
  const height = TOP + 7 * STEP;

  const monthLabels: { column: number; label: string }[] = [];

  for (let index = 0; index < days.length; index += 1) {
    const day = days[index];
    if (day === undefined) continue;

    const parts = parseDateParts(day.date);
    if (parts === null) continue;

    // 每月 1 号所在列作为月份标签;范围第一天所在列也补一个
    const isMonthStart = parts.day === 1;
    const isFirst = index === 0;
    if (!isMonthStart && !isFirst) continue;

    const column = Math.floor((leading + index) / 7);
    if (monthLabels.some((label) => label.column === column)) continue;
    monthLabels.push({ column, label: `${parts.month}月` });
  }

  return (
    <div className="stats-heatmap">
      <div className="stats-heatmap__scroll">
        <svg
          className="stats-heatmap__svg"
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="练习日历热力图，最近一年"
        >
          {monthLabels.map((label) => (
            <text
              key={`${label.column}-${label.label}`}
              x={LEFT + label.column * STEP}
              y={12}
              className="stats-chart__axis"
            >
              {label.label}
            </text>
          ))}

          {[0, 2, 4].map((row) => (
            <text
              key={`weekday-${row}`}
              x={LEFT - 9}
              y={TOP + row * STEP + CELL - 5}
              textAnchor="end"
              className="stats-chart__axis"
            >
              {WEEKDAY_LABELS[row]}
            </text>
          ))}

          {days.map((day, index) => {
            const slot = leading + index;
            const column = Math.floor(slot / 7);
            const row = slot % 7;
            const level = heatmapLevel(day.practiceMs);

            return (
              <rect
                key={day.date}
                x={LEFT + column * STEP}
                y={TOP + row * STEP}
                width={CELL}
                height={CELL}
                rx={4.5}
                className={`heat-cell heat-cell--${level}`}
                data-date={day.date}
                data-level={level}
              >
                <title>
                  {`${day.date} · ${day.sessions} 局 · ${formatPracticeMinutes(
                    day.practiceMs,
                  )}`}
                </title>
              </rect>
            );
          })}
        </svg>
      </div>

      <div className="stats-heatmap__scale">
        <span>少</span>
        {[0, 1, 2, 3, 4].map((level) => (
          <span
            key={level}
            className={`stats-heatmap__swatch stats-heatmap__swatch--${level}`}
          />
        ))}
        <span>多</span>
        <span className="stats-heatmap__scale-note">按当天有效练习时长</span>
      </div>
    </div>
  );
}

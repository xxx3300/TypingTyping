import { memo, type ReactElement } from 'react';

import type { SamplePoint } from '../../core/types';

/**
 * 底部实时折线:手写 SVG,不引图表库。
 *
 * 横轴按本局已用时间自适应:短局用 5 秒到当前时长,长局才用最近 30 秒滑动窗口。
 * 暂停期间没有采样点,横轴用的是活动时间,所以折线不会出现空档。
 */

const WIDTH = 1200;
const HEIGHT = 200;
const PAD_LEFT = 48;
const PAD_RIGHT = 16;
const PAD_TOP = 16;
const PAD_BOTTOM = 28;
const MAX_WINDOW_SECONDS = 30;
const MIN_WINDOW_SECONDS = 5;

export interface SpeedChartProps {
  readonly samples: readonly SamplePoint[];
  /** 速度单位:英文 WPM,中文 字/分 */
  readonly unit?: string;
}

function SpeedChart({ samples, unit = 'WPM' }: SpeedChartProps): ReactElement {
  const latest = samples.length > 0 ? (samples[samples.length - 1]?.t ?? 0) : 0;
  const latestSeconds = latest / 1_000;
  const spanSeconds = Math.min(
    MAX_WINDOW_SECONDS,
    Math.max(MIN_WINDOW_SECONDS, Math.ceil(latestSeconds)),
  );
  const startSeconds = Math.max(0, latestSeconds - spanSeconds);

  const visible = samples.filter((sample) => sample.t / 1_000 >= startSeconds);
  const peak = Math.max(10, ...visible.map((sample) => sample.speed));
  const maxSpeed = Math.max(60, Math.ceil(peak / 20) * 20);

  const plotWidth = WIDTH - PAD_LEFT - PAD_RIGHT;
  const plotHeight = HEIGHT - PAD_TOP - PAD_BOTTOM;

  const points = visible.map((sample) => {
    const x = PAD_LEFT + ((sample.t / 1_000 - startSeconds) / spanSeconds) * plotWidth;
    const y = PAD_TOP + (1 - sample.speed / maxSpeed) * plotHeight;
    return { x, y };
  });

  const linePoints = points.map((point) => `${point.x.toFixed(2)},${point.y.toFixed(2)}`).join(' ');
  const lastPoint = points[points.length - 1];
  const firstPoint = points[0];
  const baseline = HEIGHT - PAD_BOTTOM;
  const areaPath =
    firstPoint && lastPoint
      ? `M ${firstPoint.x.toFixed(2)} ${baseline} L ${points
          .map((point) => `${point.x.toFixed(2)} ${point.y.toFixed(2)}`)
          .join(' L ')} L ${lastPoint.x.toFixed(2)} ${baseline} Z`
      : '';

  const latestSpeed = visible.length > 0 ? (visible[visible.length - 1]?.speed ?? 0) : null;

  return (
    <section className="chart" aria-label="实时速度折线">
      <div className="chart__head">
        <span className="chart__title">节奏</span>
        <span className="chart__now">
          {latestSpeed === null ? '—' : `${Math.round(latestSpeed)} ${unit}`}
        </span>
      </div>

      <div className="chart__plot">
        <svg
          className="chart__svg"
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          role="img"
          aria-label={
            latestSpeed === null
              ? '还没有速度数据，开始输入后按秒记录'
              : `当前每秒净速度约 ${Math.round(latestSpeed)} ${unit}`
          }
        >
          <defs>
            <linearGradient id="speed-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" className="chart__stop-top" />
              <stop offset="100%" className="chart__stop-bottom" />
            </linearGradient>
          </defs>

          {[0, 0.5, 1].map((ratio) => {
            const y = PAD_TOP + ratio * plotHeight;
            const value = Math.round(maxSpeed * (1 - ratio));
            return (
              <g key={ratio}>
                <line
                  x1={PAD_LEFT}
                  y1={y}
                  x2={WIDTH - PAD_RIGHT}
                  y2={y}
                  className="chart__grid"
                  strokeWidth="1"
                  strokeDasharray={ratio === 1 ? '0' : '3 5'}
                />
                <text
                  x={PAD_LEFT - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="chart__axis-label"
                >
                  {value}
                </text>
              </g>
            );
          })}

          {areaPath.length > 0 ? <path d={areaPath} className="chart__area" /> : null}

          {points.length > 1 ? (
            <polyline
              points={linePoints}
              className="chart__line"
              fill="none"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : null}

          {lastPoint ? (
            <circle
              cx={lastPoint.x}
              cy={lastPoint.y}
              r="3.5"
              className="chart__dot"
              strokeWidth="2"
            />
          ) : null}

          <text x={PAD_LEFT} y={HEIGHT - 6} className="chart__axis-label" textAnchor="start">
            {Math.round(startSeconds)}s
          </text>
          <text
            x={WIDTH - PAD_RIGHT}
            y={HEIGHT - 6}
            className="chart__axis-label"
            textAnchor="end"
          >
            {Math.round(startSeconds + spanSeconds)}s
          </text>
        </svg>
      </div>
    </section>
  );
}

export default memo(SpeedChart);

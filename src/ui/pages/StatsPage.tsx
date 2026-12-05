import { useEffect, useState, type ReactElement } from 'react';

import {
  buildDailyStats,
  buildPersonalBestBoards,
  buildPracticeStreak,
  summarizePractice,
} from '../../core/stats';
import type { Session } from '../../core/types';
import { listSessions } from '../../storage/sessions';
import BackHomeLink from '../components/BackHomeLink';
import PageCompanion from '../components/PageCompanion';
import PersonalBestBoard from '../components/PersonalBestBoard';
import PlaceholderCard from '../components/PlaceholderCard';
import StatsHeatmap from '../components/StatsHeatmap';
import StatsTrendChart from '../components/StatsTrendChart';
import { usePracticeStore } from '../state/practice-store';

/**
 * 统计页(M4)。
 *
 * 记录少于 10 条时保留冻结的占位文案,不画半空的图;
 * 达到 10 条后展示:连续练习、趋势(7/30/90 天 + 7 日滑动平均)、
 * 练习日历热力图、中英分开的 PB 榜。
 */

const RANGES = [7, 30, 90] as const;
type StatsRange = (typeof RANGES)[number];

/** 热力图展示最近一年 */
const HEATMAP_DAYS = 365;

/** 少于这个记录数不展示统计 */
const MIN_SESSIONS = 10;

/** 练习时长:不足 1 分钟、分钟、小时 */
function formatPracticeTime(durationMs: number): string {
  if (durationMs <= 0) return '0 分钟';

  const totalMinutes = Math.round(durationMs / 60_000);
  if (totalMinutes < 1) return '不到 1 分钟';
  if (totalMinutes < 60) return `${totalMinutes} 分钟`;

  const hours = Math.floor(totalMinutes / 60);
  const rest = totalMinutes % 60;
  return rest === 0 ? `${hours} 小时` : `${hours} 小时 ${rest} 分`;
}

export default function StatsPage(): ReactElement {
  const [sessions, setSessions] = useState<readonly Session[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [range, setRange] = useState<StatsRange>(30);

  useEffect(() => {
    let cancelled = false;
    setSessions(null);
    setError(null);

    const load = async (): Promise<void> => {
      try {
        // 刚打完的局可能仍在写入;先等它落库再读
        await usePracticeStore.getState().awaitPendingSave();
        const rows = await listSessions();
        if (cancelled) return;
        setSessions(rows);
      } catch (loadError: unknown) {
        console.error('读取统计记录失败', loadError);
        if (!cancelled) {
          setError('读取本机练习记录失败，请确认浏览器允许本地存储。');
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [reloadToken]);

  const now = Date.now();
  const rows = sessions ?? [];
  const summary = summarizePractice(rows);
  const streak = buildPracticeStreak(rows, now);
  const enTrend = buildDailyStats(rows, range, now, 'en');
  const zhTrend = buildDailyStats(rows, range, now, 'zh');
  const heatDays = buildDailyStats(rows, HEATMAP_DAYS, now);
  const activeHeatDays = heatDays.filter((day) => day.sessions > 0).length;
  const boards = buildPersonalBestBoards(rows);

  return (
    <section className="page stats-page page--companion">
      <div className="page__nav">
        <BackHomeLink />
      </div>

      <div className="page__head">
        <h1 className="page__title">统计</h1>
      </div>

      {error !== null ? (
        <div className="card data-empty">
          <h2 className="data-empty__title">读取失败</h2>
          <p className="data-empty__text">{error}</p>
          <button
            type="button"
            className="button button--primary"
            onClick={() => {
              setReloadToken((value) => value + 1);
            }}
          >
            重试
          </button>
        </div>
      ) : sessions === null ? (
        <div className="card data-loading" role="status">
          正在读取本机记录…
        </div>
      ) : sessions.length < MIN_SESSIONS ? (
        <PlaceholderCard
          title="菜就多练 (ง •̀_•́)ง"
          note="有 10 条以上记录后，显示统计数据"
          items={[
            '最近 7 / 30 / 90 天日均净速度，带 7 日滑动平均',
            '练习日历热力图与连续练习天数',
            '中英分口径的 PB 榜：英文 WPM、中文 字/分',
            '最常打错的键与最慢的键',
          ]}
        />
      ) : (
        <>
          <div className="stats-summary" data-testid="stats-summary">
            <div className="stats-summary__item">
              <span className="stats-summary__label">连续练习</span>
              <span className="stats-summary__value">
                {streak.current}
                <small>天</small>
              </span>
              <span className="stats-summary__note">最长 {streak.longest} 天</span>
            </div>

            <div className="stats-summary__item">
              <span className="stats-summary__label">练习天数</span>
              <span className="stats-summary__value">
                {summary.practiceDays}
                <small>天</small>
              </span>
              <span className="stats-summary__note">有记录的不同日期</span>
            </div>

            <div className="stats-summary__item">
              <span className="stats-summary__label">总记录</span>
              <span className="stats-summary__value">
                {summary.totalSessions}
                <small>局</small>
              </span>
              <span className="stats-summary__note">
                其中 {summary.ratedSessions} 局有评级
              </span>
            </div>

            <div className="stats-summary__item">
              <span className="stats-summary__label">练习时长</span>
              <span className="stats-summary__value stats-summary__value--text">
                {formatPracticeTime(summary.totalPracticeMs)}
              </span>
              <span className="stats-summary__note">有效输入时长</span>
            </div>
          </div>

          <section
            className="stats-card"
            data-testid="stats-trend-card"
            data-range={range}
          >
            <header className="stats-card__head">
              <div>
                <h2 className="stats-card__title">净速度趋势</h2>
                <p className="stats-card__note">
                  最近 {range} 天的日均净速度，带 7 日滑动平均
                </p>
              </div>

              <div className="segmented stats-range" role="group" aria-label="统计时间范围">
                {RANGES.map((value) => (
                  <button
                    key={value}
                    type="button"
                    className={
                      value === range
                        ? 'segmented__item segmented__item--active'
                        : 'segmented__item'
                    }
                    aria-pressed={value === range}
                    data-testid={`stats-range-${value}`}
                    onClick={() => {
                      setRange(value);
                    }}
                  >
                    {value} 天
                  </button>
                ))}
              </div>
            </header>

            <div className="stats-trend-grid">
              <section className="stats-trend-panel" data-testid="stats-trend-en">
                <header className="stats-trend-panel__head">
                  <h3 className="stats-trend-panel__title">英文</h3>
                  <span className="stats-trend-panel__unit">WPM</span>
                </header>
                <StatsTrendChart language="en" days={enTrend} />
              </section>

              <section className="stats-trend-panel" data-testid="stats-trend-zh">
                <header className="stats-trend-panel__head">
                  <h3 className="stats-trend-panel__title">中文</h3>
                  <span className="stats-trend-panel__unit">字/分</span>
                </header>
                <StatsTrendChart language="zh" days={zhTrend} />
              </section>
            </div>
          </section>

          <section className="stats-card" data-testid="stats-heatmap-card">
            <header className="stats-card__head">
              <div>
                <h2 className="stats-card__title">练习日历</h2>
                <p className="stats-card__note">最近一年，按当天有效练习时长着色</p>
              </div>
              <span className="stats-card__aside">{activeHeatDays} 天有记录</span>
            </header>

            <StatsHeatmap days={heatDays} />
          </section>

          <section className="stats-pb" data-testid="stats-pb">
            <header className="stats-pb__head">
              <h2 className="stats-pb__title">PB 榜</h2>
              <span className="stats-pb__note">只统计 ≥15 秒的局，中英分开</span>
            </header>

            <div className="stats-pb__grid">
              {boards.map((board) => (
                <PersonalBestBoard key={board.language} board={board} />
              ))}
            </div>
          </section>
        </>
      )}

      <PageCompanion />
    </section>
  );
}

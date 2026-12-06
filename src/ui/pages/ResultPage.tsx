import {
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type ReactElement,
} from 'react';

import {
  isPersonalBest,
  sessionBucketKey,
  summarizePersonalBest,
} from '../../core/history';
import type { Session, StarRating } from '../../core/types';
import { deleteSession, listSessions } from '../../storage/sessions';
import BackHomeLink from '../components/BackHomeLink';
import PageCompanion from '../components/PageCompanion';
import { StarIcon } from '../components/PracticeIcons';
import SwipeableHistoryRow from '../components/SwipeableHistoryRow';
import { formatDuration, formatSessionLabel, formatStartedAt } from '../format';
import { navigate } from '../router';
import { usePracticeStore } from '../state/practice-store';

/**
 * 结果页:最新一局 + 全部历史。
 *
 * 四项指标直接读 Session 里存的未取整值,展示格式与打字页实时指标一致,
 * 因此「结果页 vs 练习中实时值」不会因为四舍五入口径不同而对不上。
 * PB 从历史记录现算,不单独物化;导入历史即可还原 PB。
 */

function StarRow({
  stars,
  className = '',
}: {
  readonly stars: StarRating | null;
  readonly className?: string;
}): ReactElement {
  if (stars === null) {
    return <span className={`${className} star-row star-row--short`}>局太短</span>;
  }

  return (
    <span className={`${className} star-row`} role="img" aria-label={`${stars} 星`}>
      {[0, 1, 2, 3, 4].map((index) => {
        const filled = index < stars;
        return (
          <span
            className={filled ? 'star star--on' : 'star'}
            key={index}
            style={{ '--i': index } as CSSProperties}
          >
            <StarIcon filled={filled} />
          </span>
        );
      })}
    </span>
  );
}

function formatConsistency(value: number | null): string {
  return value === null ? '—' : String(Math.round(value));
}

export default function ResultPage(): ReactElement {
  const [sessions, setSessions] = useState<readonly Session[] | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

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
        setSelectedId((current) => {
          if (current !== null && rows.some((session) => session.id === current)) {
            return current;
          }
          return rows[0]?.id ?? null;
        });
      } catch (loadError: unknown) {
        console.error('读取历史记录失败', loadError);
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

  const selected = useMemo(
    () => sessions?.find((session) => session.id === selectedId) ?? null,
    [sessions, selectedId],
  );

  const bucketBest = useMemo(() => {
    if (selected === null || sessions === null) return null;
    const key = sessionBucketKey(selected);
    return summarizePersonalBest(sessions.filter((session) => sessionBucketKey(session) === key));
  }, [selected, sessions]);

  const record = useMemo(() => {
    if (selected === null || sessions === null) return false;
    return isPersonalBest(selected, sessions);
  }, [selected, sessions]);

  const handleDelete = async (id: string): Promise<void> => {
    if (deletingId !== null || sessions === null) return;

    setDeletingId(id);
    setDeleteError(null);

    try {
      await deleteSession(id);
      const next = sessions.filter((session) => session.id !== id);
      setSessions(next);
      setOpenId(null);

      if (selectedId === id) {
        setSelectedId(next[0]?.id ?? null);
      }
    } catch (deleteFailure: unknown) {
      console.error('删除记录失败', deleteFailure);
      setDeleteError('删除失败，请稍后重试。');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="page result-page page--companion">
      <div className="page__nav">
        <BackHomeLink />
      </div>

      <div className="page__head">
        <h1 className="page__title">结果</h1>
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
      ) : sessions.length === 0 ? (
        <div className="card data-empty">
          <h2 className="data-empty__title">还没有练习记录 (・ω・)</h2>
          <div className="data-empty__actions">
            <button
              type="button"
              className="button button--primary"
              onClick={() => {
                usePracticeStore.getState().setLanguage('en');
                navigate('/levels');
              }}
            >
              去英文关卡
            </button>
            <button
              type="button"
              className="button"
              onClick={() => {
                usePracticeStore.getState().setLanguage('zh');
                navigate('/levels');
              }}
            >
              去中文关卡
            </button>
          </div>
        </div>
      ) : selected !== null ? (
        <>
          <article className="result-detail" aria-labelledby="result-detail-title">
            <header className="result-detail__head">
              <div className="result-detail__heading">
                <span className="result-detail__eyebrow">{formatSessionLabel(selected)}</span>
                <h2 className="result-detail__title" id="result-detail-title">
                  本局成绩
                </h2>
                <span className="result-detail__date">
                  {formatStartedAt(selected.startedAt)} · 用时 {formatDuration(selected.durationMs)}
                </span>
              </div>

              <div className="result-detail__stars">
                <StarRow stars={selected.stars} />
                {record ? <span className="record-badge">新纪录</span> : null}
              </div>
            </header>

            <div className="result-detail__metrics">
              <div className="result-detail__metric">
                <span className="result-detail__metric-value" data-testid="result-wpm">
                  {Math.round(selected.wpm)}
                </span>
                <span className="result-detail__metric-label">
                  {selected.language === 'zh' ? '字/分' : '净 WPM'}
                </span>
              </div>
              <div className="result-detail__metric">
                <span className="result-detail__metric-value" data-testid="result-accuracy">
                  {Math.round(selected.accuracy)}%
                </span>
                <span className="result-detail__metric-label">准确率</span>
              </div>
              <div className="result-detail__metric">
                <span className="result-detail__metric-value" data-testid="result-consistency">
                  {formatConsistency(selected.consistency)}
                </span>
                <span className="result-detail__metric-label">一致性</span>
              </div>
              <div className="result-detail__metric">
                <span className="result-detail__metric-value" data-testid="result-kps">
                  {selected.kps.toFixed(1)}
                </span>
                <span className="result-detail__metric-label">每秒击键 KPS</span>
              </div>
            </div>

            <div className="result-detail__meta">
              <span>
                原始 {selected.language === 'zh' ? '字/分' : 'WPM'}{' '}
                <b>{Math.round(selected.rawWpm)}</b>
              </span>
              <span>
                错误 <b>{selected.errors}</b>
              </span>
              <span>
                提交字符 <b>{selected.submittedChars}</b>
              </span>
              {selected.language === 'zh' && selected.zhMode !== undefined ? (
                <span>{selected.zhMode === 'pinyin' ? '拼音模式' : '汉字模式'}</span>
              ) : null}
            </div>

            {selected.runKind === 'drill' ? null : (
              <div className="result-detail__pb">
                <span className="result-detail__pb-label">
                  {selected.runKind === 'level' ? '本关历史最佳' : '本模式历史最佳'}
                </span>
                {bucketBest === null ? (
                  <span className="result-detail__pb-empty">
                    还没有可比较的成绩（不足 15 秒的局不参与 PB）
                  </span>
                ) : (
                  <>
                    <span>
                      净速度 <b>{Math.round(bucketBest.bestWpm)}</b>{' '}
                      {selected.language === 'zh' ? '字/分' : 'WPM'}
                    </span>
                    <span>
                      准确率 <b>{Math.round(bucketBest.bestAccuracy)}%</b>
                    </span>
                    <span>
                      KPS <b>{bucketBest.bestKps.toFixed(1)}</b>
                    </span>
                    <span>
                      {bucketBest.bestStars === null ? '—' : `${bucketBest.bestStars} 星`}
                    </span>
                    <span className="result-detail__pb-count">
                      {bucketBest.sessions} 局有评级
                    </span>
                  </>
                )}
              </div>
            )}
          </article>

          <section className="history" aria-labelledby="history-title">
            <header className="history__head">
              <h2 className="history__title" id="history-title">
                历史记录
              </h2>
              <span className="history__count">共 {sessions.length} 条</span>
            </header>

            {deleteError !== null ? (
              <p className="data-status data-status--error" role="status">
                {deleteError}
              </p>
            ) : null}

            <ol className="history__list">
              {sessions.map((session) => (
                <SwipeableHistoryRow
                  key={session.id}
                  session={session}
                  active={session.id === selectedId}
                  open={openId === session.id}
                  deleting={deletingId === session.id}
                  onOpen={(nextOpen) => {
                    setOpenId(nextOpen ? session.id : null);
                  }}
                  onSelect={(id) => {
                    setSelectedId(id);
                    setOpenId(null);
                  }}
                  onDelete={(id) => {
                    void handleDelete(id);
                  }}
                />
              ))}
            </ol>
          </section>
        </>
      ) : null}

      <PageCompanion key={selected?.id ?? 'empty'} />
    </section>
  );
}

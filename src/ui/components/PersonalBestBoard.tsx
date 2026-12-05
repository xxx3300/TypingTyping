import type { ReactElement } from 'react';

import type { LanguagePersonalBestBoard } from '../../core/stats';

/**
 * 一种语言的 PB 榜。
 *
 * 分桶沿用 M2:无尽模式一个桶,闯关每关一个桶。
 * 中英分别渲染两张卡片,不把两种速度单位放进同一张榜。
 */

function starsText(stars: number | null): string {
  return stars === null ? '—' : `${stars} 星`;
}

export interface PersonalBestBoardProps {
  readonly board: LanguagePersonalBestBoard;
}

export default function PersonalBestBoard({
  board,
}: PersonalBestBoardProps): ReactElement {
  const isChinese = board.language === 'zh';
  const unit = isChinese ? '字/分' : 'WPM';
  const title = isChinese ? '中文 PB' : '英文 PB';

  return (
    <article className="pb-board" data-testid={`pb-board-${board.language}`}>
      <header className="pb-board__head">
        <div>
          <h3 className="pb-board__title">{title}</h3>
          <p className="pb-board__note">{board.ratedSessions} 局有评级</p>
        </div>
        <span className="pb-board__unit">{unit}</span>
      </header>

      {board.ratedSessions === 0 ? (
        <div className="stats-empty stats-empty--compact">
          <span className="stats-empty__title">还没有有评级的记录</span>
        </div>
      ) : (
        <>
          {board.endless === null ? (
            <p className="pb-board__empty">无尽模式还没有有评级的记录</p>
          ) : (
            <div
              className="pb-feature"
              data-testid={`pb-${board.language}-endless`}
              title={`${board.endless.sessions} 局有评级`}
            >
              <div className="pb-feature__main">
                <span className="pb-feature__label">无尽模式</span>
                <span className="pb-feature__speed">
                  {Math.round(board.endless.bestWpm)}
                  <small>{unit}</small>
                </span>
              </div>
              <div className="pb-feature__meta">
                <span>准确率 {Math.round(board.endless.bestAccuracy)}%</span>
                <span>{starsText(board.endless.bestStars)}</span>
                <span>KPS {board.endless.bestKps.toFixed(1)}</span>
              </div>
            </div>
          )}

          <h4 className="pb-board__subtitle">闯关</h4>

          {board.levels.length === 0 ? (
            <p className="pb-board__empty">闯关还没有有评级的记录</p>
          ) : (
            <div className="pb-levels">
              {board.levels.map(({ levelId, best }) => (
                <div
                  className="pb-level"
                  key={levelId}
                  data-testid={`pb-${board.language}-level-${levelId}`}
                  title={`${best.sessions} 局有评级 · KPS ${best.bestKps.toFixed(1)}`}
                >
                  <span className="pb-level__label">第 {levelId} 关</span>
                  <span className="pb-level__speed">
                    {Math.round(best.bestWpm)}
                    <small>{unit}</small>
                  </span>
                  <span className="pb-level__meta">
                    {Math.round(best.bestAccuracy)}% · {starsText(best.bestStars)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </article>
  );
}

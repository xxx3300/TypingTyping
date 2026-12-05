import type { ReactElement } from 'react';

import type { LanguagePersonalBestBoard, LevelPersonalBest } from '../../core/stats';

/**
 * 一种语言的 PB 榜。
 *
 * 分桶沿用 M2:无尽模式一个桶,闯关每关一个桶。
 * 页面只展示无尽 + 最快的那一关,不逐关铺开;中英分别渲染两张卡片。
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

  let fastestLevel: LevelPersonalBest | null = null;
  for (const level of board.levels) {
    if (fastestLevel === null || level.best.bestWpm > fastestLevel.best.bestWpm) {
      fastestLevel = level;
    }
  }

  return (
    <article className="pb-board" data-testid={`pb-board-${board.language}`}>
      <header className="pb-board__head">
        <h3 className="pb-board__title">{title}</h3>
        <span className="pb-board__unit">{unit}</span>
      </header>

      {board.ratedSessions === 0 ? (
        <div className="stats-empty stats-empty--compact">
          <span className="stats-empty__title">暂无 PB</span>
        </div>
      ) : (
        <>
          {board.endless === null ? (
            <p className="pb-board__empty">无尽模式暂无 PB</p>
          ) : (
            <div
              className="pb-feature"
              data-testid={`pb-${board.language}-endless`}
              title={`${board.endless.sessions} 局`}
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

          {fastestLevel === null ? (
            <p className="pb-board__empty">闯关暂无 PB</p>
          ) : (
            <div
              className="pb-feature"
              data-testid={`pb-${board.language}-level-${fastestLevel.levelId}`}
              title={`${fastestLevel.best.sessions} 局 · KPS ${fastestLevel.best.bestKps.toFixed(1)}`}
            >
              <div className="pb-feature__main">
                <span className="pb-feature__label">第 {fastestLevel.levelId} 关</span>
                <span className="pb-feature__speed">
                  {Math.round(fastestLevel.best.bestWpm)}
                  <small>{unit}</small>
                </span>
              </div>
              <div className="pb-feature__meta">
                <span>准确率 {Math.round(fastestLevel.best.bestAccuracy)}%</span>
                <span>{starsText(fastestLevel.best.bestStars)}</span>
                <span>KPS {fastestLevel.best.bestKps.toFixed(1)}</span>
              </div>
            </div>
          )}
        </>
      )}
    </article>
  );
}

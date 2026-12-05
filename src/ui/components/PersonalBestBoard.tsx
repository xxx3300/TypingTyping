import type { ReactElement } from 'react';

import type { LanguagePersonalBestBoard, LevelPersonalBest } from '../../core/stats';

/**
 * 一种语言的 PB 榜。
 *
 * 每个模式固定一块主题色方框：闯关模式 + 自定义模式。
 * 没有成绩也保留方框，只把内容换成「暂无 PB」；中英分别渲染两张卡片。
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

      <section className="pb-mode">
        <h4 className="pb-board__subtitle">闯关模式</h4>
        {fastestLevel === null ? (
          <div
            className="pb-feature pb-feature--empty"
            data-testid={`pb-${board.language}-level-empty`}
          >
            <span>暂无 PB</span>
          </div>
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
      </section>

      <section className="pb-mode">
        <h4 className="pb-board__subtitle">自定义模式</h4>
        {board.custom === null ? (
          <div
            className="pb-feature pb-feature--empty"
            data-testid={`pb-${board.language}-custom-empty`}
          >
            <span>暂无 PB</span>
          </div>
        ) : (
          <div
            className="pb-feature"
            data-testid={`pb-${board.language}-custom`}
            title={`${board.custom.sessions} 局`}
          >
            <div className="pb-feature__main">
              <span className="pb-feature__label">当前文本</span>
              <span className="pb-feature__speed">
                {Math.round(board.custom.bestWpm)}
                <small>{unit}</small>
              </span>
            </div>
            <div className="pb-feature__meta">
              <span>准确率 {Math.round(board.custom.bestAccuracy)}%</span>
              <span>{starsText(board.custom.bestStars)}</span>
              <span>KPS {board.custom.bestKps.toFixed(1)}</span>
            </div>
          </div>
        )}
      </section>
    </article>
  );
}

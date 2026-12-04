import type { ReactElement } from 'react';

import { SettingsIcon } from '../components/PracticeIcons';
import { navigate } from '../router';

/**
 * 首页:品牌 + 小玩偶气泡 + 语言入口 + 小号结果/统计。
 *
 * 不再有全局导航。小玩偶形象后续替换,这里先放占位;气泡文案来自内置文案。
 * 结果 / 统计做成小入口,尺寸明显小于语言卡片。
 */
const MASCOT_LINE = '今天也来练十分钟吧。';

export default function HomePage(): ReactElement {
  return (
    <section className="home">
      <div className="home__top">
        <button
          type="button"
          className="icon-button"
          aria-label="设置"
          title="设置"
          onClick={() => {
            navigate('/settings');
          }}
        >
          <SettingsIcon />
        </button>
      </div>

      <header className="home__hero">
        <h1 className="home__brand">TypingTyping</h1>

        <div className="home__mascot-row">
          {/* 占位小玩偶:后续替换成设计好的形象图片 */}
          <div className="home__mascot" aria-hidden="true">
            <span className="home__mascot-mouth" />
          </div>

          <div className="home__bubble-wrap">
            <div className="home__bubble" role="status">
              {MASCOT_LINE}
            </div>
          </div>
        </div>
      </header>

      <div className="language-grid">
        <button
          type="button"
          className="language-card language-card--en"
          onClick={() => {
            navigate('/levels');
          }}
        >
          <span className="language-card__code" aria-hidden="true">
            EN
          </span>
          <span className="language-card__title">英文打字</span>
        </button>

        <button
          type="button"
          className="language-card language-card--zh"
          disabled
          title="中文输入法与拼音将在 M3 接入"
        >
          <span className="language-card__code" aria-hidden="true">
            中
          </span>
          <span className="language-card__title">中文打字</span>
          <span className="language-card__badge">M3 接入</span>
        </button>
      </div>

      <div className="home__links">
        <button
          type="button"
          className="home__link"
          onClick={() => {
            navigate('/result');
          }}
        >
          结果
        </button>
        <button
          type="button"
          className="home__link"
          onClick={() => {
            navigate('/stats');
          }}
        >
          统计
        </button>
      </div>
    </section>
  );
}

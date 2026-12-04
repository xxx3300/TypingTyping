import type { ReactElement } from 'react';

import { SettingsIcon } from '../components/PracticeIcons';
import { navigate } from '../router';

/**
 * 首页:品牌 + 半身小玩偶气泡 + 语言入口 + 小号结果/统计。
 *
 * 玩偶形象后续替换,这里先放半身占位;它的下缘直接贴在语言卡上边框,
 * 看起来像从卡片后面探出来。气泡文案来自内置文案。
 * 结果 / 统计做成小入口,尺寸明显小于语言卡片。
 */
const MASCOT_LINE = '今天也来练十分钟吧,练完记得站起来活动一下。';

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
      </header>

      <div className="home__practice">
        <div className="home__pet-stage">
          <div className="home__bubble-wrap">
            <div className="home__bubble" role="status">
              {MASCOT_LINE}
            </div>
            <span className="home__bubble-dot" aria-hidden="true" />
          </div>

          {/* 半身占位:后续替换成设计好的形象图片,底部保持贴住卡片上边框 */}
          <div className="home__pet" aria-hidden="true">
            <div className="home__pet-body" />
            <div className="home__pet-head">
              <span className="home__pet-eye home__pet-eye--left" />
              <span className="home__pet-eye home__pet-eye--right" />
              <span className="home__pet-mouth" />
            </div>
          </div>
        </div>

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

import { useEffect, useState, type ReactElement } from 'react';

import { SettingsIcon } from '../components/PracticeIcons';
import { navigate } from '../router';

/**
 * 首页:品牌 + 半身小玩偶气泡 + 语言入口 + 小号结果/统计。
 *
 * 玩偶形象后续替换,这里先放半身占位;它的下缘直接贴在语言卡上边框。
 * 气泡按预设文案循环:显示一段时间后淡出,隔一段时间再换下一条;
 * 每次出现时小圆点、中圆点、大文本框从下往上依次弹出。
 * 结果 / 统计做成小入口,尺寸明显小于语言卡片。
 */
const MASCOT_LINES = [
  '欢迎回来，今天也来练十分钟吧，练完记得活动一下。',
  '先求准，再求快，别急着冲。',
  '打完一局，站起来活动一下手腕。',
  '每天十分钟，手感会慢慢回来的。',
  '卡住的时候，先深呼吸，再继续。',
] as const;

const BUBBLE_SHOW_MS = 60_000;
const BUBBLE_OUT_MS = 320;
const BUBBLE_HIDDEN_MS = 3600;

type BubblePhase = 'in' | 'out' | 'off';

export default function HomePage(): ReactElement {
  const [bubblePhase, setBubblePhase] = useState<BubblePhase>('in');
  const [bubbleIndex, setBubbleIndex] = useState(0);

  useEffect(() => {
    let timer: number;

    if (bubblePhase === 'in') {
      timer = window.setTimeout(() => {
        setBubblePhase('out');
      }, BUBBLE_SHOW_MS);
    } else if (bubblePhase === 'out') {
      timer = window.setTimeout(() => {
        setBubblePhase('off');
      }, BUBBLE_OUT_MS);
    } else {
      timer = window.setTimeout(() => {
        setBubbleIndex((index) => (index + 1) % MASCOT_LINES.length);
        setBubblePhase('in');
      }, BUBBLE_HIDDEN_MS);
    }

    return () => {
      window.clearTimeout(timer);
    };
  }, [bubblePhase]);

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
          {bubblePhase !== 'off' && (
            <div
              className={
                bubblePhase === 'out'
                  ? 'home__bubble-stack is-out'
                  : 'home__bubble-stack'
              }
              role="status"
              aria-live="polite"
              key={bubbleIndex}
            >
              <div className="home__bubble">{MASCOT_LINES[bubbleIndex]}</div>
              <span
                className="home__bubble-dot home__bubble-dot--mid"
                aria-hidden="true"
              />
              <span
                className="home__bubble-dot home__bubble-dot--small"
                aria-hidden="true"
              />
            </div>
          )}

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

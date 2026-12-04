import type { ReactElement } from 'react';

import BackHomeLink from '../components/BackHomeLink';
import ThemeSwitcher from '../components/ThemeSwitcher';
import { navigate } from '../router';
import { usePracticeStore } from '../state/practice-store';

/**
 * 设置页。M0 只实到「能用的部分」:主题切换。
 * 数据相关入口先占位并禁用,等 M2 存档落地后再接上真实逻辑
 * (清除数据的完整路径提示、二次确认、延迟删除进程都在 AGENTS.md 6.2 里锁死)。
 */
export default function SettingsPage(): ReactElement {
  const hasStarted = usePracticeStore((state) => state.engine.startedAt !== null);

  return (
    <section className="page">
      <div className="page__nav">
        <BackHomeLink />
        {hasStarted ? (
          <button
            type="button"
            className="back-home"
            onClick={() => {
              navigate('/practice');
            }}
          >
            返回练习
          </button>
        ) : null}
      </div>

      <div className="page__head">
        <h1 className="page__title">设置</h1>
        <p className="page__desc">外观现在就能调;数据相关入口等存档做完再开放。</p>
      </div>

      <div className="card">
        <h2 className="card__title">外观</h2>
        <div className="card__row">
          <div>
            <div className="card__label">主题</div>
            <div className="card__hint">跟随系统时,系统切换深浅色会立即生效</div>
          </div>
          <ThemeSwitcher />
        </div>
      </div>

      <div className="card">
        <h2 className="card__title">数据</h2>
        <div className="card__row">
          <div>
            <div className="card__label">导出全部数据</div>
            <div className="card__hint">单个 JSON 文件,跨设备迁移的唯一手段</div>
          </div>
          <button type="button" className="button" disabled>
            即将可用
          </button>
        </div>
        <div className="card__row">
          <div>
            <div className="card__label">清除所有用户数据</div>
            <div className="card__hint">会删除整个 %APPDATA%\TypingTyping 目录,包括缓存与日志</div>
          </div>
          <button type="button" className="button button--danger" disabled>
            即将可用
          </button>
        </div>
      </div>

      <p className="page__foot">TypingTyping 0.1.0 · 本地优先,不联网、不上传、不埋点</p>
    </section>
  );
}

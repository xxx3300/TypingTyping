import type { ReactElement } from 'react';

import BackHomeLink from '../components/BackHomeLink';
import PageCompanion from '../components/PageCompanion';
import PlaceholderCard from '../components/PlaceholderCard';

/** 统计页。M4 起画趋势与热力图(手写 SVG,不引图表库) */
export default function StatsPage(): ReactElement {
  return (
    <section className="page page--companion">
      <BackHomeLink />

      <div className="page__head">
        <h1 className="page__title">统计</h1>
      </div>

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

      <PageCompanion />
    </section>
  );
}

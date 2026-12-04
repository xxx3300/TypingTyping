import type { ReactElement } from 'react';

import BackHomeLink from '../components/BackHomeLink';
import PlaceholderCard from '../components/PlaceholderCard';

/** 结果页。M2 起展示刚结束一局的完整成绩 */
export default function ResultPage(): ReactElement {
  return (
    <section className="page">
      <BackHomeLink />

      <div className="page__head">
        <h1 className="page__title">结果</h1>
        <p className="page__desc">每打完一局,成绩落一条记录,当场告诉你比上次快了多少。</p>
      </div>

      <PlaceholderCard
        badge="M2 · 存档与结果"
        title="这一局的成绩单还没数据可显示"
        items={[
          '净速度 / 原始速度 / 准确率 / 一致性四项并列',
          '逐键错误分布,指出最常打错的键',
          '个人最佳(PB)对比与破纪录提示',
          '刷新页面后历史记录仍在',
        ]}
      />
    </section>
  );
}

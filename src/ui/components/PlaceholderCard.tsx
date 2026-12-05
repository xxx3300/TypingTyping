import type { ReactElement } from 'react';

/**
 * 里程碑占位卡片。
 *
 * M0 只有骨架,四个页面都用它交代「这一页将来放什么、哪个里程碑可用」,
 * 不做假的可用按钮,避免看起来完整但点了没反应。
 */
export interface PlaceholderCardProps {
  /** 里程碑标记,例如「M1 · 英文引擎」;不传则不显示 */
  readonly badge?: string;
  readonly title: string;
  /** 标题下的一行注释 */
  readonly note?: string;
  /** 该页将来的关键能力 */
  readonly items: readonly string[];
}

export default function PlaceholderCard({
  badge,
  title,
  note,
  items,
}: PlaceholderCardProps): ReactElement {
  return (
    <section className="placeholder">
      {badge ? <span className="placeholder__badge">{badge}</span> : null}
      <h2 className="placeholder__title">{title}</h2>
      {note ? <p className="placeholder__note">{note}</p> : null}
      <ul className="placeholder__list">
        {items.map((item) => (
          <li className="placeholder__item" key={item}>
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}

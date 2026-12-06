import type { ReactElement } from 'react';

import { drillTextsFor } from '../../content';
import {
  DRILL_CATEGORY_TITLES,
  drillGroupsFor,
} from '../../core/drills';
import type { DrillCategory } from '../../core/types';
import BackButton from '../components/BackButton';
import PageCompanion from '../components/PageCompanion';
import { navigate } from '../router';
import { usePracticeStore } from '../state/practice-store';

/**
 * 专项练习页(§10.3)。
 *
 * 按组合分组,每组固定 3 篇文本;点一篇直接开练。
 * 专项成绩单独统计,不进 PB、不进闯关星级。
 */

const ZH_CATEGORIES: readonly DrillCategory[] = ['zh-final', 'zh-initial'];
const EN_CATEGORIES: readonly DrillCategory[] = ['en'];

/** 文本预览:压成一行,过长截断 */
function previewOf(text: string): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  return flat.length > 46 ? `${flat.slice(0, 46)}…` : flat;
}

export default function DrillsPage(): ReactElement {
  const language = usePracticeStore((state) => state.language);
  const startDrill = usePracticeStore((state) => state.startDrill);
  const groups = drillGroupsFor(language);
  const categories = language === 'zh' ? ZH_CATEGORIES : EN_CATEGORIES;

  const openDrill = (textId: string): void => {
    startDrill(textId);
    navigate('/practice');
  };

  return (
    <section className="page drills-page">
      <div className="page__nav">
        <BackButton
          label="返回闯关页"
          onClick={() => {
            navigate('/levels');
          }}
        />
      </div>

      <div className="page__head">
        <h1 className="page__title">专项练习</h1>
      </div>

      {categories.map((category) => {
        const categoryGroups = groups.filter((group) => group.category === category);
        if (categoryGroups.length === 0) return null;

        return (
          <section className="drills-section" key={category}>
            <h2 className="drills-section__title">{DRILL_CATEGORY_TITLES[category]}</h2>

            <div className="drill-grid">
              {categoryGroups.map((group) => {
                const texts = drillTextsFor(group.id);

                return (
                  <article className="drill-card" key={group.id}>
                    <header className="drill-card__head">
                      <h3 className="drill-card__title">{group.label}</h3>
                      <span className="drill-card__count">{texts.length} 篇</span>
                    </header>

                    <ul className="drill-card__texts">
                      {texts.map((text, index) => (
                        <li key={text.id}>
                          <button
                            type="button"
                            className="drill-text"
                            title={previewOf(text.text)}
                            onClick={() => {
                              openDrill(text.id);
                            }}
                          >
                            <span className="drill-text__index" aria-hidden="true">
                              {index + 1}
                            </span>
                            <span className="drill-text__preview">{previewOf(text.text)}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </article>
                );
              })}
            </div>
          </section>
        );
      })}
      <PageCompanion />
    </section>
  );
}

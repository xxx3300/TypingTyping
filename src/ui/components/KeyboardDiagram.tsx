import type { ReactElement } from 'react';

import { fingerForKey, KEYBOARD_ROWS } from '../../core/newbie';

/**
 * 指法键盘示意图。
 *
 * 每个键按标准指法着色；本关新键加高亮与下压示范动画，
 * 已学键保留浅色，未学键留白。跟打时用 activeKey 标出下一个要按的键。
 */

export interface KeyboardDiagramProps {
  /** 本关正在学的两个键 */
  readonly activeKeys?: readonly string[];
  /** 已经学过的键；不传表示只高亮 activeKeys */
  readonly learnedKeys?: ReadonlySet<string>;
  /** 跟打时下一个要按的键；空格 / null 不高亮 */
  readonly activeKey?: string | null;
  /** 跟打页底部的小键盘 */
  readonly compact?: boolean;
}

function keyLabel(key: string): string {
  return key === ';' || key === ',' || key === '.' || key === '/' ? key : key.toUpperCase();
}

export default function KeyboardDiagram({
  activeKeys = [],
  learnedKeys,
  activeKey = null,
  compact = false,
}: KeyboardDiagramProps): ReactElement {
  const newKeys = new Set(activeKeys);
  const active = activeKey === null ? '' : activeKey.toLowerCase();

  return (
    <div
      className={compact ? 'kb kb--compact' : 'kb'}
      role="img"
      aria-label={
        activeKeys.length > 0
          ? `键盘指法示意图，高亮 ${activeKeys.map(keyLabel).join(' 和 ')}`
          : '键盘指法示意图'
      }
    >
      {KEYBOARD_ROWS.map((row, rowIndex) => (
        <div className={`kb__row kb__row--${rowIndex}`} key={rowIndex}>
          {row.map((key) => {
            const mapping = fingerForKey(key);
            const isNew = newKeys.has(key);
            const isLearned = learnedKeys?.has(key) === true;
            const classes = ['kb__key'];
            if (mapping !== null) classes.push(`kb__key--${mapping.hand}`);
            if (isNew) classes.push('kb__key--new');
            else if (isLearned) classes.push('kb__key--learned');
            else classes.push('kb__key--idle');
            if (active === key) classes.push('kb__key--current');

            return (
              <span
                className={classes.join(' ')}
                key={key}
                data-finger={mapping?.finger ?? undefined}
                data-key={key}
              >
                <span className="kb__cap">{keyLabel(key)}</span>
                {key === 'f' || key === 'j' ? (
                  <span className="kb__bump" aria-hidden="true" />
                ) : null}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}

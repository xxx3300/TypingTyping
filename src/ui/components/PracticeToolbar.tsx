import type { ReactElement } from 'react';

import type { ZhMode } from '../../core/types';
import { CompanionIcon, PinyinIcon, RestartIcon, SettingsIcon, StrictIcon } from './PracticeIcons';

/**
 * 打字界面右上角工具栏(§9.5)。
 *
 * M1.1 起保留四个:重新开始 / 严格模式 / 角色显隐 / 设置。
 * M3 中文局在最前面多一个拼音模式开关(图标按钮,不用文字标签)。
 */
export interface PracticeToolbarProps {
  readonly strict: boolean;
  readonly companionVisible: boolean;
  /** 中文局的判分模式;英文局不传,不显示拼音按钮 */
  readonly pinyinMode?: ZhMode;
  readonly onRestart: () => void;
  readonly onToggleStrict: () => void;
  readonly onToggleCompanion: () => void;
  readonly onOpenSettings: () => void;
  readonly onTogglePinyin?: () => void;
}

export default function PracticeToolbar({
  strict,
  companionVisible,
  pinyinMode,
  onRestart,
  onToggleStrict,
  onToggleCompanion,
  onOpenSettings,
  onTogglePinyin,
}: PracticeToolbarProps): ReactElement {
  const pinyinOn = pinyinMode === 'pinyin';

  return (
    <div className="toolbar" role="toolbar" aria-label="练习工具栏">
      {onTogglePinyin !== undefined ? (
        <button
          type="button"
          className={pinyinOn ? 'toolbar__button toolbar__button--on' : 'toolbar__button'}
          onClick={onTogglePinyin}
          aria-label={pinyinOn ? '拼音模式：开' : '拼音模式：关'}
          aria-pressed={pinyinOn}
        >
          <PinyinIcon />
          <span className="toolbar__tip" role="tooltip" aria-hidden="true">
            {pinyinOn ? '拼音模式：开' : '拼音模式：关'}
          </span>
        </button>
      ) : null}

      <button
        type="button"
        className="toolbar__button"
        onClick={onRestart}
        aria-label="重新开始"
      >
        <RestartIcon />
        <span className="toolbar__tip" role="tooltip" aria-hidden="true">
          重新开始
        </span>
      </button>

      <button
        type="button"
        className={strict ? 'toolbar__button toolbar__button--on' : 'toolbar__button'}
        onClick={onToggleStrict}
        aria-label={strict ? '严格模式：开' : '严格模式：关'}
        aria-pressed={strict}
      >
        <StrictIcon />
        <span className="toolbar__tip" role="tooltip" aria-hidden="true">
          {strict ? '严格模式：开' : '严格模式：关'}
        </span>
      </button>

      <button
        type="button"
        className={companionVisible ? 'toolbar__button toolbar__button--on' : 'toolbar__button'}
        onClick={onToggleCompanion}
        aria-label={companionVisible ? '隐藏角色' : '显示角色'}
        aria-pressed={companionVisible}
      >
        <CompanionIcon />
        <span className="toolbar__tip" role="tooltip" aria-hidden="true">
          {companionVisible ? '隐藏角色' : '显示角色'}
        </span>
      </button>

      <button
        type="button"
        className="toolbar__button"
        onClick={onOpenSettings}
        aria-label="设置"
      >
        <SettingsIcon />
        <span className="toolbar__tip" role="tooltip" aria-hidden="true">
          设置
        </span>
      </button>
    </div>
  );
}

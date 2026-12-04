import type { ReactElement } from 'react';

import { CompanionIcon, RestartIcon, SettingsIcon, StrictIcon } from './PracticeIcons';

/**
 * 打字界面右上角工具栏(§9.5)。
 *
 * M1.1 起保留四个:重新开始 / 严格模式 / 角色显隐 / 设置。
 * 图标按钮、中文提示;严格模式开启时图标高亮。
 */
export interface PracticeToolbarProps {
  readonly strict: boolean;
  readonly companionVisible: boolean;
  readonly onRestart: () => void;
  readonly onToggleStrict: () => void;
  readonly onToggleCompanion: () => void;
  readonly onOpenSettings: () => void;
}

export default function PracticeToolbar({
  strict,
  companionVisible,
  onRestart,
  onToggleStrict,
  onToggleCompanion,
  onOpenSettings,
}: PracticeToolbarProps): ReactElement {
  return (
    <div className="toolbar" role="toolbar" aria-label="练习工具栏">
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

import type { ReactElement } from 'react';

import { BackIcon } from './PracticeIcons';
import { navigate } from '../router';

/** 次级页左上角的返回首页按钮 */
export default function BackHomeLink(): ReactElement {
  return (
    <button
      type="button"
      className="back-home"
      aria-label="返回首页"
      onClick={() => {
        navigate('/');
      }}
    >
      <BackIcon />
      <span>首页</span>
    </button>
  );
}

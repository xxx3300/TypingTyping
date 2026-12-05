import type { ReactElement } from 'react';

import BackButton from './BackButton';
import { navigate } from '../router';

/** 次级页左上角的返回首页按钮 */
export default function BackHomeLink(): ReactElement {
  return (
    <BackButton
      label="返回首页"
      onClick={() => {
        navigate('/');
      }}
    />
  );
}

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import App from './ui/App';
import { initAppearance } from './ui/state/appearance-store';
import { initFont } from './ui/state/font-store';
import { initTheme } from './ui/state/theme-store';
import './styles/tokens.css';
import './styles/base.css';
import './styles/app.css';
import './styles/practice.css';
import './styles/data.css';
import './styles/stats.css';
import './styles/custom.css';
import './styles/drills.css';
import './styles/newbie.css';
import './styles/skin.css';

// 渲染前先套用主题、中文字体与配色皮肤,避免首屏闪一下默认值
initTheme();
initFont();
initAppearance();

const container = document.getElementById('root');
if (!container) {
  throw new Error('缺少 #root 挂载点,检查 index.html');
}

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

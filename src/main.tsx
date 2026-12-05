import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import App from './ui/App';
import { initTheme } from './ui/state/theme-store';
import './styles/tokens.css';
import './styles/base.css';
import './styles/app.css';
import './styles/practice.css';
import './styles/data.css';

// 渲染前先套用主题,避免首屏闪一下浅色
initTheme();

const container = document.getElementById('root');
if (!container) {
  throw new Error('缺少 #root 挂载点,检查 index.html');
}

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

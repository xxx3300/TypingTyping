import type { ReactElement } from 'react';

import AppearanceHost from './components/AppearanceHost';
import KeyTransitionHost from './components/KeyTransitionHost';
import OnboardingHost from './components/OnboardingHost';
import CustomTextPage from './pages/CustomTextPage';
import DrillsPage from './pages/DrillsPage';
import HomePage from './pages/HomePage';
import LevelsPage from './pages/LevelsPage';
import NewbieVillagePage from './pages/NewbieVillagePage';
import PracticePage from './pages/PracticePage';
import ResultPage from './pages/ResultPage';
import SettingsPage from './pages/SettingsPage';
import StatsPage from './pages/StatsPage';
import { useRoute, type RoutePath } from './router';

/** 按路由渲染页面。switch 覆盖全部 RoutePath,新增路由时类型会提醒补分支 */
function renderPage(route: RoutePath): ReactElement {
  switch (route) {
    case '/':
      return <HomePage />;
    case '/levels':
      return <LevelsPage />;
    case '/newbie':
      return <NewbieVillagePage />;
    case '/custom':
      return <CustomTextPage />;
    case '/drills':
      return <DrillsPage />;
    case '/practice':
      return <PracticePage />;
    case '/result':
      return <ResultPage />;
    case '/stats':
      return <StatsPage />;
    case '/settings':
      return <SettingsPage />;
  }
}

/**
 * 应用壳层。
 *
 * M1.1 起没有全局导航:首页是唯一入口,结果/统计在首页,
 * 设置从首页右上角齿轮进入;打字页/关卡页有自己的返回箭头。
 */
export default function App(): ReactElement {
  const route = useRoute();

  return (
    <div className="app">
      <AppearanceHost />
      <main className="app__main">{renderPage(route)}</main>
      <KeyTransitionHost />
      <OnboardingHost />
    </div>
  );
}

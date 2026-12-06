import { useEffect, type ReactElement } from 'react';

import { applyAppearance, useAppearanceStore } from '../state/appearance-store';
import { usePracticeStore } from '../state/practice-store';
import { useThemeStore } from '../state/theme-store';
import { useRoute } from '../router';
import SkinCanvas from '../effects/SkinCanvas';

/**
 * 外观宿主:把皮肤 / 配色偏好应用到根元素,并挂载背景画布。
 *
 * 挂在 App 顶层,跨页面常驻;练习进行中(已开始且未结束)把皮肤降到 30%,
 * 结算后自动恢复。
 */
export default function AppearanceHost(): ReactElement {
  const config = useAppearanceStore((state) => state.config);
  const theme = useThemeStore((state) => state.resolved);
  const route = useRoute();
  const typing = usePracticeStore(
    (state) => state.engine.startedAt !== null && state.engine.endedAt === null,
  );

  // 主题或配色变化时重新写 CSS 变量
  useEffect(() => {
    applyAppearance(config, theme);
  }, [config, theme]);

  return (
    <SkinCanvas
      config={config}
      theme={theme}
      dimmed={route === '/practice' && typing}
    />
  );
}

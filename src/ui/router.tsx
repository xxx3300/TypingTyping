import { useEffect, useState } from 'react';

/**
 * 极简 hash 路由。
 *
 * 不用 react-router:本项目页面少,且打包成 file:// 后必须走 hash。
 * 首页是唯一入口;次级页用返回链接回首页。
 */

/** 全部路由 */
export const ROUTES = ['/', '/levels', '/practice', '/result', '/stats', '/settings'] as const;

export type RoutePath = (typeof ROUTES)[number];

/** 打开应用时的默认页面 */
const FALLBACK_ROUTE: RoutePath = '/';

function isRoutePath(value: string): value is RoutePath {
  return (ROUTES as readonly string[]).includes(value);
}

/** 从 location.hash 解析路由。未知路径回落到首页,不抛错 */
export function parseHash(hash: string): RoutePath {
  const path = hash.replace(/^#/, '').split('?')[0] ?? '';
  return isRoutePath(path) ? path : FALLBACK_ROUTE;
}

/** 当前路由。hash 变化时自动重渲染 */
export function useRoute(): RoutePath {
  const [route, setRoute] = useState<RoutePath>(() => parseHash(window.location.hash));

  useEffect(() => {
    const handleChange = (): void => {
      setRoute(parseHash(window.location.hash));
    };

    window.addEventListener('hashchange', handleChange);
    return () => {
      window.removeEventListener('hashchange', handleChange);
    };
  }, []);

  return route;
}

/** 跳转到指定路由 */
export function navigate(to: RoutePath): void {
  window.location.hash = to;
}

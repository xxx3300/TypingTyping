import { useEffect, useState } from 'react';

/**
 * 极简 hash 路由。
 *
 * 不用 react-router:本项目页面少,且打包成 file:// 后必须走 hash。
 * 首页是唯一入口;次级页用返回链接回首页。
 */

/** 全部路由 */
export const ROUTES = [
  '/',
  '/levels',
  '/newbie',
  '/custom',
  '/drills',
  '/practice',
  '/result',
  '/stats',
  '/settings',
] as const;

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

/** 打开当前页之前的页面;用于设置页“返回上一页”。直接输入 URL 打开时为 null */
let previousRoute: RoutePath | null = null;

/** 跳转到指定路由 */
export function navigate(to: RoutePath): void {
  const current = parseHash(window.location.hash);
  if (current !== to) previousRoute = current;
  window.location.hash = to;
}

/**
 * 回到打开当前页之前的界面。
 * 直接用 URL 打开当前页(没有站内来源)时回首页。
 */
export function goBack(fallback: RoutePath = '/'): void {
  const target = previousRoute ?? fallback;
  previousRoute = null;
  window.location.hash = target;
}

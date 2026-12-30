/**
 * What the TanStack framework's tests share: happy-dom, and rendering a story the way the preview
 * does (the framework's `beforeEach`, then its decorator and renderer).
 */
import { createRootRoute, createRoute, Link, Outlet } from '@tanstack/react-router';
import type { ReactNode } from 'react';

import { beforeEach, decorators } from '../../src/compile/frameworks/tanstack/preview';
import { render, unmount } from '../../src/compile/frameworks/tanstack/renderer';
import type { HookContext, StoryContext } from '../../src/shared/types';
import { restoreAllMocks } from '../../src/story/testing/spy';
import { flush, setupDom } from './dom';

/** happy-dom for a test file (each file calls it: the hooks are the file's). */
export function setupBrowser(): void {
  setupDom('', {
    navigation: { disableMainFrameNavigation: true, disableChildPageNavigation: true },
  });
}

let count = 0;

export type Shown = { el: HTMLElement; context: StoryContext; leave: () => Promise<void> };

/** Renders `story` in a router made from `router` (`parameters.tanstack.router`). */
export async function show(
  story: () => ReactNode,
  router: Record<string, unknown> = {},
  more: Record<string, unknown> = {},
): Promise<Shown> {
  restoreAllMocks();
  count += 1;
  const el = document.createElement('div');
  document.body.append(el);
  const context = {
    canvasElement: el,
    id: `story--${String(count)}`,
    parameters: { tanstack: { router } },
    globals: {},
    ...more,
  } as unknown as StoryContext;
  const [enter] = beforeEach;
  const [decorator] = decorators;
  const leave = enter?.(context as unknown as HookContext) ?? ((): void => undefined);
  await render(() => decorator?.(() => story(), context), el, context);
  await flush();
  return {
    el,
    context,
    leave: async () => {
      leave();
      unmount(el);
      el.remove();
      // React's own clean-up runs on a timer, and needs the window
      await flush();
    },
  };
}

/** An app's tree: a root with a layout, `/`, `/about`, `/users/$id` and a pathless layout with `/settings`. */
export function appTree() {
  const root = createRootRoute({
    component: () => (
      <div>
        <nav>layout</nav>
        <Outlet />
      </div>
    ),
    shellComponent: () => <html lang="en" />,
  });
  const index = createRoute({
    getParentRoute: () => root,
    path: '/',
    component: () => <p>home</p>,
  });
  const about = createRoute({
    getParentRoute: () => root,
    path: '/about',
    component: () => (
      <p>
        about <Link to="/">Home</Link>{' '}
        <Link to="/about" search={{ tab: 'b' }}>
          Tab
        </Link>
      </p>
    ),
  });
  const user = createRoute({
    getParentRoute: () => root,
    path: '/users/$id',
    loader: ({ params }) => ({ name: `user ${params.id}` }),
    component: () => <p>{(user.useLoaderData() as { name: string }).name}</p>,
  });
  const authed = createRoute({
    getParentRoute: () => root,
    id: '_authed',
    component: () => <Outlet />,
  });
  const settings = createRoute({
    getParentRoute: () => authed,
    path: '/settings',
    component: () => <p>settings</p>,
  });
  const routeTree = root.addChildren([index, about, user, authed.addChildren([settings])]);
  return { root, index, about, user, authed, settings, routeTree };
}

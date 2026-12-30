/**
 * A copy of a route tree for one story, with the story's `routeOverrides` applied: the app's own
 * routes stay as they are, so stories do not change each other's. After Storybook's duplicate-tree.ts.
 */
// oxlint-disable typescript/no-unsafe-type-assertion, typescript/consistent-type-assertions -- ルートの型は木ごとに決まる。ここは木を知らずにルートを作り、組み替える
import {
  type AnyRoute,
  createRootRouteWithContext,
  createRoute,
  joinPaths,
  RootRoute,
} from '@tanstack/react-router';

import { isRecord, stringOr } from '../../../../shared/guards';
import { interpolateStoryPath } from './pathUtils';

const MAX_PARENT_WALK = 50;

export type Overrides = Record<string, Record<string, unknown> | undefined>;
export type Tree = { root: AnyRoute; byId: Map<string, AnyRoute> };

/** A route's options as a plain record: what they hold depends on the route. */
const optionsOf = (route: AnyRoute): Record<string, unknown> =>
  (isRecord(route.options) ? route.options : {}) as Record<string, unknown>;

const childrenOf = (route: AnyRoute): AnyRoute[] => {
  const children: unknown = route.children;
  return (Array.isArray(children) ? children : Object.values(children ?? {})) as AnyRoute[];
};

function parentOf(route: AnyRoute): AnyRoute | undefined {
  const get = optionsOf(route)['getParentRoute'];
  return typeof get === 'function' ? (Reflect.apply(get, undefined, []) as AnyRoute) : undefined;
}

export function findRootRoute(route: AnyRoute): AnyRoute | undefined {
  let current: AnyRoute | undefined = route;
  // oxlint-disable-next-line no-restricted-syntax -- climbs parent by parent, with an end in case they go round
  for (let i = 0; i < MAX_PARENT_WALK && current !== undefined; i += 1) {
    if (current instanceof RootRoute) return current;
    current = parentOf(current);
  }
  return undefined;
}

const overrideFor = (overrides: Overrides | undefined, id: string): Record<string, unknown> =>
  overrides?.[id] ?? {};

/** Gives every route of the app's tree its id and path, as a router would. */
function initSourceTree(route: AnyRoute, counter: { i: number }): void {
  // A number since router 1.169, `{ originalIndex }` before: this is both
  route.init(Object.assign(new Object(counter.i), { originalIndex: counter.i }) as never);
  counter.i += 1;
  childrenOf(route).forEach((one) => {
    initSourceTree(one, counter);
  });
}

const layoutIdFor = (id: string): string =>
  id.length > 1 && id.endsWith('/') ? id.slice(0, -1) : id;

function cloneChild(
  old: AnyRoute,
  parent: AnyRoute,
  overrides: Overrides | undefined,
  byId: Map<string, AnyRoute>,
): AnyRoute {
  const { id: originalId, getParentRoute: _parent, ...rest } = optionsOf(old);
  const oldId = stringOr(old.id, '');
  const override = overrideFor(overrides, oldId);
  const { id: overrideId, ...overrideRest } = override;
  const merged: Record<string, unknown> = { ...rest, ...overrideRest };
  const explicitId = 'id' in override ? overrideId : originalId;
  const pathless = merged['path'] === undefined || merged['path'] === '';
  const cloned = createRoute({
    ...(pathless && typeof explicitId === 'string' ? { id: layoutIdFor(explicitId) } : {}),
    ...merged,
    getParentRoute: () => parent,
  } as never) as AnyRoute;
  if (!pathless && typeof explicitId === 'string') cloned.update({ id: explicitId } as never);
  if (old.lazyFn !== undefined) cloned.lazy(old.lazyFn as never);
  byId.set(oldId, cloned);
  const children = childrenOf(old);
  if (children.length > 0)
    cloned.addChildren(children.map((c) => cloneChild(c, cloned, overrides, byId)) as never);
  return cloned;
}

export function duplicateRouteTree(root: AnyRoute, overrides?: Overrides): Tree {
  initSourceTree(root, { i: 0 });
  const byId = new Map<string, AnyRoute>();
  const { id: _id, getParentRoute: _parent, shellComponent: _shell, ...rest } = optionsOf(root);
  const copy = createRootRouteWithContext()({
    ...rest,
    ...overrideFor(overrides, '__root__'),
  } as never) as AnyRoute;
  if (root.lazyFn !== undefined) copy.lazy(root.lazyFn as never);
  byId.set('__root__', copy);
  const children = childrenOf(root);
  if (children.length > 0)
    copy.addChildren(children.map((c) => cloneChild(c, copy, overrides, byId)) as never);
  return { root: copy, byId };
}

/** The URL path a route is mounted at: the paths of its ancestors and its own. */
export function mountPathFor(route: AnyRoute): string {
  const segments: string[] = [];
  let current: AnyRoute | undefined = route;
  // oxlint-disable-next-line no-restricted-syntax -- climbs parent by parent, with an end in case they go round
  for (let i = 0; i < MAX_PARENT_WALK && current !== undefined; i += 1) {
    const { path } = optionsOf(current);
    if (typeof path === 'string' && path !== '' && path !== '/') segments.unshift(path);
    current = parentOf(current);
  }
  return joinPaths(['/', ...segments]);
}

/** The id the route had in the app's tree. */
export function originalRouteId(tree: Tree, route: AnyRoute): string | undefined {
  return [...tree.byId].find(([, cloned]) => cloned === route)?.[0];
}

type Wanted = {
  path?: string | undefined;
  boundRouteId?: string | undefined;
  params?: Record<string, unknown> | undefined;
};

/** The route of the tree a story is for: the one at `path`, else the bound one, else the first. */
export function resolveStoryLeaf(tree: Tree, { path, boundRouteId, params }: Wanted): AnyRoute {
  const { root, byId } = tree;
  const bound = boundRouteId === undefined ? undefined : byId.get(boundRouteId);
  const filled = (candidate: string): string =>
    params === undefined ? candidate : interpolateStoryPath(candidate, params);
  if (path !== undefined && path !== '') {
    if (bound !== undefined) {
      const candidate = mountPathFor(bound);
      if (candidate === path || filled(candidate) === path) return bound;
    }
    let best: { route: AnyRoute; literal: boolean; length: number } | undefined;
    byId.forEach((route) => {
      if (route === root) return;
      const candidate = mountPathFor(route);
      const literal = candidate === path;
      if (!literal && filled(candidate) !== path) return;
      const better =
        best === undefined || (literal === best.literal ? candidate.length > best.length : literal);
      if (better) best = { route, literal, length: candidate.length };
    });
    if (best !== undefined) return best.route;
  }
  return bound ?? childrenOf(root)[0] ?? root;
}

export { childrenOf, optionsOf };

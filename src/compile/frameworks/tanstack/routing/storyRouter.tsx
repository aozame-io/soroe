/** @jsxRuntime automatic */
/** @jsxImportSource react */
/**
 * The router of one story: a memory router around the story, made from
 * `parameters.tanstack.router`. After Storybook's `@storybook/tanstack-react`
 * (src/routing/decorator.tsx, story-router.ts).
 */
// oxlint-disable typescript/no-unsafe-type-assertion, typescript/consistent-type-assertions -- ルートの型は木ごとに決まる。ここは木を知らずにルートを作り、組み替える
import {
  type AnyRoute,
  type AnyRouter,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  defaultStringifySearch,
  RootRoute,
  Route,
  RouterProvider,
} from '@tanstack/react-router';
import { createContext, type ReactNode, useContext } from 'react';

import { isRecord, stringOr } from '../../../../shared/guards';
import type { RenderResult, StoryContext } from '../../../../shared/types';
import {
  childrenOf,
  duplicateRouteTree,
  findRootRoute,
  mountPathFor,
  optionsOf,
  originalRouteId,
  type Overrides,
  resolveStoryLeaf,
  type Tree,
} from './duplicateTree';
import { keepNavigationOnStoryRoute } from './navigation';
import { interpolateStoryPath, normalizeFileRoutePath } from './pathUtils';

type Context = Pick<StoryContext, 'id' | 'parameters' | 'component'>;

export const isRoute = (value: unknown): value is AnyRoute =>
  value instanceof Route || value instanceof RootRoute;

const record = (value: unknown): Record<string, unknown> => (isRecord(value) ? value : {});

/** `parameters.tanstack.router`. */
export const routerParameters = (parameters: Record<string, unknown>): Record<string, unknown> =>
  record(record(parameters['tanstack'])['router']);

const StorySlot = createContext<() => RenderResult>(() => null);

/** The story, wherever the router renders the story's route. */
// oxlint-disable-next-line react/only-export-components -- ストーリーのルーターの部品。書き換えて差し替えるファイルではない
function StoryFromContext(): ReactNode {
  return useContext(StorySlot)() as ReactNode;
}

/** A route without a path (a layout) gets an index child, so that the router has a URL to match. */
function matchableLeaf(tree: Tree, leaf: AnyRoute): AnyRoute {
  const { path, id } = optionsOf(leaf);
  if (leaf === tree.root || (typeof path === 'string' && path !== '') || id === undefined)
    return leaf;
  const index = childrenOf(leaf).find((c) => optionsOf(c)['path'] === '/');
  if (index !== undefined) return index;
  const made = createRoute({
    path: '/',
    component: () => null,
    getParentRoute: () => leaf,
  } as never) as AnyRoute;
  leaf.addChildren([...childrenOf(leaf), made] as never);
  return made;
}

/** The story takes the place of the route's component, unless the story overrides that itself. */
function injectStory(
  leaf: AnyRoute,
  overrides: Overrides | undefined,
  id: string,
  own: boolean,
): void {
  const override = overrides?.[id];
  if (override?.['component'] !== undefined) return;
  // A story without a component of its own shows the route's
  if (own && optionsOf(leaf)['component'] !== undefined) return;
  leaf.update({ component: StoryFromContext } as never);
}

function resolveTree(context: Context): { tree: Tree; leaf: AnyRoute } {
  const parameters = routerParameters(context.parameters);
  const { route } = parameters;
  const overrides = (
    isRecord(parameters['routeOverrides']) ? parameters['routeOverrides'] : undefined
  ) as Overrides | undefined;
  const ownComponent = context.component === undefined;
  const given = isRoute(route) ? route : undefined;
  let root = given === undefined ? undefined : findRootRoute(given);
  if (given !== undefined && root === undefined) {
    // A route that hangs on no tree gets a root of its own
    root = createRootRoute(record(overrides?.['__root__']) as never);
    const parent = root;
    given.update({ getParentRoute: () => parent } as never);
    root.addChildren([given] as never);
  }
  if (root !== undefined) {
    const tree = duplicateRouteTree(root, overrides);
    const leaf = resolveStoryLeaf(tree, {
      path: stringOr(parameters['path']),
      boundRouteId: given !== undefined && given !== root ? stringOr(given.id) : undefined,
      params: isRecord(parameters['params']) ? parameters['params'] : undefined,
    });
    injectStory(
      leaf,
      overrides,
      originalRouteId(tree, leaf) ?? stringOr(leaf.id, ''),
      ownComponent,
    );
    return { tree, leaf: matchableLeaf(tree, leaf) };
  }
  // No route given: one made from the plain options (`{ path, loader, … }`), under a root of its own
  const { path, id, ...rest } = record(route);
  const storyId =
    typeof path === 'string' && path !== '' ? undefined : stringOr(id, 'storybook-story');
  const key = storyId ?? stringOr(path, '');
  const made = createRootRoute(record(overrides?.['__root__']) as never);
  const leaf = createRoute({
    component: StoryFromContext,
    id: storyId,
    path,
    ...rest,
    ...overrides?.[key],
    getParentRoute: () => made,
  } as never) as AnyRoute;
  made.addChildren([leaf] as never);
  return { tree: { root: made, byId: new Map([[stringOr(leaf.id, ''), leaf]]) }, leaf };
}

function createStoryRouter(context: Context & Partial<StoryContext>): AnyRouter {
  const parameters = routerParameters(context.parameters);
  const { tree, leaf } = resolveTree(context);
  const fullPath: unknown = leaf.fullPath;
  const inferred =
    stringOr(parameters['path']) ??
    (typeof fullPath === 'string' && fullPath !== '' ? fullPath : undefined) ??
    (typeof leaf.id === 'string' ? normalizeFileRoutePath(leaf.id) : undefined) ??
    mountPathFor(leaf);
  const search = isRecord(parameters['query']) ? defaultStringifySearch(parameters['query']) : '';
  const location = interpolateStoryPath(inferred, record(parameters['params'])) + search;
  const history = createMemoryHistory({ initialEntries: [location] });
  history.replace(location);
  const given = parameters['context'];
  const routerContext: unknown =
    typeof given === 'function'
      ? Reflect.apply(given, undefined, [{ storyContext: context }])
      : given;
  const router = createRouter({
    routeTree: tree.root,
    history,
    defaultNotFoundComponent: (props: { routeId?: string }) => (
      <div>Route not found: {props.routeId}</div>
    ),
    // Render errors reach the catalog, which shows them and fails the story's test
    disableGlobalCatchBoundary: true,
    context: routerContext,
  } as never);
  keepNavigationOnStoryRoute(router);
  return router;
}

const routers = new Map<string, AnyRouter>();
const loaded = new WeakSet<AnyRouter>();

/** A new router for the story (`beforeEach`); the returned function forgets it. */
export function startStoryRouter(context: Context): () => void {
  routers.set(context.id, createStoryRouter(context));
  return () => {
    routers.delete(context.id);
  };
}

function routerOf(context: Context): AnyRouter {
  let router = routers.get(context.id);
  if (router === undefined) {
    router = createStoryRouter(context);
    routers.set(context.id, router);
  }
  return router;
}

/** Runs the first loaders, so that the story renders with their data. */
export async function loadStoryRouter(context: Context): Promise<void> {
  const router = routerOf(context);
  if (loaded.has(router)) return;
  await router.load();
  loaded.add(router);
}

/** The decorator around every story: the router, and the story inside its route. */
export function withStoryRouter(story: () => RenderResult, context: StoryContext): RenderResult {
  const use = routerParameters(context.parameters)['useRouterContext'];
  // A hook of the story's: values of React providers around it, for the router's context
  const fromHook: unknown =
    typeof use === 'function'
      ? Reflect.apply(use, undefined, [{ storyContext: context }])
      : undefined;
  return (
    <StorySlot.Provider value={story}>
      <RouterProvider router={routerOf(context)} context={fromHook as never} />
    </StorySlot.Provider>
  );
}

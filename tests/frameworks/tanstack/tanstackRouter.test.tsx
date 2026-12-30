/**
 * The TanStack framework in the browser (happy-dom + React): every story renders in a router of
 * its own, made from `parameters.tanstack.router` as in Storybook's `@storybook/tanstack-react`.
 */
import { describe, expect, test } from 'bun:test';

import {
  createRootRoute,
  createRootRouteWithContext,
  createRoute,
  Outlet,
} from '@tanstack/react-router';
import { createContext, type ReactNode, useContext } from 'react';

import {
  createFileRoute,
  useLoaderData,
  useLocation,
  useParams,
  useRouteContext,
  useRouter,
  useSearch,
} from '../../../src/compile/frameworks/tanstack/mocks/reactRouter';
import {
  duplicateRouteTree,
  findRootRoute,
  mountPathFor,
  originalRouteId,
  resolveStoryLeaf,
} from '../../../src/compile/frameworks/tanstack/routing/duplicateTree';
import {
  interpolateStoryPath,
  isPathlessFileRouteId,
  normalizeFileRoutePath,
} from '../../../src/compile/frameworks/tanstack/routing/pathUtils';
import {
  isRoute,
  loadStoryRouter,
  routerParameters,
  startStoryRouter,
} from '../../../src/compile/frameworks/tanstack/routing/storyRouter';
import { appTree, setupBrowser, show } from '../../support/tanstack';

setupBrowser();

const User = createContext('from a hook');

describe('paths of file routes', () => {
  test('layouts and groups add nothing to the URL', () => {
    expect(normalizeFileRoutePath('/_authed/(app)/posts_/$id')).toBe('/posts/$id');
    expect(normalizeFileRoutePath('/about')).toBe('/about');
    expect(normalizeFileRoutePath('/_layout')).toBe('/');
    expect(normalizeFileRoutePath('/')).toBe('/');
    expect(isPathlessFileRouteId('/_authed')).toBe(true);
    expect(isPathlessFileRouteId('/x/(group)/')).toBe(true);
    expect(isPathlessFileRouteId('/x/posts')).toBe(false);
    expect(isPathlessFileRouteId('/')).toBe(false);
  });

  test('params are filled in', () => {
    expect(interpolateStoryPath('/users/$userId', { userId: '42' })).toBe('/users/42');
    expect(interpolateStoryPath('/files/$', { _splat: 'a/b' })).toBe('/files/a/b');
    expect(interpolateStoryPath('/about', {})).toBe('/about');
  });
});

describe('a copy of the route tree', () => {
  test("the routes keep their ids; overrides apply; the app's tree is untouched", () => {
    const app = appTree();
    const tree = duplicateRouteTree(app.routeTree, {
      '/about': { component: () => <p>replaced</p> },
      __root__: { notFoundComponent: () => <p>nothing</p> },
    });
    expect([...tree.byId.keys()]).toEqual([
      '__root__',
      '/',
      '/about',
      '/users/$id',
      '/_authed',
      '/_authed/settings',
    ]);
    const about = tree.byId.get('/about');
    expect(about).not.toBe(app.about);
    expect(about?.options.component).not.toBe(app.about.options.component);
    expect(tree.byId.get('/')?.options.component).toBe(app.index.options.component);
    expect(tree.root.options).not.toHaveProperty('shellComponent');
    expect(tree.root.options).toHaveProperty('notFoundComponent');
    expect(app.root.options).toHaveProperty('shellComponent');
    expect(originalRouteId(tree, about ?? tree.root)).toBe('/about');
    expect(originalRouteId(tree, app.about)).toBeUndefined();
    expect(mountPathFor(tree.byId.get('/_authed/settings') ?? tree.root)).toBe('/settings');
    expect(mountPathFor(tree.root)).toBe('/');
    expect(findRootRoute(app.settings)).toBe(app.root);
    expect(
      findRootRoute(createRoute({ path: '/x', getParentRoute: undefined as never })),
    ).toBeUndefined();
  });

  test("the story's route: at the path, else the bound one, else the first", () => {
    const tree = duplicateRouteTree(appTree().routeTree);
    const at = (wanted: Parameters<typeof resolveStoryLeaf>[1]): string | undefined =>
      originalRouteId(tree, resolveStoryLeaf(tree, wanted));
    expect(at({ path: '/about' })).toBe('/about');
    expect(at({ path: '/users/42', params: { id: '42' } })).toBe('/users/$id');
    expect(at({ path: '/users/$id' })).toBe('/users/$id');
    expect(at({ path: '/settings' })).toBe('/_authed/settings');
    expect(at({ path: '/about', boundRouteId: '/about' })).toBe('/about');
    expect(at({ path: '/users/7', boundRouteId: '/users/$id', params: { id: '7' } })).toBe(
      '/users/$id',
    );
    expect(at({ path: '/nowhere', boundRouteId: '/about' })).toBe('/about');
    expect(at({ boundRouteId: '/users/$id' })).toBe('/users/$id');
    expect(at({ path: '' })).toBe('/');
    expect(at({ path: '/nowhere' })).toBe('/');
    const alone = duplicateRouteTree(createRootRoute());
    expect(resolveStoryLeaf(alone, {})).toBe(alone.root);
  });
});

describe('a story in its router', () => {
  test('without parameters: a route of its own at /', async () => {
    const seen: string[] = [];
    function Story(): ReactNode {
      seen.push(useLocation().pathname);
      return <p>plain</p>;
    }
    const { el, leave } = await show(() => <Story />);
    expect(el.textContent).toBe('plain');
    expect(seen.at(-1)).toBe('/');
    expect(routerParameters({})).toEqual({});
    await leave();
  });

  test('route options written in the story: path, params, query, loader', async () => {
    const seen: unknown[] = [];
    function Story(): ReactNode {
      seen.push(
        useLocation().pathname,
        useParams({ strict: false }),
        useSearch({ strict: false }),
        useLoaderData({ strict: false }),
      );
      return <p>user</p>;
    }
    const { leave } = await show(() => <Story />, {
      route: {
        path: '/users/$id',
        loader: ({ params }: { params: { id: string } }) => `loaded ${params.id}`,
      },
      params: { id: '42' },
      query: { tab: 'posts' },
    });
    expect(seen.slice(0, 4)).toEqual(['/users/42', { id: '42' }, { tab: 'posts' }, 'loaded 42']);
    expect(useParams.getMockName()).toBe('@tanstack/react-router::useParams');
    await leave();
  });

  test("a route of the app: the story takes the place of its component, in the app's layout", async () => {
    const app = appTree();
    const { el, leave } = await show(
      () => <p>story of about</p>,
      { route: app.about },
      { component: () => null },
    );
    expect(el.textContent).toBe('layoutstory of about');
    await leave();
    // A story without a component of its own shows the route's
    const own = await show(() => null, { route: app.user, params: { id: '7' } });
    expect(own.el.textContent).toBe('layoutuser 7');
    await own.leave();
    // The app's own routes were not changed
    expect(app.about.options.component).not.toBeUndefined();
    expect(app.root.children).toHaveLength(4);
  });

  test("the whole tree with a path; overrides replace a route's options", async () => {
    const app = appTree();
    const at = await show(() => null, { route: app.routeTree, path: '/settings' });
    expect(at.el.textContent).toBe('layoutsettings');
    await at.leave();
    const first = await show(() => null, { route: app.routeTree });
    expect(first.el.textContent).toBe('layouthome');
    await first.leave();
    const replaced = await show(
      () => <p>unused</p>,
      {
        route: app.routeTree,
        path: '/about',
        routeOverrides: {
          '/about': { component: () => <p>replaced</p> },
          __root__: { component: () => <Outlet /> },
        },
      },
      { component: () => null },
    );
    expect(replaced.el.textContent).toBe('replaced');
    await replaced.leave();
    const missing = await show(() => null, {
      route: app.routeTree,
      path: '/nowhere',
      routeOverrides: 'not a record',
    });
    expect(missing.el.textContent).toContain('layout');
    await missing.leave();
  });

  test('a layout without a path gets an index to match; a route on no tree gets a root', async () => {
    const app = appTree();
    const layout = await show(
      () => <p>in the layout</p>,
      { route: app.authed },
      { component: () => null },
    );
    expect(layout.el.textContent).toBe('layoutin the layout');
    await layout.leave();

    const alone = createFileRoute('/_app/posts/$postId')({
      loader: ({ params }: { params: { postId: string } }) => `post ${params.postId}`,
      component: function Post(): ReactNode {
        return <p>{String(alone.useLoaderData())}</p>;
      },
    });
    expect(isRoute(alone)).toBe(true);
    expect(isRoute({})).toBe(false);
    const post = await show(() => null, { route: alone, params: { postId: '3' } });
    expect(post.el.textContent).toBe('post 3');
    await post.leave();

    const pathless = createFileRoute('/_app')({ component: () => <p>shell</p> });
    expect(pathless.options).toMatchObject({ id: '/_app' });
    const explicit = createFileRoute('/_app/x')({ path: '/y' });
    expect(explicit.options).toMatchObject({ path: '/y' });
    expect(createFileRoute('/about')().options).toMatchObject({ path: '/about' });
  });

  test("the router's context: a value, a function of the story, or a hook", async () => {
    const root = createRootRouteWithContext<{ user: string }>()({ component: () => <Outlet /> });
    const page = createRoute({
      getParentRoute: () => root,
      path: '/',
      component: function Page(): ReactNode {
        return <p>{(useRouteContext({ strict: false }) as { user: string }).user}</p>;
      },
    });
    root.addChildren([page]);
    const value = await show(() => null, { route: page, context: { user: 'Ada' } });
    expect(value.el.textContent).toBe('Ada');
    await value.leave();
    const made = await show(() => null, {
      route: page,
      context: ({ storyContext }: { storyContext: { id: string } }) => ({
        user: storyContext.id.replace(/\d+/u, 'n'),
      }),
    });
    expect(made.el.textContent).toBe('story--n');
    await made.leave();
    // A hook's values reach the router when the story renders: `router.options.context` has them
    function Viewer(): ReactNode {
      return <p>{(useRouter().options.context as { user: string }).user}</p>;
    }
    const hook = await show(() => <Viewer />, {
      useRouterContext: ({ storyContext }: { storyContext: { id: string } }) => ({
        user: `${useContext(User)} ${storyContext.id.replace(/\d+/u, 'n')}`,
      }),
    });
    expect(hook.el.textContent).toBe('from a hook story--n');
    await hook.leave();
  });

  test('the first loaders have run before the story renders; a story gets a new router each time', async () => {
    let runs = 0;
    const context = {
      id: 'story--loaders',
      parameters: { tanstack: { router: { route: { path: '/', loader: () => (runs += 1) } } } },
      component: undefined,
    };
    const leave = startStoryRouter(context);
    await loadStoryRouter(context);
    expect(runs).toBe(1);
    await loadStoryRouter(context);
    expect(runs).toBe(1);
    leave();
    // Without `beforeEach` (a docs page renders a story directly) the router is made on demand
    await loadStoryRouter(context);
    expect(runs).toBe(2);
    startStoryRouter(context)();
  });
});

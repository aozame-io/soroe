/**
 * React Router's framework mode (src/compile/frameworks/reactRouter, src/compile/vite/frameworks.ts): route modules
 * lose their server code and get their props from the router, in a project whose Vite config has
 * React Router's plugin.
 */
import { afterAll, describe, expect, spyOn, test } from 'bun:test';
import { utimes } from 'node:fs/promises';
import { join } from 'node:path';

import { createElement, type ComponentType } from 'react';
import { renderToString } from 'react-dom/server';
import { createMemoryRouter, RouterProvider } from 'react-router';
// oxlint-disable-next-line import/no-namespace -- プロジェクトの Vite を、モジュールの形のまま渡す
import * as realVite from 'vite';

import { clientRouteModule } from '../../../src/compile/frameworks/reactRouter/routeModule';
import { routeProps } from '../../../src/compile/frameworks/reactRouter/routeProps';
import { appDirectory, routeFiles } from '../../../src/compile/frameworks/reactRouter/routes';
import { reactRouterPlugin } from '../../../src/compile/frameworks/reactRouter/vitePlugin';
import { parseModule } from '../../../src/compile/plugins/ast';
import { isReactRouter } from '../../../src/compile/vite/frameworks';
import { vitePlugin } from '../../../src/compile/vite/plugin';
import { isRecord } from '../../../src/shared/guards';
import { log } from '../../../src/shared/log';
import { project, removeProjects } from '../../support/styleProject';
import { openVite } from '../../support/viteProjects';

afterAll(removeProjects);

const vite: Record<string, unknown> = { ...realVite };

async function client(code: string, id = '/app/routes/a.tsx'): Promise<string | undefined> {
  const parsed = await parseModule(vite, code, id);
  if (parsed === undefined) throw new Error('does not parse');
  return clientRouteModule(parsed.code, parsed.program);
}

describe('a route module for the browser', () => {
  test('server exports go with what only they used; components are wrapped', async () => {
    const out = await client(`
      import { db } from './db.server';
      import fs from 'node:fs';
      import { Form, type LoaderFunctionArgs } from 'react-router';
      const TABLE = 'users';
      function find(id: string) { return db.get(TABLE, id); }
      export async function loader({ params }: LoaderFunctionArgs) { return find(params.id!); }
      export const action = async () => fs.existsSync('x'), meta = () => [{ title: TABLE }];
      export const headers = () => ({}), middleware = [];
      export async function clientLoader() { return 1; }
      export default function User({ loaderData }: { loaderData: string }) { return <Form>{loaderData}</Form>; }
      export function ErrorBoundary() { return <p>oops</p>; }
      export const HydrateFallback = () => <p>wait</p>;
    `);
    expect(out).not.toMatch(
      /db\.server|node:fs|function find|loader\(\{|action|headers|middleware/u,
    );
    expect(out).toContain("import { Form } from 'react-router';");
    expect(out).toContain('export const meta = () => [{ title: TABLE }];');
    expect(out).toContain('export async function clientLoader()');
    expect(out).toContain(
      'export default __soroe_routeProps("UNSAFE_withComponentProps", function User(',
    );
    expect(out).toContain(
      'export const ErrorBoundary = __soroe_routeProps("UNSAFE_withErrorBoundaryProps", function ErrorBoundary() { return <p>oops</p>; });',
    );
    expect(out).toContain(
      'export const HydrateFallback = __soroe_routeProps("UNSAFE_withHydrateFallbackProps", () => <p>wait</p>);',
    );
    expect(out).toMatch(
      /import \{ routeProps as __soroe_routeProps \} from ".*routeProps\.tsx?";/u,
    );
  });

  test('exports written as a list, and those of another module', async () => {
    const out = await client(
      `const loader = () => 1; function Page() { return null; } const clientLoader = () => 2;
       const action = () => 3, headers = () => 4;
       export { loader, Page as default, clientLoader };
       export { action, headers };
       export { middleware, ErrorBoundary } from './other';
       export * from './more';`,
      '/app/routes/a.js',
    );
    expect(out).toContain('export { __soroe_default as default, clientLoader };');
    expect(out).toContain(
      'const __soroe_default = __soroe_routeProps("UNSAFE_withComponentProps", Page);',
    );
    // What another module exports is not this module's to wrap
    expect(out).toContain("export { ErrorBoundary } from './other';");
    expect(out).toContain("export * from './more';");
    expect(out).not.toMatch(/loader = \(\) => 1|action|headers|middleware/u);
  });

  test('a default that is an expression, a class, or missing', async () => {
    expect(await client('const A = () => null; export default A;')).toContain(
      'export default __soroe_routeProps("UNSAFE_withComponentProps", A);',
    );
    expect(await client('export default class A {}')).toBeUndefined();
    expect(
      await client('export const meta = () => []; export function links() { return []; }'),
    ).toBeUndefined();
    expect(await client('export const loader = () => 1;')).not.toContain('loader');
  });
});

describe('which files are route modules', () => {
  test('those that routes.ts lists, and the root', async () => {
    const root = await project({
      'app/routes.ts': `export default Promise.resolve([
        { file: 'routes/home.tsx', index: true },
        { file: 'layout.tsx', children: [{ file: 'pages/user.tsx' }, { path: 'x' }, null] },
      ]);`,
    });
    expect(await appDirectory(root)).toBe(join(root, 'app'));
    const isRoute = routeFiles(root);
    expect(await isRoute(join(root, 'app/routes/home.tsx'))).toBe(true);
    expect(await isRoute(join(root, 'app/layout.tsx'))).toBe(true);
    expect(await isRoute(join(root, 'app/pages/user.tsx'))).toBe(true);
    expect(await isRoute(join(root, 'app/root.tsx'))).toBe(true);
    expect(await isRoute(join(root, 'app/root.jsx'))).toBe(true);
    expect(await isRoute(join(root, 'app/routes/other.tsx'))).toBe(false);
    expect(await isRoute(join(root, 'app/rootless.tsx'))).toBe(false);
    expect(await isRoute(join(root, 'src/root.tsx'))).toBe(false);

    // routes.ts is read again after it changed
    await Bun.write(join(root, 'app/routes.ts'), "export default [{ file: 'routes/other.tsx' }];");
    const later = new Date(Date.now() + 5000);
    await utimes(join(root, 'app/routes.ts'), later, later);
    expect(await isRoute(join(root, 'app/routes/other.tsx'))).toBe(true);
    expect(await isRoute(join(root, 'app/routes/home.tsx'))).toBe(false);
  });

  test('appDirectory of react-router.config; flatRoutes() is told the folder', async () => {
    const root = await project({
      'react-router.config.ts': "export default { appDirectory: 'src/app' };",
      'src/app/routes.js': `export default [{ file: globalThis.__reactRouterAppDirectory.endsWith('app') ? 'a.tsx' : 'b.tsx' }];`,
    });
    expect(await appDirectory(root)).toBe(join(root, 'src/app'));
    const isRoute = routeFiles(root);
    expect(await isRoute(join(root, 'src/app/a.tsx'))).toBe(true);
    expect(await isRoute(join(root, 'app/a.tsx'))).toBe(false);
    const broken = await project({ 'react-router.config.js': 'throw new Error("no");' });
    expect(await appDirectory(broken)).toBe(join(broken, 'app'));
  });

  test('without routes.ts, or with one that cannot be read: the files of app/routes', async () => {
    const none = await project({ 'app/root.tsx': '' });
    const isRoute = routeFiles(none);
    expect(await isRoute(join(none, 'app/routes/a.tsx'))).toBe(true);
    expect(await isRoute(join(none, 'app/a.tsx'))).toBe(false);

    const warn = spyOn(log, 'warn').mockImplementation(() => undefined);
    const broken = await project({ 'app/routes.ts': 'throw new Error("no fs-routes");' });
    const fallback = routeFiles(broken);
    expect(await fallback(join(broken, 'app/routes/a.tsx'))).toBe(true);
    expect(await fallback(join(broken, 'app/pages/a.tsx'))).toBe(false);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('no fs-routes');
    warn.mockRestore();
    const notList = await project({ 'app/routes.ts': 'export default {};' });
    expect(await routeFiles(notList)(join(notList, 'app/routes/a.tsx'))).toBe(false);
  });
});

describe('the plugin', () => {
  test('transforms route modules and server-only modules, nothing else', async () => {
    const root = await project({ 'app/routes.ts': "export default [{ file: 'routes/a.tsx' }];" });
    const plugin = reactRouterPlugin(root, vite);
    const run = plugin['transform'] as (code: string, id: string) => Promise<unknown>;
    const transform = async (code: string, id: string): Promise<[string, string] | null> => {
      const made = await run(code, id);
      return isRecord(made) ? [String(made['moduleType']), String(made['code'])] : null;
    };
    const route = 'export const loader = () => 1; export default () => null;';
    const made = await transform(route, join(root, 'app/routes/a.tsx'));
    expect(made?.[0]).toBe('tsx');
    expect(made?.[1]).toContain('__soroe_routeProps("UNSAFE_withComponentProps", () => null)');
    expect(await transform(route, join(root, 'app/components/a.tsx'))).toBeNull();
    expect(await transform(route, join(root, 'app/routes/a.css'))).toBeNull();
    expect(await transform(route, join(root, 'node_modules/x/app/routes/a.tsx'))).toBeNull();
    expect(await transform('export const = ;', join(root, 'app/routes/a.tsx'))).toBeNull();
    expect(
      await transform('export const meta = () => [];', join(root, 'app/routes/a.tsx')),
    ).toBeNull();
    const stub = await transform('export const db = 1;', join(root, 'app/db.server.ts'));
    expect(stub?.[0]).toBe('js');
    expect(stub?.[1]).toContain('export const db = __soroe_serverOnly("db");');
  });

  test("is on when the Vite config has React Router's plugin", () => {
    expect(isReactRouter('react-router')).toBe(true);
    expect(isReactRouter('react-router:virtual-modules')).toBe(true);
    expect(isReactRouter('react-router-devtools')).toBe(false);
    expect(isReactRouter('vite:react')).toBe(false);
  });

  test('a project with reactRouter() bundles for the browser without its server code', async () => {
    const { root, vite: opened } = await openVite({
      'vite.config.js': `export default { plugins: [
        { name: 'react-router', config() { throw new Error('the real plugin must not run'); } },
        { name: 'react-router:virtual-modules' },
      ] };`,
      'app/routes.ts': "export default [{ file: 'routes/user.tsx' }];",
      'app/db.server.ts':
        "import { readFileSync } from 'node:fs'; export const find = (id: string) => readFileSync(id, 'utf8');",
      'app/routes/user.tsx': `
        import { find } from '../db.server';
        import { hostname } from 'node:os';
        export const loader = ({ params }: { params: { id: string } }) => find(params.id) + hostname();
        export default function User({ loaderData }: { loaderData: string }) { return <p>user {loaderData}</p>; }`,
      'app/main.ts':
        "export { default as User } from './routes/user';\nexport { find } from './db.server';",
    });
    expect(opened.plugins.map((p) => p['name'])).toEqual(['soroe:react-router']);
    const result = await Bun.build({
      entrypoints: [join(root, 'app/main.ts')],
      root,
      outdir: join(root, 'out'),
      target: 'browser',
      // One React for the bundle and for this test
      external: ['react', 'react/*', 'react-router'],
      plugins: [vitePlugin(opened, { root })],
    });
    const [output] = result.outputs;
    const text = (await output?.text()) ?? '';
    expect(text).not.toMatch(/readFileSync|hostname/u);
    const mod: unknown = await import(output?.path ?? '');
    const made = isRecord(mod) ? mod : {};
    // Without a router around it, the component gets the story's args
    expect(
      renderToString(
        createElement(made['User'] as ComponentType<{ loaderData: string }>, { loaderData: 'Ada' }),
      ),
    ).toContain('Ada');
    expect(made['find']).toThrow('server-only export "find"');
  });
});

describe('routeProps', () => {
  function User({ loaderData, params }: { loaderData?: unknown; params?: { id?: string } }) {
    return (
      <p>
        {String(loaderData)} {params?.id}
      </p>
    );
  }

  test('inside a data router, the props come from the router', async () => {
    const Wrapped = routeProps('UNSAFE_withComponentProps', User as never);
    expect(Wrapped.displayName).toBe('User');
    const router = createMemoryRouter(
      [{ path: '/users/:id', Component: Wrapped, loader: () => 'from the loader' }],
      { initialEntries: ['/users/42'] },
    );
    await router.navigate('/users/42');
    const html = renderToString(<RouterProvider router={router} />);
    expect(html).toContain('from the loader');
    expect(html).toContain('42');
  });

  test('without a router, the props are the ones given', () => {
    const Wrapped = routeProps('UNSAFE_withComponentProps', User as never);
    expect(renderToString(<Wrapped loaderData="given" />)).toContain('given');
    const Named = Object.assign(() => null, { displayName: 'Shown' });
    expect(routeProps('UNSAFE_withErrorBoundaryProps', Named).displayName).toBe('Shown');
  });

  test('a React Router without the helper leaves the component as it is', () => {
    expect(routeProps('UNSAFE_withNothing' as never, User as never)).toBe(User as never);
  });
});

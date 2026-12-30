/**
 * The bundling half of the TanStack framework (src/compile/frameworks/tanstack/serverCode.ts,
 * vitePlugins.ts): modules of a TanStack Start app without their server code, and Start's
 * server modules as mocks.
 */
import { afterAll, describe, expect, test } from 'bun:test';
import { join } from 'node:path';

// oxlint-disable-next-line import/no-namespace -- プロジェクトの Vite を、モジュールの形のまま渡す
import * as realVite from 'vite';

import { TANSTACK_PRESET, tanstackReact } from '../../../src/compile/frameworks/tanstack';
import { previewAnnotations } from '../../../src/compile/frameworks/tanstack/preset';
import {
  MAY_HAVE_SERVER_CODE,
  withoutServerCode,
} from '../../../src/compile/frameworks/tanstack/serverCode';
import { mockOf, tanstackPlugins } from '../../../src/compile/frameworks/tanstack/vitePlugins';
import { parseModule } from '../../../src/compile/plugins/ast';
import { vitePlugin } from '../../../src/compile/vite/plugin';
import { loadConfig } from '../../../src/server/config/config';
import { isRecord } from '../../../src/shared/guards';
import { isTanstack, namedFramework } from '../../../src/shared/options/frameworkOptions';
import { project, removeProjects } from '../../support/styleProject';
import { openVite } from '../../support/viteProjects';

afterAll(removeProjects);

const vite: Record<string, unknown> = { ...realVite };

async function client(code: string): Promise<string | undefined> {
  const parsed = await parseModule(vite, code, '/app/src/a.tsx');
  if (parsed === undefined) throw new Error('does not parse');
  return withoutServerCode(parsed.code, parsed.program);
}

const START =
  "import { createServerFn, createMiddleware, createIsomorphicFn, createServerOnlyFn, createClientOnlyFn as clientOnly } from '@tanstack/react-start';";

describe('a module without its server code', () => {
  test('server functions: the handler is a spy, and what it used is gone', async () => {
    const out = await client(`${START}
      import { db } from './db';
      const read = (id: string) => db.find(id);
      export const getUser = createServerFn({ method: 'GET' })
        .inputValidator((id: string) => id)
        .handler(async ({ data }) => read(data));
      export const empty = createServerFn().handler();
      export const spread = createServerFn().handler(...handlers);`);
    expect(out).toContain('.inputValidator((id: string) => id)\n        .handler(__soroe_fn());');
    expect(out).not.toMatch(/'\.\/db'|db\.find|const read/u);
    expect(out).toContain('createServerFn().handler();');
    expect(out).toContain('createServerFn().handler(...handlers);');
    expect(out).toContain("import { createServerFn } from '@tanstack/react-start';");
    expect(out).toMatch(/import \{ fn as __soroe_fn \} from ".*spy\.ts";/u);
  });

  test('server-only and client-only functions, and the two halves of an isomorphic one', async () => {
    const out = await client(`${START}
      import { db } from './db';
      export const hash = createServerOnlyFn(() => db.hash());
      export const width = clientOnly(() => window.innerWidth);
      export const noArgument = clientOnly();
      export const where = createIsomorphicFn().server(() => db.name).client(() => 'browser');
      export const other = createIsomorphicFn().client(() => 'c').server(() => db.name);
      export const serverHalf = createIsomorphicFn().server(() => db.name);
      export const clientHalf = createIsomorphicFn().client(() => 'only');`);
    expect(out).toContain('export const hash = __soroe_fn();');
    expect(out).toContain('export const width = __soroe_fn(() => window.innerWidth);');
    expect(out).toContain('export const noArgument = clientOnly();');
    expect(out).toContain("export const where = __soroe_fn(() => 'browser');");
    expect(out).toContain('export const other = __soroe_fn();');
    expect(out).toContain('export const serverHalf = __soroe_fn();');
    expect(out).toContain("export const clientHalf = __soroe_fn(() => 'only');");
    expect(out).not.toContain('db');
  });

  test('middleware loses its server part; routes lose their server handlers', async () => {
    const out = await client(`${START}
      import { createFileRoute, createRootRoute as root, createRoute } from '@tanstack/react-router';
      import { z } from 'zod';
      import { db } from './db';
      export const auth = createMiddleware().inputValidator(z.string()).server(async ({ next }) => next());
      export const log = createMiddleware({ type: 'function' }).client(async ({ next }) => next());
      export const Route = createFileRoute('/users')({
        server: { handlers: { GET: () => db.all() } },
        component: () => null,
      });
      export const Root = root({ component: () => null, server: { middleware: [auth] } });
      export const made = createRoute({ ['server']: 1, server() {}, path: '/x' });
      export const notRoute = other({ server: 1 })({ server: 2 });`);
    expect(out).toContain('export const auth = createMiddleware();');
    expect(out).toContain('.client(async ({ next }) => next());');
    expect(out).not.toMatch(/zod|'\.\/db'|handlers|middleware: \[auth\]/u);
    expect(out).toContain("createFileRoute('/users')({\n        component: () => null,");
    expect(out).toContain('root({ component: () => null });');
    // A computed key or a method is not the `server` option
    expect(out).toContain("createRoute({ ['server']: 1, server() {}, path: '/x' });");
    expect(out).toContain('other({ server: 1 })({ server: 2 });');
  });

  test('only what comes from TanStack counts, by the name it is imported under', async () => {
    expect(
      await client(`import { createServerFn } from './mine';
        export const a = createServerFn().handler(() => 1); export const b = createServerOnlyFn(() => 1);`),
    ).toContain('.handler(__soroe_fn())');
    expect(
      await client('export const a = 1; const b = a.handler(() => 1); export { b };'),
    ).toBeUndefined();
    expect(
      await client(`import start, * as all from '@tanstack/react-start';
        export const a = start.x().handler(() => 1), b = all.createServerFn;`),
    ).toBeUndefined();
  });

  test('a cheap test finds the modules worth parsing', () => {
    expect(MAY_HAVE_SERVER_CODE.test('const a = createServerFn()')).toBe(true);
    expect(MAY_HAVE_SERVER_CODE.test("createFileRoute('/')")).toBe(true);
    expect(MAY_HAVE_SERVER_CODE.test('const createServerFns = 1')).toBe(false);
  });
});

describe('the plugins', () => {
  const [serverCode, modules] = tanstackPlugins(vite);
  const run = serverCode?.['transform'] as (code: string, id: string) => Promise<unknown>;
  const transform = async (code: string, id: string): Promise<[string, string] | null> => {
    const made = await run(code, id);
    return isRecord(made) ? [String(made['moduleType']), String(made['code'])] : null;
  };
  const everywhere = modules?.['everywhere'] instanceof RegExp ? modules['everywhere'] : /$^/u;
  const resolveId = modules?.['resolveId'] as (id: string, importer?: string) => string | null;

  test('transform: scripts of the project that may have server code', async () => {
    const code = `${START} export const a = createServerOnlyFn(() => 1);`;
    const made = await transform(code, '/app/src/a.ts');
    expect(made?.[0]).toBe('ts');
    expect(made?.[1]).toContain('export const a = __soroe_fn();');
    expect(await transform(code, '/app/node_modules/x/a.ts')).toBeNull();
    expect(await transform(code, '/app/src/a.css')).toBeNull();
    expect(await transform('export const a = 1;', '/app/src/a.ts')).toBeNull();
    expect(await transform('createServerFn(;', '/app/src/a.ts')).toBeNull();
    expect(await transform('// createServerFn\nexport const a = 1;', '/app/src/a.ts')).toBeNull();
    const stub = await transform('export const db = 1;', '/app/src/db.server.ts');
    expect(stub?.[0]).toBe('js');
    expect(stub?.[1]).toContain('__soroe_serverOnly("db")');
  });

  test('resolveId: the router and Start are the mocks, except for the mocks themselves', () => {
    expect(mockOf('@tanstack/react-router')).toMatch(/mocks[\\/]reactRouter\.ts$/u);
    expect(mockOf('@tanstack/react-router/ssr/client')).toMatch(/reactRouter\.ts$/u);
    [
      '@tanstack/react-start',
      '@tanstack/react-start/server',
      '@tanstack/react-start-server',
      '@tanstack/start-server-core',
      'virtual:cloudflare/worker-entry',
      './server-entry',
    ].forEach((id) => {
      expect(mockOf(id)).toMatch(/mocks[\\/]start\.ts$/u);
    });
    expect(mockOf('@tanstack/start-storage-context')).toMatch(/startStorageContext\.ts$/u);
    expect(mockOf('@tanstack/react-query')).toBeUndefined();
    expect(mockOf('@tanstack/react-start/client')).toBeUndefined();
    expect(resolveId('@tanstack/react-router', '/app/src/a.ts')).toBe(
      mockOf('@tanstack/react-router') ?? '',
    );
    expect(resolveId('@tanstack/react-router')).toBe(mockOf('@tanstack/react-router') ?? '');
    expect(resolveId('react', '/app/src/a.ts')).toBeNull();
    const own = join(
      import.meta.dir,
      '../../../src/compile/frameworks/tanstack/mocks/reactRouter.ts',
    );
    expect(resolveId('@tanstack/react-router', own)).toBeNull();
    expect(everywhere.test('@tanstack/react-start/server')).toBe(true);
    expect(everywhere.test('@tanstack/react-query')).toBe(false);
  });
});

describe('the config', () => {
  test("tanstackReact() and the framework's Storybook name set the same", async () => {
    const preset = tanstackReact();
    expect(String(preset.renderer)).toMatch(/tanstack[\\/]renderer\.tsx$/u);
    expect(preset.framework).toEqual({ name: TANSTACK_PRESET, options: { strictMode: false } });
    expect(tanstackReact({ strictMode: true }).framework).toMatchObject({
      options: { strictMode: true },
    });
    expect(previewAnnotations).toHaveLength(1);
    expect(previewAnnotations[0]).toMatch(/tanstack[\\/]preview\.tsx$/u);
    expect(isTanstack(tanstackReact().framework)).toBe(true);
    expect(isTanstack(TANSTACK_PRESET)).toBe(true);
    expect(isTanstack('@storybook/react-vite')).toBe(false);
    expect(isTanstack(undefined)).toBe(false);

    const named = namedFramework({ framework: '@storybook/tanstack-react' });
    expect(named).toEqual({
      renderer: tanstackReact().renderer,
      framework: { name: TANSTACK_PRESET, options: undefined },
    });
    const withOptions = namedFramework({
      renderer: 'react',
      framework: { name: '@storybook/tanstack-react', options: { strictMode: true } },
    });
    expect(withOptions).toEqual({
      renderer: 'react',
      framework: { name: TANSTACK_PRESET, options: { strictMode: true } },
    });
    const other = { framework: '@storybook/react-vite' };
    expect(namedFramework(other)).toBe(other);

    const index = join(import.meta.dir, '../../../src/compile/frameworks/tanstack/index.ts');
    const root = await project({
      'soroe.config.ts': `import { tanstackReact } from ${JSON.stringify(index)};
        export default { ...tanstackReact({ strictMode: true }), stories: ['src/*.stories.tsx'] };`,
    });
    expect(await loadConfig(root)).toMatchObject({ tanstack: true, strictMode: true });
    const byName = await project({
      'soroe.config.ts':
        "export default { framework: '@storybook/tanstack-react', stories: ['src/*.stories.tsx'] };",
    });
    expect(await loadConfig(byName)).toMatchObject({
      tanstack: true,
      renderer: tanstackReact().renderer,
    });
    const plain = await project({
      'soroe.config.ts': "export default { renderer: 'react', stories: ['src/*.stories.tsx'] };",
    });
    const { tanstack } = await loadConfig(plain);
    expect(tanstack).toBe(false);
  });

  test('a TanStack Start project bundles for the browser: no server code, Start is the mock', async () => {
    const { root, vite: opened } = await openVite({
      'soroe.config.ts':
        "export default { framework: '@storybook/tanstack-react', stories: ['src/*.stories.tsx'] };",
      'vite.config.js': `export default { plugins: [
        { name: 'tanstack-start-core:config', config() { throw new Error('the real plugin must not run'); } },
        { name: 'tanstack:router-generator' },
      ] };`,
      'node_modules/uses-start/package.json':
        '{ "name": "uses-start", "version": "1.0.0", "main": "index.js" }',
      'node_modules/uses-start/index.js':
        "export { getCookie } from '@tanstack/react-start/server';",
      'src/db.ts':
        "import { hostname } from 'node:os'; export const find = (id: string) => id + hostname();",
      'src/main.ts': `
        import { createServerFn } from '@tanstack/react-start';
        import { find } from './db';
        export { getCookie } from 'uses-start';
        export const getUser = createServerFn().handler(({ data }: { data: string }) => find(data));`,
    });
    expect(opened.plugins.map((p) => p['name'])).toEqual([
      'soroe:tanstack:server-code',
      'soroe:tanstack:modules',
    ]);
    const result = await Bun.build({
      entrypoints: [join(root, 'src/main.ts')],
      root,
      outdir: join(root, 'out'),
      target: 'browser',
      external: ['react', 'react/*', '@tanstack/react-router', '@tanstack/react-start'],
      plugins: [vitePlugin(opened, { root })],
    });
    const [output] = result.outputs;
    expect(await output?.text()).not.toMatch(/hostname/u);
    const made = (await import(output?.path ?? '')) as Record<
      string,
      { getMockName: () => string }
    >;
    expect(made['getUser']?.getMockName()).toBe(
      '@tanstack/react-start::createServerFn().handler()',
    );
    // The package in node_modules got the mock too
    expect(made['getCookie']?.getMockName()).toBe('@tanstack/react-start/server::getCookie');
  });
});

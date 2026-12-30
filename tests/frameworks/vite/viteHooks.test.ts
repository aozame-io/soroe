/** The hooks of a project's Vite plugins (src/compile/vite/container.ts, context.ts, filter.ts). */
import { afterAll, describe, expect, spyOn, test } from 'bun:test';
import { join } from 'node:path';

import { Container, scriptType } from '../../../src/compile/vite/container';
import { hookOf } from '../../../src/compile/vite/filter';
import { removeProjects } from '../../support/styleProject';
import { openPlugins, openVite } from '../../support/viteProjects';

afterAll(removeProjects);

describe('filters', () => {
  const lets = (filter: unknown, subject: { id: string; code?: string; moduleType?: string }) =>
    hookOf({ transform: { filter, handler: () => undefined } }, 'transform')?.matches(subject);

  test('patterns, globs and text in every form Vite takes', () => {
    expect(lets(undefined, { id: 'a' })).toBe(true);
    expect(lets({ id: /\.ts$/gu }, { id: '/a.ts' })).toBe(true);
    // The same expression again: `g` must not remember where it was
    const global = /\.ts$/gu;
    expect([1, 2, 3].map(() => lets({ id: global }, { id: '/a.ts' }))).toEqual([true, true, true]);
    expect(lets({ id: '**/*.ts' }, { id: '/x/a.ts' })).toBe(true);
    expect(lets({ id: 'virtual:a' }, { id: 'virtual:a' })).toBe(true);
    expect(lets({ id: ['**/*.js', 5] }, { id: '/x/a.ts' })).toBe(false);
    const sides = { include: ['**/*.ts'], exclude: /node_modules/u };
    expect(lets({ id: sides }, { id: '/x/a.ts' })).toBe(true);
    expect(lets({ id: sides }, { id: '/node_modules/a.ts' })).toBe(false);
    expect(lets({ id: { exclude: '**/*.css' } }, { id: '/a.ts' })).toBe(true);
    expect(lets({ code: 'glob(' }, { id: 'a', code: 'x.glob(1)' })).toBe(true);
    expect(lets({ code: 'glob(' }, { id: 'a', code: 'x' })).toBe(false);
    expect(lets({ moduleType: 'css' }, { id: 'a', moduleType: 'js' })).toBe(false);
    expect(lets({ moduleType: { include: ['js', 'ts'] } }, { id: 'a', moduleType: 'js' })).toBe(
      true,
    );
    // Rolldown's composed filters: the hook sees everything
    expect(lets([{ kind: 'include' }], { id: 'a' })).toBe(true);
  });

  test('a plugin without the hook', () => {
    const plugin = { name: 'x' };
    expect(hookOf(plugin, 'load')).toBeUndefined();
    expect(hookOf(plugin, 'load')).toBeUndefined();
  });
});

test('the kind of a script', () => {
  expect(scriptType('/a.mts?x')).toBe('ts');
  expect(scriptType('~icons/a.jsx')).toBe('jsx');
  expect(scriptType('/a.css')).toBeUndefined();
});

describe('resolving', () => {
  test('aliases, root paths, packages, and plugins before and after them', async () => {
    const { container, root } = await openVite({
      'src/a.ts': '',
      'src/index.ts': '',
      'deep/b.ts': '',
      'vite.config.ts': `import { join } from 'node:path';
        const at = import.meta.dirname;
        export default {
          resolve: { alias: [
            { find: '@', replacement: join(at, 'src') }, { find: 'slash/', replacement: at + '/deep/' },
            { find: /^re-(\\w+)$/g, replacement: at + '/deep/$1' }, { find: 'gone', replacement: './nowhere' },
            { find: 'lib', replacement: 'preact' },
          ] },
          plugins: [
            { name: 'pre', enforce: 'pre', resolveId: (id) => id === 'preact/hooks' ? '\\0mine' : null },
            { name: 'post', resolveId: (id, from) => id.startsWith('v:') ? { id: id + '|' + from } : '' },
          ],
        };`,
    });
    const from = join(root, 'deep/b.ts');
    const at = (name: string): string => join(root, name);
    expect(await container.resolve('@/a?raw', from)).toBe(`${at('src/a.ts')}?raw`);
    expect(await container.resolve('@', from)).toBe(at('src/index.ts'));
    expect(await container.resolve('@x', from)).toBeUndefined();
    expect(await container.resolve('slash/b', from)).toBe(at('deep/b.ts'));
    expect(await container.resolve('re-b', from)).toBe(at('deep/b.ts'));
    expect(await container.resolve('re-b', from)).toBe(at('deep/b.ts'));
    expect(await container.resolve('/src/a', from)).toBe(at('src/a.ts'));
    expect(await container.resolve('/none', from)).toBeUndefined();
    expect(await container.resolve('gone', from)).toBeUndefined();
    expect(await container.resolve('./b', from)).toBe(from);
    expect(await container.resolve('./src/a', '')).toBe(at('src/a.ts'));
    expect(await container.resolve('lib', from)).toContain('/node_modules/preact/');
    expect(await container.resolve('preact/hooks', from)).toBe('\0mine');
    expect(await container.resolve('v:x', from)).toBe(`v:x|${from}`);
  });
});

describe('loading and transforming', () => {
  test('plugins with enforce: pre see the source, the others JavaScript', async () => {
    const { container, root } = await openPlugins(`
      { name: 'late', transform: (code, id) => ({ code: code + '\\n// late ' + /: number/.test(code) }) },
      { name: 'early', enforce: 'pre', transform: (code) => code + '\\n// early ' + /: number/.test(code) },
      { name: 'none', transform: () => null }`);
    const { code, moduleType } = await container.script(
      'const a: number = 1; export const b = <p>{a}</p>;',
      join(root, 'a.tsx'),
      'tsx',
    );
    expect(code).toContain('// early true');
    expect(code).toContain('// late false');
    expect(code).toContain('jsx');
    expect(moduleType).toBe('js');
  });

  test('a script no plugin changes stays TypeScript', async () => {
    const source = 'export const a: number = 1;';
    const nothing = await openPlugins("{ name: 'a', transform: () => undefined }");
    expect(await nothing.container.script(source, '/a.ts', 'ts')).toEqual({
      code: source,
      moduleType: 'ts',
    });
    const none = await openPlugins('');
    expect(none.container.has('transform')).toBe(false);
    expect(await none.container.late(source, '/a.ts', 'ts')).toEqual({
      code: source,
      moduleType: 'ts',
    });
  });

  test('compiles with what the installed Vite has', async () => {
    const { vite } = await openPlugins("{ name: 'a', transform: (code) => code + ';late' }");
    const calls: unknown[] = [];
    const compile = (extra: Record<string, unknown>) =>
      new Container({
        ...vite,
        jsxImportSource: 'preact',
        vite: { ...extra },
      }).late('x', '/a.jsx', 'jsx');
    const tool = (...args: unknown[]): unknown => {
      calls.push(args[2]);
      return { code: 'made' };
    };
    // Vite 8, Vite 5 to 7, and one with neither
    expect(await compile({ transformWithOxc: tool })).toMatchObject({ code: 'made;late' });
    expect(await compile({ transformWithEsbuild: tool })).toMatchObject({ code: 'made;late' });
    expect(await compile({})).toMatchObject({ code: 'x;late' });
    expect(calls).toMatchObject([
      { jsx: { runtime: 'automatic', importSource: 'preact' } },
      { jsx: 'automatic', jsxImportSource: 'preact' },
    ]);
  });

  test('load gives code, or code with its type', async () => {
    const { container } = await openPlugins(`
      { name: 'a', load: { filter: { id: /^\\0/ }, handler: (id) => id === '\\0text' ? 'one' : null } },
      { name: 'b', load: (id) => id === '\\0css' ? { code: 'a{}', moduleType: 'css' } : null }`);
    expect(await container.load('\0text')).toEqual({ code: 'one' });
    expect(await container.load('\0css')).toEqual({ code: 'a{}', moduleType: 'css' });
    expect(await container.load('/a.ts')).toBeUndefined();
  });
});

describe('what hooks get as `this`', () => {
  test('the parts of Vite’s plugin context that make sense here', async () => {
    const { container, root } = await openPlugins(
      `(() => { let started = 0; return {
        name: 'ctx',
        buildStart() { started++; },
        resolveId(id) { return id === 'v:other' ? '\\0other' : null; },
        async load(id) {
          if (id === '\\0other') return 'other';
          this.addWatchFile('/watched');
          const found = await this.resolve('./a.ts', import.meta.dirname + '/x.ts');
          const self = await this.resolve('v:other');
          const other = await this.load({ id: '\\0other' });
          const none = await this.load({ id: '\\0other' });
          return JSON.stringify({
            started, found: found.id, self, other: other.code, watch: this.getWatchFiles(),
            info: this.getModuleInfo('x'), ids: [...this.getModuleIds()], map: this.getCombinedSourcemap().version,
            ast: this.parse('let a = 1').type, client: this.environment.name, mode: this.environment.mode,
            top: this.environment.getTopLevelConfig().command, version: typeof this.meta.viteVersion,
            debug: this.debug('x'),
          });
        },
      }; })()`,
      { 'a.ts': '' },
    );
    const files: string[] = [];
    const loaded = await container.load('v:x', files);
    expect(JSON.parse(loaded?.code ?? '')).toEqual({
      started: 1,
      found: join(root, 'a.ts'),
      // A plugin does not ask itself again
      self: null,
      other: 'other',
      watch: ['/watched'],
      info: null,
      ids: [],
      map: 3,
      ast: 'Program',
      client: 'client',
      mode: 'build',
      top: 'build',
      version: 'string',
    });
    expect(files).toEqual(['/watched']);
  });

  test('messages carry the plugin’s name; errors stop the build', async () => {
    const { container, vite } = await openPlugins(`{
      name: 'talker',
      load(id) {
        if (id === 'error') this.error({ message: 'bad file' });
        if (id === 'thrown') this.error(new TypeError('as it is'));
        if (id === 'emit') this.emitFile({ type: 'asset' });
        if (id === 'parse') this.parse('x');
        this.warn('careful'); this.warn({ message: 'object' }); this.info(() => 'called');
        return 'x';
      },
    }`);
    const warn = spyOn(console, 'warn').mockImplementation(() => undefined);
    const info = spyOn(console, 'log').mockImplementation(() => undefined);
    await container.load('fine');
    const lines = [...warn.mock.calls, ...info.mock.calls].map(String).join('\n');
    warn.mockRestore();
    info.mockRestore();
    expect(lines).toContain('talker: careful');
    expect(lines).toContain('talker: object');
    expect(lines).toContain('talker: called');
    await expect(container.load('error')).rejects.toThrow('talker: bad file');
    await expect(container.load('thrown')).rejects.toThrow(new TypeError('as it is'));
    await expect(container.load('emit')).rejects.toThrow('talker adds files to Vite');
    const old = new Container({ ...vite, vite: {} });
    await expect(old.load('parse')).rejects.toThrow('talker needs Vite 5.1 or later');
  });
});

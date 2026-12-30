import { afterAll, describe, expect, test } from 'bun:test';
import { mkdtemp, mkdir, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  decodeMocks,
  encodeMocks,
  MOCKS_ENV,
  mockPlugin,
  resolveMocks,
  runtimeMockPlugin,
  scanSbMocks,
} from '../../src/compile/mocking/modules';
import { isRecord } from '../../src/shared/guards';
import { automock, resetModuleMocks } from '../../src/story/mocking/runtime';
import { sb } from '../../src/story/run/sb';
import { fn, isMock, mocked } from '../../src/story/testing/fn';

const dirs: string[] = [];
afterAll(async () => {
  await Promise.all(dirs.map((d) => rm(d, { recursive: true, force: true })));
});

async function fixture(files: Record<string, string>): Promise<string> {
  // Mac の一時フォルダは /private/var へのリンクで、読み込む先を探すと本当のパスが返る
  const root = await realpath(await mkdtemp(join(tmpdir(), 'soroe-mocks-')));
  dirs.push(root);
  await Promise.all(Object.entries(files).map(([p, text]) => Bun.write(join(root, p), text)));
  await mkdir(join(root, 'node_modules'), { recursive: true });
  return root;
}

describe('fn() mock helpers', () => {
  test('once / return / resolved / rejected / reset', async () => {
    const spy = fn((n: number) => n * 2);
    spy.mockReturnValueOnce(10).mockReturnValue(1);
    expect([spy(1), spy(1)]).toEqual([10, 1]);
    expect(spy.mock.lastCall).toEqual([1]);
    spy.mockReset();
    expect(spy(2)).toBe(4);
    expect(spy.mock.calls).toEqual([[2]]);

    const load = fn(async (): Promise<string> => 'real');
    load.mockResolvedValueOnce('a').mockRejectedValue('nope');
    expect(await load()).toBe('a');
    await expect(load()).rejects.toThrow('nope');
  });

  test('mocked() narrows spies and rejects plain functions', () => {
    const spy = fn((): number => 1);
    expect(mocked(spy).mockReturnValue(2)()).toBe(2);
    expect(() => mocked(() => 1)).toThrow('is not a mock');
  });
});

describe('automock', () => {
  class Store {
    readonly items: string[] = [];
  }
  const original = { getUser: () => 'real', Store, VERSION: 3 };

  test('functions become spies, classes and values are kept; reset restores', () => {
    const m = automock(original, false, 'session');
    expect(isMock(m['getUser'])).toBe(true);
    expect(m['Store']).toBe(Store);
    expect(m['VERSION']).toBe(3);
    const { getUser } = m;
    if (!isMock(getUser)) throw new Error('not a mock');
    expect(getUser()).toBeUndefined();
    getUser.mockReturnValue('story');
    expect(getUser()).toBe('story');
    resetModuleMocks();
    expect(getUser()).toBeUndefined();
    expect(getUser.getMockName()).toBe('session.getUser');
  });

  test('spy: true keeps the real implementation', () => {
    const { getUser } = automock(original, true, 'session');
    if (!isMock(getUser)) throw new Error('not a mock');
    expect(getUser()).toBe('real');
  });
});

describe('module mocks', () => {
  test('scanSbMocks reads sb.mock calls statically', () => {
    // The runtime call itself does nothing.
    expect(() => {
      sb.mock('./x', { spy: true });
    }).not.toThrow();
    const code = `
      sb.mock(import('../src/lib/session'));
      sb.mock("../src/lib/api.ts", { spy: true });
      // not a call: sb.mocked
    `;
    expect(scanSbMocks(code)).toEqual([
      { spec: '../src/lib/session', spy: false },
      { spec: '../src/lib/api.ts', spy: true },
    ]);
  });

  test('resolveMocks finds __mocks__ files and merges config + preview', async () => {
    const root = await fixture({
      'src/lib/session.ts': 'export const id = () => "real";',
      'src/lib/api.ts': 'export const get = () => 1;',
      'src/lib/__mocks__/api.ts': 'export const get = () => 2;',
      '.soroe/preview.ts': "sb.mock(import('../src/lib/session'), { spy: true });",
    });
    const entries = await resolveMocks(root, ['./src/lib/api.ts'], join(root, '.soroe/preview.ts'));
    expect(entries.map((e) => [e.path, e.replacement, e.spy])).toEqual([
      [join(root, 'src/lib/api.ts'), join(root, 'src/lib/__mocks__/api.ts'), false],
      [join(root, 'src/lib/session.ts'), undefined, true],
    ]);
    const decoded = decodeMocks(encodeMocks(entries, '/c'));
    expect(decoded.cacheDir).toBe('/c');
    expect(decoded.entries.map((e) => e.path)).toEqual(entries.map((e) => e.path));
    // An entry that is none does not cost the others
    const list = '{"entries":[5,{"spec":"a"},{"spec":"b","path":"/b","spy":1}],"cacheDir":2}';
    expect(decodeMocks(list)).toEqual({
      entries: [{ spec: 'b', path: '/b', replacement: undefined, spy: false }],
      cacheDir: '',
    });
    expect(decodeMocks(undefined)).toEqual({ entries: [], cacheDir: '' });
    await expect(resolveMocks(root, ['./missing'], undefined)).rejects.toThrow('cannot resolve');
  });

  test('the dev server plugin reads the mock list from the environment', async () => {
    process.env[MOCKS_ENV] = encodeMocks([], '/c');
    const { default: plugin } = await import('../../src/compile/mocking/servePlugin');
    Reflect.deleteProperty(process.env, MOCKS_ENV);
    expect(plugin.name).toBe('soroe-mocks');
  });

  test('the bundler plugin swaps imports (replacement file and automock)', async () => {
    const root = await fixture({
      'src/lib/session.ts': 'export function id() { return "real"; }',
      'src/lib/api.ts': 'export const get = () => "real-api";',
      'src/lib/__mocks__/api.ts':
        'import { get as real } from "../api";\nexport const get = () => "mock(" + real() + ")";',
      'src/entry.ts':
        'import { id } from "./lib/session";\nimport { get } from "./lib/api";\nexport const out = [typeof id === "function" && "isMockFunction" in id, get()];',
    });
    const entries = await resolveMocks(
      root,
      ['./src/lib/session.ts', './src/lib/api.ts'],
      undefined,
    );
    const result = await Bun.build({
      entrypoints: [join(root, 'src/entry.ts')],
      target: 'bun',
      plugins: [mockPlugin(entries, join(root, 'node_modules/.cache'))],
      throw: true,
    });
    const [output] = result.outputs;
    if (output === undefined) throw new Error('no output');
    const code = await output.text();
    // session.ts goes through the generated automock wrapper; api.ts is replaced by its __mocks__ file
    expect(code).toContain('automock(');
    expect(code).toMatch(/"mock\(" \+ \w+\(\) \+ "\)"/u);
  });

  test('the runtime plugin (bun test) answers onResolve synchronously', async () => {
    const root = await fixture({
      'src/lib/session.ts': 'export function id() { return "real"; }',
      'src/entry.ts': 'import "./lib/session";',
    });
    const entries = await resolveMocks(root, ['./src/lib/session.ts'], undefined);
    const plugin = await runtimeMockPlugin(entries, join(root, 'node_modules/.cache'));
    type Resolve = (args: { path: string; importer: string }) => unknown;
    let onResolve: Resolve = () => undefined;
    const build = {
      onResolve: (_o: unknown, resolver: Resolve) => {
        onResolve = resolver;
      },
    };
    await plugin.setup(build as unknown as Parameters<typeof plugin.setup>[0]);
    const importer = join(root, 'src/entry.ts');
    const swapped: unknown = onResolve({ path: './lib/session', importer });
    const target = isRecord(swapped) ? String(swapped['path']) : '';
    expect(target).toStartWith(join(root, 'node_modules/.cache/mocks/'));
    expect(onResolve({ path: './lib/missing/session', importer })).toBeUndefined();
    expect(onResolve({ path: './lib/session', importer: '' })).toBeUndefined();
  });
});

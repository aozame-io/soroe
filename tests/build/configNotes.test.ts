/** What a config with wrong or too long values tells, and that the rest of it still counts (docs/DATA.md). */
import { afterAll, beforeAll, describe, expect, spyOn, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { buildStatic } from '../../src/server/build/static';
import { checkValues, parsePort } from '../../src/server/cli/cliValues';
import { loadConfig } from '../../src/server/config/config';
import { toUserConfig } from '../../src/server/config/userConfig';
import { isRecord } from '../../src/shared/guards';
import { noting } from '../../src/shared/model/notes';

const ROOT = resolve(import.meta.dir, '../..');
const LONG = 'あ'.repeat(612);
let dir: string;

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'soroe-notes-'));
  await Bun.write(
    join(dir, 'soroe.config.ts'),
    `export default {
      renderer: 'vanilla',
      title: ${JSON.stringify(LONG)},
      port: 70000,
      previewHead: () => 5,
      env: () => ({ TOKEN: 12345678, API: 'x' }),
      refs: { design: { title: ${JSON.stringify(LONG)}, url: 'https://ds.example' } },
    };`,
  );
  await Bun.write(join(dir, 'package.json'), '{"dependencies":{"icons":"1"}}');
  await Bun.write(
    join(dir, 'node_modules/icons/package.json'),
    JSON.stringify({ name: 'icons', storybook: { url: 'https://i.example', title: LONG } }),
  );
  await Bun.write(
    join(dir, 'src/A.stories.ts'),
    'export default { title: "A" }; export const One = { render: () => "one" };',
  );
});
afterAll(() => rm(dir, { recursive: true, force: true }));

const told = (config: unknown): string[] => noting(() => toUserConfig(config)).notes;

describe('the notes of a config', () => {
  test('name the file, the field, the length and the limit', async () => {
    const config = await loadConfig(dir);
    expect(config.title).toBe(`${'あ'.repeat(499)}…`);
    expect(config.port).toBe(6006);
    expect(config.previewHead).toBe('');
    expect(config.define['process.env.API']).toBe('"x"');
    expect(config.notes.toSorted()).toEqual([
      'node_modules/icons/package.json: storybook.title has 612 characters and was cut to 500',
      'soroe.config.ts: env().TOKEN was ignored: expected a string, received a number',
      'soroe.config.ts: port was ignored: 70000 is more than 65535',
      'soroe.config.ts: previewHead() was ignored: expected a string, received a number',
      'soroe.config.ts: refs.design.title has 612 characters and was cut to 500',
      'soroe.config.ts: title has 612 characters and was cut to 500',
    ]);
  });

  test('are printed once by a build', async () => {
    const lines: string[] = [];
    const warn = spyOn(console, 'warn').mockImplementation((...args: unknown[]) => {
      lines.push(args.join(' '));
    });
    await buildStatic({ cwd: dir, check: true, quiet: true });
    warn.mockRestore();
    expect(lines.filter((line) => line.includes('soroe.config.ts: title has 612'))).toHaveLength(1);
  });

  test('say where in a list or an object, and leave the rest alone', () => {
    const config = {
      stories: ['src/**/*.stories.ts', { files: '*.ts' }],
      addons: [false, undefined, './a', 3],
      staticDirs: 'public',
      logLevel: 'loud',
      refs: { a: false, b: { disable: true }, c: { url: 'data:x' } },
      storySort: { order: ['A', ['B', '*']], method: 'random' },
    };
    expect(told(config)).toEqual([
      'stories[1] was ignored: it has no `directory`',
      'staticDirs was ignored: expected a list, received a string',
      'storySort.method was ignored: expected ("alphabetical" | "configure"), received "random"',
      'addons[3] was ignored: expected a string or an object, received a number',
      'logLevel was ignored: expected ("trace" | "debug" | "info" | "warn" | "error" | "silent"), received "loud"',
      'refs.c.url was ignored: expected an address with https:// or a path, without spaces',
      'refs.c was ignored: it has no `url` to use',
    ]);
    const { addons, stories, storySorts } = toUserConfig(config);
    expect(addons).toEqual(['./a']);
    expect(stories).toEqual(['src/**/*.stories.ts']);
    expect(storySorts).toEqual([{ order: ['A', ['B', '*']] }]);
  });

  test('say what an object lacks', () => {
    expect(
      told({
        staticDirs: [{ from: 'a' }],
        mocks: [{ spy: true }],
        addons: [{ options: {} }],
        compare: { title: 'Before' },
      }),
    ).toEqual([
      'staticDirs[0] was ignored: it needs both `from` and `to`',
      'mocks[0] was ignored: it has no `path`',
      'addons[0] was ignored: it has no `name`',
      'compare was ignored: it has no `url`',
    ]);
  });

  test('do not repeat a value that may be a secret', () => {
    expect(told({ env: 'hunter2', compare: 1, viteConfigPath: 1 })).toEqual([
      'env was ignored: expected a function or an object, received a string',
      'viteConfigPath was ignored: expected false or a string, received a number',
      'compare was ignored: expected a list or a string or an object, received a number',
    ]);
    expect(told({ env: 'hunter2', title: { hunter2: 1 } }).join('\n')).not.toContain('hunter2');
  });

  test('name the options Soroe does not have, and the one that was most likely meant', () => {
    expect(
      told({
        titel: 'Demo',
        zzz: 1,
        core: { alowedHosts: [] },
        features: { backgronds: false },
        visual: { treshold: 0.1 },
        storySort: { ordr: [] },
      }),
    ).toEqual([
      'titel is not an option: did you mean `title`?',
      'zzz is not an option',
      'core.alowedHosts is not an option: did you mean `allowedHosts`?',
      'features.backgronds is not an option: did you mean `backgrounds`?',
      'storySort.ordr is not an option: did you mean `order`?',
      'visual.treshold is not an option: did you mean `threshold`?',
    ]);
  });

  test('are none for the configs of the examples', async () => {
    const files = await Array.fromAsync(
      new Bun.Glob('examples/**/soroe.config.ts').scan({ cwd: ROOT, absolute: true }),
    );
    const own = files.filter((file) => !file.includes('/node_modules/'));
    expect(own.length).toBeGreaterThan(20);
    const configs = await Promise.all(
      own.map(async (file) => {
        const module: unknown = await import(file);
        return isRecord(module) ? module['default'] : undefined;
      }),
    );
    expect(configs.every(isRecord)).toBe(true);
    expect(configs.flatMap(told)).toEqual([]);
  });

  test('are none for a config without mistakes, as Storybook has them', () => {
    expect(
      told({
        stories: ['../src/**/*.mdx', { directory: '../lib', titlePrefix: 'Lib' }],
        addons: ['@storybook/addon-docs', { name: '@storybook/addon-mcp', options: { a: 1 } }],
        framework: { name: '@storybook/react-vite', options: {} },
        core: { builder: '@storybook/builder-vite', disableTelemetry: true },
        typescript: { check: false, reactDocgen: 'react-docgen-typescript' },
        docs: { autodocs: 'tag', defaultName: 'Docs' },
        staticDirs: ['../public', { from: './a', to: '/a' }],
        features: { experimentalRSC: true },
        share: { url: undefined },
        viteFinal: (config: unknown) => config,
        env: (env: object) => ({ ...env }),
      }),
    ).toEqual([]);
  });
});

test('a broken package.json is an error, not a project without a framework', async () => {
  await Bun.write(join(dir, 'broken/package.json'), '{ "dependencies": ');
  await expect(loadConfig(join(dir, 'broken'))).rejects.toThrow(
    'package.json cannot be read: it is not JSON',
  );
});

test('the command line refuses values that cannot be one, and names the option', () => {
  expect(['0', ' 8080 ', '65535'].map(parsePort)).toEqual([0, 8080, 65_535]);
  ['', 'x', '-1', '1.5', '65536', '0x50'].forEach((value) => {
    expect(() => parsePort(value)).toThrow('--port takes a whole number from 0 to 65535');
  });
  checkValues({ cwd: '.', changed: '', 'stats-json': '', compare: ['a=https://x'], visual: true });
  expect(() => {
    checkValues({ cwd: '' });
  }).toThrow('--cwd needs a value');
  expect(() => {
    checkValues({ review: ['main', 'x'.repeat(1001)] });
  }).toThrow('--review takes up to 1,000 characters (got 1001)');
});

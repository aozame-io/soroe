/** Storybook's main.ts options: previewBody, managerHead, env, docs.defaultName / docsMode, build.test. */
import { afterAll, beforeAll, describe, expect, spyOn, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { cli } from '../../src/cli';
import { buildIndex } from '../../src/compile/indexer/indexer';
import { devDefines, finishIframeHtml, iframeHtml } from '../../src/server/build/iframe';
import { buildStatic } from '../../src/server/build/static';
import { loadConfig } from '../../src/server/config/config';
import { resolveHtml, toUserConfig } from '../../src/server/config/userConfig';
import { setLogLevel } from '../../src/shared/log';

let dir: string;

const CONFIG = `
export default {
  renderer: 'vanilla',
  previewHead: (head) => head + '<meta name="head">',
  previewBody: '<div id="body-first"></div>',
  managerHead: (head) => head + '<style id="mh"></style>',
  env: (env) => ({ ...env, API_URL: 'https://api.example' }),
  docs: { defaultName: 'Documentation' },
  build: { test: { disableAutoDocs: false, disabledAddons: ['./addon'] } },
  addons: ['./addon'],
};
`;

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'soroe-options-'));
  await Bun.write(join(dir, 'soroe.config.ts'), CONFIG);
  await Bun.write(join(dir, 'addon/preview.ts'), 'export const parameters = { fromAddon: true };');
  await Bun.write(join(dir, '.env'), 'STORYBOOK_FROM_FILE=file\nOTHER=secret\n');
  await Bun.write(
    join(dir, 'src/Hello.stories.ts'),
    `export default { title: 'Hello', tags: ['autodocs'] };
export const World = { render: () => '<p>' + process.env.API_URL + process.env.STORYBOOK_FROM_FILE + '</p>' };
`,
  );
  await Bun.write(join(dir, 'src/Intro.docs.md'), '---\ntitle: Intro\n---\nHello');
});
afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe('main.ts options', () => {
  test('are read like Storybook: HTML functions, env, docs options, build.test', async () => {
    const config = await loadConfig(dir);
    expect(config.previewHead).toBe('<meta name="head">');
    expect(config.previewBody).toBe('<div id="body-first"></div>');
    expect(config.managerHead).toBe('<style id="mh"></style>');
    expect(config.define['process.env.API_URL']).toBe('"https://api.example"');
    expect(config.define['process.env.STORYBOOK_FROM_FILE']).toBe('"file"');
    expect(config.define['process.env.OTHER']).toBeUndefined();
    expect(config.docsDefaultName).toBe('Documentation');
    expect(config.docsMode).toBe(false);
    expect(config.testBuild).toBeUndefined();
    // Default docs globs stay when `docs` is the options object
    expect(config.docs).toEqual(['src/**/*.docs.md', 'src/**/*.mdx', 'docs/**/*.{md,mdx}']);

    const forTests = await loadConfig(dir, { test: true, docsMode: true });
    expect(forTests.testBuild).toEqual({ disableMDXEntries: true, disableAutoDocs: false });
    // build.test.disabledAddons: the project's addon is not loaded
    expect(forTests.addons.length).toBe(config.addons.length - 1);
    expect(forTests.docsMode).toBe(true);
    // build.test.disableDocgen defaults to true
    expect(config.docgen).toBe(true);
    expect(forTests.docgen).toBe(false);
  });

  test('unknown shapes are dropped; env objects merge with STORYBOOK_ variables', async () => {
    const user = toUserConfig({
      previewBody: 3,
      env: { A: 'a', B: 2 },
      docs: { defaultName: 1, docsMode: 'yes' },
      build: { test: { disableMDXEntries: 'no', disabledAddons: [1, 'x'] } },
    });
    expect(user.previewBody).toBeUndefined();
    expect(user.env).toEqual({ A: 'a' });
    expect(user.docs).toEqual({ defaultName: undefined, docsMode: undefined });
    expect(user.build?.test).toEqual({
      disableMDXEntries: undefined,
      disableAutoDocs: undefined,
      disableDocgen: undefined,
      disabledAddons: ['x'],
    });
    expect(toUserConfig({ build: 1 }).build).toBeUndefined();
    expect(toUserConfig({ docs: 'x' }).docs).toBeUndefined();
    const { env } = toUserConfig({ env: () => ({ X: 'x', N: 1 }) });
    expect(typeof env === 'function' ? env({}) : env).toEqual({ X: 'x' });
    expect(resolveHtml('previewHead', undefined, 'base')).toBe('base');
    expect(resolveHtml('previewHead', (h) => `${h}!`, 'base')).toBe('base!');

    await Bun.write(join(dir, 'obj/soroe.config.ts'), `export default { env: { B: 'b' } };`);
    const config = await loadConfig(join(dir, 'obj'));
    expect(config.define['process.env.B']).toBe('"b"');
    expect(config.docsDefaultName).toBe('Docs');
  });

  test('docs.defaultName names generated and Markdown docs pages; build --test leaves pages out', async () => {
    const { index } = await buildIndex(await loadConfig(dir));
    expect(index.entries['hello--documentation']?.name).toBe('Documentation');
    expect(index.entries['hello--docs']).toBeUndefined();
    expect(index.entries['intro--documentation']).toBeDefined();
    const tested = await buildIndex(await loadConfig(dir, { test: true }));
    // disableAutoDocs is false in the config; Markdown pages go (disableMDXEntries defaults to true)
    expect(Object.keys(tested.index.entries).toSorted()).toEqual([
      'hello--documentation',
      'hello--world',
    ]);
  });

  test('the built pages carry previewHead / previewBody / managerHead, env and docsMode', async () => {
    const outDir = join(dir, 'out');
    await buildStatic({ cwd: dir, outDir, quiet: true, docsMode: true });
    const iframe = await Bun.file(join(outDir, 'iframe.html')).text();
    expect(iframe).toMatch(/<body[^>]*>\n?<div id="body-first"><\/div>/u);
    expect(iframe).toContain('<meta name="head">');
    const manager = await Bun.file(join(outDir, 'index.html')).text();
    expect(manager).toMatch(/<style id="mh"><\/style>\n<\/head>/u);
    expect(manager).toContain('"docsMode":true');
    const js = await Promise.all(
      [...new Bun.Glob('assets/*.js').scanSync(outDir)].map((f) =>
        Bun.file(join(outDir, f)).text(),
      ),
    );
    expect(js.some((t) => t.includes('https://api.example') && t.includes('file'))).toBe(true);
  });

  test('CLI: --docs and --test', async () => {
    const quiet = spyOn(console, 'log').mockImplementation(() => undefined);
    try {
      setLogLevel('silent');
      const outDir = join(dir, 'out-test');
      await cli(['build', '--cwd', dir, '-o', outDir, '--test', '--docs']);
      const index = await Bun.file(join(outDir, 'index.json')).text();
      expect(index).toContain('hello--world');
      expect(index).not.toContain('intro--documentation');
      expect(await Bun.file(join(outDir, 'index.html')).text()).toContain('"docsMode":true');
    } finally {
      quiet.mockRestore();
      setLogLevel('info');
    }
  });
});

describe('preview page helpers', () => {
  test('previewBody goes first in <body>', () => {
    const html = iframeHtml(['a.css'], 'a.js', '', '<b>first</b>');
    expect(html).toContain(
      '<body class="sb-show-main sb-main-padded" data-layout="padded">\n<b>first</b><div id="storybook-root">',
    );
    const built = finishIframeHtml(
      iframeHtml(['a.css'], 'a.js', ''),
      new Map(),
      undefined,
      '',
      '<i>x</i>',
    );
    expect(built).toContain(
      '<body class="sb-show-main sb-main-padded" data-layout="padded">\n<i>x</i><div id="storybook-root">',
    );
  });

  test('dev defines: process.env names and plain globals at run time', () => {
    expect(devDefines({})).toBe('');
    expect(devDefines({ 'import.meta.env.X': '"x"' })).toBe('');
    const tag = devDefines({
      'process.env.API': '"</script>"',
      __VERSION__: '"1"',
      'process.env.bad-name': '1',
    });
    expect(tag.match(/<\/?script/gu)).toEqual(['<script', '</script']);
    expect(tag).toBe(
      String.raw`<script>globalThis.process??={};process.env=Object.assign(process.env??{},{"API":"<\/script>"});globalThis["__VERSION__"]="1";</script>`,
    );
  });
});

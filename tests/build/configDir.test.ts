/** `--config-dir`, `framework` as a renderer with options, and `--preview-only` / framing in dev and build. */
import { afterAll, afterEach, beforeAll, describe, expect, spyOn, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { soroeTest } from '../../bin/vitest';
import { cli } from '../../src/cli';
import { buildStatic } from '../../src/server/build/static';
import { loadConfig } from '../../src/server/config/config';
import { startDevServer } from '../../src/server/dev/server';
import { skillsCommand } from '../../src/server/skills/cli';
import { runTools } from '../../src/server/tools/cli';
import { setLogLevel } from '../../src/shared/log';
import { storyTestFooter } from '../../src/vitest';
import { entryIds, fetchJson } from '../support/helpers';

let dir: string;
let folders = 0;

/** A new config folder each time: a config written twice in one millisecond is imported once. */
async function configFolder(code: string): Promise<string> {
  folders += 1;
  const folder = `conf/${String(folders)}`;
  await Bun.write(join(dir, folder, 'soroe.config.ts'), `export default ${code};`);
  return folder;
}

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'soroe-config-dir-'));
  const files: Record<string, string> = {
    'soroe.config.ts': `export default { renderer: 'vanilla', title: 'Root' };`,
    '.soroe/preview.ts': 'export default {};',
    'conf/a/soroe.config.ts': `export default { renderer: 'vanilla', title: 'A', stories: ['a/*.stories.ts'], docs: [] };`,
    'conf/a/preview.ts': 'export default { parameters: { from: "a" } };',
    'conf/a/manager.ts': 'export {};',
    'conf/empty/preview.ts': 'export default {};',
    'a/One.stories.ts': `export default { title: 'One' };\nexport const First = { render: () => '<p>one</p>' };\n`,
    'src/Two.stories.ts': `export default { title: 'Two' };\nexport const Second = { render: () => '<p>two</p>' };\n`,
  };
  await Promise.all(Object.entries(files).map(([f, text]) => Bun.write(join(dir, f), text)));
});
afterAll(() => rm(dir, { recursive: true, force: true }));
afterEach(() => {
  setLogLevel('info');
  process.exitCode = 0;
});

describe('--config-dir', () => {
  test('config, preview and manager come from the folder; paths start at the root', async () => {
    const root = await loadConfig(dir);
    const a = await loadConfig(dir, { configDir: 'conf/a' });
    expect(a.title).toBe('A');
    expect(a.root).toBe(dir);
    expect(a.configDir).toBe(join(dir, 'conf/a'));
    expect(a.preview).toBe(join(dir, 'conf/a/preview.ts'));
    expect(a.manager).toBe(join(dir, 'conf/a/manager.ts'));
    expect(a.outDir).toBe(root.outDir);
    // two catalogs of one project can run at once
    expect(a.cacheDir).not.toBe(root.cacheDir);
    // the root itself is the default
    const same = await loadConfig(dir, { configDir: '.' });
    expect([same.configDir, same.cacheDir]).toEqual([undefined, root.cacheDir]);
  });

  test('a folder without a config is an error', async () => {
    await expect(loadConfig(dir, { configDir: 'conf/empty' })).rejects.toThrow(
      `No soroe.config.ts (or .tsx, .js, .mjs) in ${join(dir, 'conf/empty')} (--config-dir)`,
    );
  });

  test('the commands take -c', async () => {
    const printed: string[] = [];
    const spies = [
      spyOn(console, 'log').mockImplementation((s: unknown) => void printed.push(String(s))),
      spyOn(process.stdout, 'write').mockImplementation((s) => printed.push(String(s)) > 0),
    ];
    try {
      await cli(['index', '--cwd', dir, '-c', 'conf/a']);
      expect(entryIds(JSON.parse(printed.join('\n')))).toEqual(['one--first']);
      printed.length = 0;
      await runTools(['--cwd', dir, '-c', 'conf/a', 'docs', 'list', '--withStoryIds']);
      expect(printed.join('')).toContain('one--first');
      expect(printed.join('')).not.toContain('two--second');
    } finally {
      spies.forEach((s) => {
        s.mockRestore();
      });
    }
    const skill = await skillsCommand(['write-stories', '--cwd', dir, '-c', 'conf/a']);
    expect(skill.out).toContain('conf/a/preview.ts');
  });

  test('the Vitest plugin takes configDir', async () => {
    const { test: options } = await soroeTest({ cwd: dir, configDir: 'conf/a' }).config({});
    expect(options.include.map((p) => p.endsWith('a/*.stories.ts'))).toEqual([true]);
  });
});

describe('framework', () => {
  const load = async (config: string): ReturnType<typeof loadConfig> =>
    loadConfig(dir, { configDir: await configFolder(config) });

  test('a renderer or a Storybook framework picks the renderer and its options', async () => {
    const own = await load(`{ framework: { name: 'react', options: { strictMode: true } } }`);
    expect([own.renderer, own.strictMode]).toEqual(['react', true]);
    const vite = await load(`{ framework: '@storybook/vue3-vite' }`);
    expect([vite.renderer, vite.strictMode]).toEqual(['vue', false]);
    // neither is loaded as an addon, and `renderer` wins
    expect(vite.addons.map((a) => a.id)).toEqual(['measure', 'colorPicker']);
    const both = await load(`{ renderer: 'lit', framework: 'react' }`);
    expect(both.renderer).toBe('lit');
  });

  test('strictMode reaches the canvas and the Vitest tests', async () => {
    const config = await load(
      `{ stories: ['none/*.ts'], docs: [], framework: { name: 'react', options: { strictMode: true } } }`,
    );
    const { writePreviewEntry } = await import('../../src/server/build/builder');
    const entry = await Bun.file(await writePreviewEntry(config, [])).text();
    expect(entry).toContain('settings: { strictMode: true }');
    const line = '__wcRenderer.configure?.({ strictMode: true });';
    expect(storyTestFooter(join(dir, 'x.stories.tsx'), config)).toContain(line);
    const plain = { ...config, strictMode: false };
    expect(storyTestFooter(join(dir, 'x.stories.tsx'), plain)).not.toContain(line);
  });
});

describe('--preview-only', () => {
  test('build leaves the manager out, and preview serves the canvas', async () => {
    const outDir = join(dir, 'out');
    const { files } = await buildStatic({ cwd: dir, outDir, previewOnly: true, quiet: true });
    expect(files).toContain('iframe.html');
    expect(files).toContain('index.json');
    expect(files.filter((f) => f === 'index.html' || f.includes('manager'))).toEqual([]);

    const printed: string[] = [];
    const log = spyOn(console, 'log').mockImplementation((s: unknown) => {
      printed.push(String(s));
    });
    const serve = spyOn(Bun, 'serve');
    try {
      await cli(['preview', '--cwd', dir, '-o', outDir, '-p', '16251', '--host', '127.0.0.1']);
      expect(printed.join('\n')).toContain('http://127.0.0.1:16251/iframe.html?navigator=true');
    } finally {
      const server: unknown = serve.mock.results[0]?.value;
      serve.mockRestore();
      log.mockRestore();
      await (server as ReturnType<typeof Bun.serve>).stop(true);
    }
  });

  test('dev serves the canvas and the index, and no manager', async () => {
    const srv = await startDevServer({
      cwd: dir,
      host: '127.0.0.1',
      port: 16_261,
      previewOnly: true,
    });
    try {
      const manager = await fetch(srv.url);
      expect(manager.status).toBe(404);
      expect(await manager.text()).toContain('/iframe.html?navigator=true');
      const canvas = await fetch(`${srv.url}iframe.html`);
      expect(canvas.status).toBe(200);
      expect(entryIds(await fetchJson(`${srv.url}index.json`))).toEqual(['two--second']);
    } finally {
      await srv.close();
    }
  });
});

describe('security.insecureRemoteIframeEmbed', () => {
  const policies = async (security: string, host: string): Promise<(string | null)[]> => {
    const configDir = await configFolder(`{ renderer: 'vanilla', security: ${security} }`);
    const srv = await startDevServer({ cwd: dir, configDir, host, port: 16_271 });
    try {
      const base = `http://127.0.0.1:${String(srv.server.port)}/`;
      const pages = await Promise.all([fetch(base), fetch(`${base}iframe.html`)]);
      expect(await pages[1].text()).toContain('id="storybook-root"');
      return pages.map((r) => r.headers.get('content-security-policy'));
    } finally {
      await srv.close();
    }
  };

  test('by default only this machine can frame the dev server', async () => {
    const policy =
      "frame-ancestors 'self' http://localhost:* http://*.localhost:* http://127.0.0.1:*";
    expect(await policies('{ insecureIframeMessaging: true }', '0.0.0.0')).toEqual([
      policy,
      policy,
    ]);
  });

  test('true lifts it', async () => {
    expect(await policies('{ insecureRemoteIframeEmbed: true }', '127.0.0.1')).toEqual([
      null,
      null,
    ]);
  });
});

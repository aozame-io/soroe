/** The compiled JSX components, in each framework: on the server, and in a real Chrome. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { warmChrome } from '../../../tests/chrome';
import { buildUi, fixedName, fixNames, FRAMEWORKS, type Framework } from '../build';

warmChrome();

let dir: string;
let view: Bun.WebView;
/** Serves the folder: a page opened as a file may not load modules. */
let server: Bun.Server<undefined>;
const pages = new Map<Framework, string>();

/** The page fixture with the compiled components, as a script that sets `window.ui`. */
async function bundle(framework: Framework): Promise<string> {
  const { outputs } = await Bun.build({
    entrypoints: [join(import.meta.dir, `fixtures/${framework}.ts`)],
    define: { 'process.env.NODE_ENV': '"production"' },
    conditions: [framework],
    plugins: [
      {
        name: 'compiled-components',
        setup(build) {
          build.onResolve({ filter: /\/jsx\/index$/u }, () => ({
            path: join(dir, `${framework}.js`),
          }));
          // The compiled file is in a temp folder, without node_modules
          build.onResolve({ filter: /^(?:preact|react|hono)(?:\/|$)/u }, ({ path }) => ({
            path: Bun.resolveSync(path, import.meta.dir),
          }));
        },
      },
    ],
  });
  const [js] = outputs;
  if (js === undefined) throw new Error('nothing was built');
  return js.text();
}

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'soroe-ui-'));
  await buildUi(dir);
  for (const framework of FRAMEWORKS) {
    const file = join(dir, `page-${framework}.js`);
    // oxlint-disable-next-line no-await-in-loop -- 同上
    await Bun.write(file, await bundle(framework));
    // oxlint-disable-next-line no-await-in-loop -- 同上
    const page = (await import(file)) as { html: () => string };
    pages.set(framework, page.html());
  }
  server = Bun.serve({
    port: 0,
    fetch: (request) => new Response(Bun.file(join(dir, new URL(request.url).pathname))),
  });
  const path = process.env['BUN_CHROME_PATH'];
  const argv = process.getuid?.() === 0 ? ['--no-sandbox'] : [];
  view = new Bun.WebView({
    backend:
      path === undefined || path === ''
        ? { type: 'chrome', url: false, argv }
        : { type: 'chrome', url: false, path, argv },
    width: 800,
    height: 600,
  });
});
afterAll(async () => {
  view.close();
  await server.stop(true);
  await rm(dir, { recursive: true, force: true });
});

test('class names say the file once', () => {
  expect(['btn', 'icon-btn'].map((n) => fixedName('button', n))).toEqual([
    'soroe-button-btn',
    'soroe-button-icon-btn',
  ]);
  expect(['dialog', 'dialog-actions', 'is-wide'].map((n) => fixedName('dialog', n))).toEqual([
    'soroe-dialog',
    'soroe-dialog-actions',
    'soroe-dialog-is-wide',
  ]);
  const { css } = fixNames(
    'tab',
    '/* .no */ .tab.is-on:hover { width: 1.5px; } @media (width > 1.5em) { .x > a {} }',
  );
  expect(css).toBe(
    ' .soroe-tab.soroe-tab-is-on:hover { width: 1.5px; } @media (width > 1.5em) { .soroe-tab-x > a {} }',
  );
});

test('React and hono/jsx give the same HTML on the server, and the stylesheet has its classes', async () => {
  const seen = (['react', 'hono'] as const).map((framework) => {
    // The order of the attributes is up to the framework
    const tags: string[] = [];
    new HTMLRewriter()
      .on('*', {
        element: (el) => {
          const attributes = [...el.attributes].map(([k, v]) => `${k}=${v}`).toSorted();
          tags.push([el.tagName, ...attributes].join(' '));
        },
      })
      .transform(pages.get(framework) ?? '');
    return tags;
  });
  expect(seen[0]).toEqual(seen[1] ?? []);
  const css = await Bun.file(join(dir, 'styles.css')).text();
  const classes = [...(pages.get('react') ?? '').matchAll(/class="(?<names>[^"]*)"/gu)]
    .flatMap((m) => (m.groups?.['names'] ?? '').split(' '))
    .filter((name) => name !== 'mine');
  expect(classes).toContain('soroe-dialog-is-wide');
  expect(classes.filter((name) => !css.includes(`.${name}`))).toEqual([]);
});

describe.each(FRAMEWORKS)('%s', (framework) => {
  const open = () => view.evaluate<boolean>('document.querySelector("dialog").open');
  const state = async (): Promise<unknown> => {
    // The frameworks draw after the event, in a later task
    await view.evaluate(
      'new Promise((r) => setTimeout(() => requestAnimationFrame(() => r(1)), 50))',
    );
    return JSON.parse(
      await view.evaluate<string>('document.querySelector("main > output").textContent'),
    );
  };
  const load = async (script: string): Promise<void> => {
    await Bun.write(
      join(dir, `${framework}.html`),
      `<!doctype html><html lang="en"><link rel="stylesheet" href="styles.css"><body><div id="root">${pages.get(framework) ?? ''}</div>${script}`,
    );
    await view.navigate(`${server.url.href}${framework}.html`);
  };

  const START = `<script type="module">import { start } from './page-${framework}.js'; start(document.getElementById('root'));</script>`;

  test.skipIf(framework === 'preact')(
    'without client JavaScript, the buttons open and close the dialog',
    async () => {
      await load('');
      expect(await open()).toBe(false);
      await view.click('#open');
      expect(await open()).toBe(true);
      expect(await view.evaluate<number>('document.querySelector("dialog").offsetWidth')).toBe(720);
      await view.click('#close');
      expect(await open()).toBe(false);
    },
  );

  test('hydrated, fields and buttons report what the user does', async () => {
    await load(START);
    expect(await state()).toEqual({ name: '', on: false, clicks: 0, closed: false });
    await view.click('#name');
    await view.type('abc');
    expect(await state()).toMatchObject({ name: 'abc' });
    expect(
      await view.evaluate<string | null>('document.activeElement.getAttribute("aria-invalid")'),
    ).toBe('true');
    await view.click('main > label');
    await view.click('#count');
    await view.click('#open');
    await view.press('Escape');
    expect(await state()).toEqual({ name: 'abc', on: true, clicks: 1, closed: true });
  });

  test('tabs, tools and menus keep what the user chose', async () => {
    await load(START);
    const bar = async (): Promise<unknown> => {
      await state();
      return JSON.parse(await view.evaluate<string>('document.querySelector("#bar").textContent'));
    };
    const has = (selector: string) =>
      view.evaluate<boolean>(`document.querySelector(${JSON.stringify(selector)}) !== null`);
    expect(await bar()).toEqual({ tab: 'a', theme: 'light', hover: false, grid: false });
    await view.click('[role="tab"]:last-child');
    await view.click('[aria-label="Grid"]');
    expect(await bar()).toMatchObject({ tab: 'b', grid: true });
    expect(await has('[role="tab"]:last-child[aria-selected="true"]')).toBe(true);
    expect(await has('[aria-label="Grid"][aria-pressed="true"]')).toBe(true);
    expect(await has('[role="menuitemcheckbox"][aria-checked="true"] svg')).toBe(true);

    expect(await has('.mine[aria-label="Hide"]:not([aria-pressed])')).toBe(true);

    await view.click('[data-tool="Theme"]');
    expect(await has('[data-tool="Theme"][aria-expanded="true"]')).toBe(true);
    // The bar drawn again under the open list
    await view.evaluate(`document.querySelector('[aria-label="Grid"]').click()`);
    expect(await bar()).toMatchObject({ grid: false });
    expect(await has('[data-tool="Theme"][aria-expanded="true"]')).toBe(true);
    expect(await has('[role="listbox"]')).toBe(true);
    await view.click('[role="option"][data-value="dark"]');
    expect(await bar()).toMatchObject({ theme: 'dark' });
    expect(await has('[role="listbox"]')).toBe(false);
    expect(await has('[data-tool="Theme"][aria-expanded="false"][aria-label="Theme: Dark"]')).toBe(
      true,
    );

    await view.click('summary');
    await view.click('details input');
    expect(await bar()).toMatchObject({ hover: true });
    expect(await has('details[open]')).toBe(true); // stays open for the next one
    await view.click('[role="tab"]');
    expect(await has('details[open]')).toBe(false);
  });
});

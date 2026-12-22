/** The packed design system in a React project outside this repository: its types, its build, its page. */
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { cp, mkdir, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { warmChrome } from '../../../tests/chrome';
import { packUi } from '../pack';

warmChrome();

let app: string;
let server: Bun.Server<undefined> | undefined;
let view: Bun.WebView | undefined;

beforeAll(async () => {
  app = await mkdtemp(join(tmpdir(), 'soroe-react-app-'));
  await cp(join(import.meta.dir, 'fixtures/reactApp'), app, { recursive: true });
  await packUi(join(app, 'node_modules/@soroe/ui'));
  await mkdir(join(app, 'node_modules/@types'), { recursive: true });
  const installed = (name: string): string =>
    dirname(Bun.resolveSync(`${name}/package.json`, import.meta.dir));
  await Promise.all(
    ['react', 'react-dom', 'scheduler', '@types/react', '@types/react-dom', 'csstype'].map((name) =>
      symlink(installed(name), join(app, 'node_modules', name)),
    ),
  );
}, 60_000);
afterAll(async () => {
  view?.close();
  await server?.stop(true);
  await rm(app, { recursive: true, force: true });
});

test('the types fit a strict React project, and a wrong prop is an error', async () => {
  const check = () => Bun.$`bun check --no-script -p .`.cwd(app).nothrow().quiet();
  const good = await check();
  expect(good.exitCode, good.stdout.toString() + good.stderr.toString()).toBe(0);
  const main = join(app, 'main.tsx');
  const source = await Bun.file(main).text();
  await Bun.write(main, source.replace('tone="primary"', 'tone="loud"'));
  const bad = await check();
  await Bun.write(main, source);
  expect(bad.exitCode).not.toBe(0);
  expect(bad.stdout.toString() + bad.stderr.toString()).toContain('loud');
}, 30_000);

test('a small app works: a form, a menu, a notice and the dark theme', async () => {
  const built = await Bun.build({
    entrypoints: [join(app, 'index.html')],
    outdir: join(app, 'out'),
    define: { 'process.env.NODE_ENV': '"production"' },
  });
  expect(built.success).toBe(true);
  server = Bun.serve({
    port: 0,
    fetch: (request) => {
      const { pathname } = new URL(request.url);
      return new Response(Bun.file(join(app, 'out', pathname === '/' ? 'index.html' : pathname)));
    },
  });
  const path = process.env['BUN_CHROME_PATH'];
  const argv = process.getuid?.() === 0 ? ['--no-sandbox'] : [];
  const page = new Bun.WebView({
    backend:
      path === undefined || path === ''
        ? { type: 'chrome', url: false, argv }
        : { type: 'chrome', url: false, path, argv },
    width: 800,
    height: 600,
  });
  view = page;
  await page.navigate(server.url.href);
  const settle = (): Promise<unknown> =>
    page.evaluate('new Promise((r) => setTimeout(() => requestAnimationFrame(() => r(1)), 50))');
  const text = async (): Promise<string> => {
    await settle();
    return page.evaluate<string>('document.body.innerText');
  };
  const background = (): Promise<string> =>
    page.evaluate<string>('getComputedStyle(document.body).backgroundColor');

  await page.click('button[type="submit"]');
  expect(await text()).toContain('Write a name.');
  expect(await page.evaluate<string>('document.activeElement.name')).toBe('name');
  await page.type('Ren');
  await page.press('Enter');
  expect(await text()).toContain('Ren was invited.');

  await page.click('summary');
  await page.click('[role="menuitem"]');
  expect(await text()).not.toContain('Aoi');

  const light = await background();
  await page.click('label:has([role="switch"])');
  await settle();
  expect(await background()).not.toBe(light);
}, 30_000);

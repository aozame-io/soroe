// Saving a story file swaps the module in place (Bun's HMR) instead of reloading the preview page.
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { startDevServer, type DevServer } from '../../src/server/dev/server';
import { warmChrome } from '../support/chrome';

warmChrome();

let dir: string;
let srv: DevServer;
let view: Bun.WebView;

const story = (text: string) =>
  `export default { title: 'Hot' };\nexport const Story = { render: () => '<p id="msg">${text}</p>' };\n`;

/**
 * Bun drops an update made before the page has subscribed ("s…" on the HMR socket), and on a slow
 * machine the story can be on screen before that. So the tests save only once `__subscribed` is set.
 */
const WATCH_SUBSCRIBE = `{
  const send = WebSocket.prototype.send;
  WebSocket.prototype.send = function (data) {
    send.call(this, data);
    if (this.url.endsWith('/_bun/hmr') && String(data).startsWith('s')) globalThis.__subscribed = true;
  };
}`;

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'soroe-hmr-'));
  await Bun.write(join(dir, 'src/Hot.stories.ts'), story('before'));
  srv = await startDevServer({ cwd: dir, renderer: 'vanilla', port: 16_106 });
  const path = process.env['BUN_CHROME_PATH'];
  const argv = process.getuid?.() === 0 ? ['--no-sandbox'] : [];
  view = new Bun.WebView({
    backend:
      path === undefined || path === ''
        ? { type: 'chrome', url: false, argv }
        : { type: 'chrome', url: false, path, argv },
    width: 1024,
    height: 768,
  });
  await view.navigate('about:blank');
  await view.cdp('Page.enable');
  await view.cdp('Page.addScriptToEvaluateOnNewDocument', { source: WATCH_SUBSCRIBE });
});
afterAll(async () => {
  view.close();
  await srv.close();
  await rm(dir, { recursive: true, force: true });
});

async function until(expr: string, timeout = 10_000): Promise<void> {
  const deadline = Date.now() + timeout;
  // oxlint-disable-next-line no-restricted-syntax, no-await-in-loop -- ページの変化を順番にポーリングするため
  while (!(await view.evaluate<boolean>(expr))) {
    if (Date.now() > deadline) throw new Error(`timed out waiting for ${expr}`);
    // oxlint-disable-next-line no-await-in-loop -- 同上
    await Bun.sleep(20);
  }
}

const IFRAME = 'document.querySelector("iframe")?.contentWindow';

test('standalone preview: a saved story re-renders without a page reload', async () => {
  await view.navigate(`${srv.url}iframe.html?id=hot--story`);
  await until(`document.querySelector("#msg")?.textContent === "before"`);
  await until('globalThis.__subscribed === true');
  await view.evaluate('globalThis.__marker = 1');
  await Bun.write(join(dir, 'src/Hot.stories.ts'), story('after'));
  await until(`document.querySelector("#msg")?.textContent === "after"`);
  expect(await view.evaluate<number | undefined>('globalThis.__marker')).toBe(1);
});

test('inside the manager: the story is selected again without a reload', async () => {
  await Bun.write(join(dir, 'src/Hot.stories.ts'), story('one'));
  await srv.rebuild();
  await view.navigate(`${srv.url}?path=/story/hot--story`);
  await until(`${IFRAME}?.document.querySelector("#msg")?.textContent === "one"`);
  await until(`${IFRAME}.__subscribed === true`);
  await view.evaluate(`document.querySelector("iframe").contentWindow.__marker = 2`);
  await Bun.write(join(dir, 'src/Hot.stories.ts'), story('two'));
  await until(`${IFRAME}?.document.querySelector("#msg")?.textContent === "two"`);
  expect(await view.evaluate<number | undefined>(`${IFRAME}.__marker`)).toBe(2);
});

test('a story file added while the page is open can be shown, and removed again', async () => {
  const file = join(dir, 'src/Added.stories.ts');
  await Bun.write(
    file,
    "export default { title: 'Added' };\nexport const Story = { render: () => '<p id=\"added\">new</p>' };\n",
  );
  await srv.rebuild();
  await view.navigate(`${srv.url}?path=/story/added--story`);
  await until(`${IFRAME}?.document.querySelector("#added")?.textContent === "new"`);
  await rm(file);
  await srv.rebuild();
  await view.navigate(`${srv.url}?path=/story/hot--story`);
  await until(`${IFRAME}?.document.querySelector("#msg") != null`);
});

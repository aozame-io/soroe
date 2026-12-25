/** Pages with the compiled components, one for each framework, open in a real Chrome. */
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { buildUi, FRAMEWORKS, type Framework } from '../build';
import { bundlePage } from './bundlePage';

export type Pages = {
  /** Where the built package is. */
  dir: string;
  view: Bun.WebView;
  /** What the server draws. Empty for Preact. */
  html: ReadonlyMap<Framework, string>;
  /** Opens the page. Without `isStarted` there is only the HTML of the server. */
  load: (framework: Framework, isStarted?: boolean) => Promise<void>;
  /** Waits until what changed is drawn and nothing moves to its place any more, and reads the JSON that the page writes into an element. */
  read: (selector: string) => Promise<unknown>;
  close: () => Promise<void>;
};

export async function openPages(): Promise<Pages> {
  const dir = await mkdtemp(join(tmpdir(), 'soroe-ui-'));
  await buildUi(dir);
  const html = new Map<Framework, string>();
  // oxlint-disable-next-line no-restricted-syntax -- 1 つずつ作るほうが、落ちたものが分かる
  for (const framework of FRAMEWORKS) {
    const file = join(dir, `page-${framework}.js`);
    // oxlint-disable-next-line no-await-in-loop -- 同上
    await Bun.write(file, await bundlePage(framework, dir));
    // oxlint-disable-next-line no-await-in-loop -- 同上
    const page = (await import(file)) as { html: () => string };
    html.set(framework, page.html());
  }
  // A page opened as a file may not load modules
  const server = Bun.serve({
    port: 0,
    fetch: (request) => new Response(Bun.file(join(dir, new URL(request.url).pathname))),
  });
  const path = process.env['BUN_CHROME_PATH'];
  const argv = process.getuid?.() === 0 ? ['--no-sandbox'] : [];
  const view = new Bun.WebView({
    backend:
      path === undefined || path === ''
        ? { type: 'chrome', url: false, argv }
        : { type: 'chrome', url: false, path, argv },
    width: 800,
    height: 600,
  });
  return {
    dir,
    view,
    html,
    load: async (framework, isStarted = true) => {
      const script = `<script type="module">import { start } from './page-${framework}.js'; start(document.getElementById('root'));</script>`;
      await Bun.write(
        join(dir, `${framework}.html`),
        `<!doctype html><html lang="en"><link rel="stylesheet" href="styles.css"><body><div id="root">${html.get(framework) ?? ''}</div>${isStarted ? script : ''}`,
      );
      await view.navigate(`${server.url.href}${framework}.html`);
    },
    read: async (selector) => {
      // The frameworks draw after the event, in a later task. Then what comes in has to be in its place. No longer
      // than a second: a spinner has no end, and what is in a closed `<details>` never says that it is finished
      await view.evaluate(`new Promise((r) => setTimeout(() => requestAnimationFrame(r), 50)).then(() => {
        // Nor has one that goes with the scrolling: it stands still until somebody scrolls
        const moving = document.getAnimations().filter((one) =>
          one.timeline === document.timeline && one.effect?.getComputedTiming().endTime !== Infinity);
        return Promise.race([
          Promise.allSettled(moving.map((one) => one.finished)),
          new Promise((r) => setTimeout(r, 1000)),
        ]).then(() => 1);
      })`);
      const json: unknown = JSON.parse(
        await view.evaluate<string>(`document.querySelector('${selector}').textContent`),
      );
      return json;
    },
    close: async () => {
      view.close();
      await server.stop(true);
      await rm(dir, { recursive: true, force: true });
    },
  };
}

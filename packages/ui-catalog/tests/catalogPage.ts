/** The built catalog in one page of Chrome, for the tests that look at the drawn stories themselves. */
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { waitForRuntime } from '../../../src/runner/runnerPage';

const ROOT = join(import.meta.dir, '../../..');

export type Result = { status: string; error?: string };
export type Catalog = { view: Bun.WebView; stories: string[]; close: () => Promise<void> };

/** Builds the catalog, serves it and opens its canvas. `close` puts everything away. */
export async function openCatalog(): Promise<Catalog> {
  const dir = await mkdtemp(join(tmpdir(), 'soroe-a11y-'));
  await Bun.$`bun src/cli.ts build --cwd packages/ui-catalog --out ${dir}`.cwd(ROOT).quiet();
  const index = (await Bun.file(join(dir, 'index.json')).json()) as {
    entries: Record<string, { id: string; type: string }>;
  };
  const stories = Object.values(index.entries)
    .filter(({ type }) => type === 'story')
    .map(({ id }) => id);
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
  await view.navigate(`${server.url.href}iframe.html`);
  await waitForRuntime(view, 30_000);
  // Else the page has no focus events once the Tab key has left it for the browser's own buttons
  await view.cdp('Emulation.setFocusEmulationEnabled', { enabled: true });
  return {
    view,
    stories,
    close: async () => {
      view.close();
      await server.stop(true);
      await rm(dir, { recursive: true, force: true });
    },
  };
}

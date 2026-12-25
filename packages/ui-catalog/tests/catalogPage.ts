/** The built catalog in a page of its own, for the tests that go through every story (a11y*.test.ts). */
import { afterAll, beforeAll } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { waitForRuntime } from '../../../src/runner/runnerPage';
import { warmChrome } from '../../../tests/chrome';

const ROOT = join(import.meta.dir, '../../..');

export type Result = { status: string; error?: string };

/**
 * The stories are gone through in parts, each a test with a time limit of its own: one test for all
 * of them comes nearer to its limit with every story that is added.
 */
export const PARTS = [1, 2, 3, 4, 5, 6, 7, 8];

export type CatalogPage = {
  view: () => Bun.WebView;
  /** What the page is told of the user's settings. What is not given goes back to the default. */
  media: (settings: {
    'forced-colors'?: 'active';
    'prefers-reduced-motion'?: 'reduce';
  }) => Promise<unknown>;
  /** Draws each story of a part, runs its play function and axe, then `look`. Returns what is wrong, by story. */
  onEach: (
    part: number,
    theme: 'Light' | 'Dark',
    look: () => Promise<string[]>,
  ) => Promise<string[]>;
};

/**
 * Builds the catalog and opens it before the tests of a file. Each file has its own page, so that
 * `bun test --parallel` goes through the stories in several pages at once.
 */
export function catalogPage(): CatalogPage {
  let dir: string;
  let view: Bun.WebView;
  let server: Bun.Server<undefined>;
  let stories: string[];

  warmChrome();
  beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), 'soroe-a11y-'));
    await Bun.$`bun src/cli.ts build --cwd packages/ui-catalog --out ${dir}`.cwd(ROOT).quiet();
    const index = (await Bun.file(join(dir, 'index.json')).json()) as {
      entries: Record<string, { id: string; type: string }>;
    };
    stories = Object.values(index.entries)
      .filter(({ type }) => type === 'story')
      .map(({ id }) => id);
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
    await view.navigate(`${server.url.href}iframe.html`);
    await waitForRuntime(view, 30_000);
    // Else the page has no focus events once the Tab key has left it for the browser's own buttons
    await view.cdp('Emulation.setFocusEmulationEnabled', { enabled: true });
  }, 60_000);
  afterAll(async () => {
    view.close();
    await server.stop(true);
    await rm(dir, { recursive: true, force: true });
  });

  return {
    view: () => view,
    media: (settings) =>
      view.cdp('Emulation.setEmulatedMedia', {
        features: (['forced-colors', 'prefers-reduced-motion'] as const).map((name) => ({
          name,
          value: settings[name] ?? '',
        })),
      }),
    async onEach(part, theme, look) {
      const mine = stories.filter((_, at) => at % PARTS.length === part - 1);
      if (mine.length === 0) return ['the catalog has no stories'];
      const wrong: string[] = [];
      // oxlint-disable-next-line no-restricted-syntax -- 1 つのページで順に描く
      for (const id of mine) {
        // oxlint-disable-next-line no-await-in-loop -- 同上
        const { status, error, ...rest } = await view.evaluate<Result>(
          `globalThis.__SOROE__.test(${JSON.stringify(id)}, ${JSON.stringify({ theme })})`,
        );
        if (status !== 'passed') wrong.push(`${id}: ${error ?? JSON.stringify(rest)}`);
        // oxlint-disable-next-line no-await-in-loop -- 同上
        const found = await look();
        wrong.push(...found.map((text) => `${id}: ${text}`));
      }
      return wrong;
    },
  };
}

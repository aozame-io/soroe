/**
 * The pictures of the links to stories (`share.pictures`): each story as `soroe test --visual` sees it, on
 * the card of Najimu. Taken from the finished build, so that a build without them does none of this.
 */
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { log } from '../../shared/log';
import { SHARE_DIR, shareTitle, type ShareConfig } from '../../shared/options/share';
import { ownPath } from '../../shared/ownPaths';
import type { IndexEntry, StoryIndex } from '../../shared/types';
import type { ShareCard } from '../../ui/common/shareCard';
import { serveDir, serverUrl } from '../build/serveStatic';
import { sharePageHtml } from '../build/share';
import { capture, setViewport, shoot } from '../visual/visualCapture';
import { DEFAULT_VIEWPORT } from '../visual/visualSettings';
import { defaultWorkers } from './runner';
import { isHeld, openPage, openView, runStory } from './runnerPage';

const CARD = { width: 1200, height: 630 };
const TIMEOUT = 15_000;
/** Pixels for each one of the page, as most screens have now. */
const SCALE = 2;

/** The page that draws the cards, in a folder of its own: nothing of it goes into the catalog. */
async function cardPage(outdir: string): Promise<void> {
  const { outputs } = await Bun.build({
    entrypoints: [ownPath('#internal/ui/common/shareCard')],
    outdir,
    target: 'browser',
    loader: { '.woff2': 'file' },
    define: { 'process.env.NODE_ENV': '"production"' },
    naming: { entry: 'card.[ext]' },
  });
  if (outputs.length === 0)
    throw new Error('the page for the pictures of links could not be built');
  await Bun.write(
    join(outdir, 'index.html'),
    '<!doctype html><html lang="en"><body><script type="module" src="./card.js"></script></body></html>',
  );
}

/** The width and the height that a PNG says it has. */
function sizeOf(png: Uint8Array): { width: number; height: number } {
  const view = new DataView(png.buffer, png.byteOffset);
  return { width: view.getUint32(16) / SCALE, height: view.getUint32(20) / SCALE };
}

export type SharePicturesOptions = {
  outDir: string;
  index: StoryIndex;
  share: ShareConfig;
  /** The name of the catalog. */
  title: string;
};

/** Writes a PNG for each story, and its page again, now with the picture. Returns the stories without one. */
export async function writeSharePictures({
  outDir,
  index,
  share,
  title: siteName,
}: SharePicturesOptions): Promise<string[]> {
  const t0 = performance.now();
  const stories = Object.values(index.entries).filter(({ type }) => type === 'story');
  const cards = await mkdtemp(join(tmpdir(), 'soroe-share-'));
  const listen = { port: 0, hostname: '127.0.0.1' };
  const servers = [serveDir(outDir, listen), serveDir(cards, listen)] as const;
  const url = `${serverUrl(servers[0])}iframe.html`;
  const views: Bun.WebView[] = [];
  const failed: string[] = [];

  const take = async (view: Bun.WebView, card: Bun.WebView, entry: IndexEntry): Promise<void> => {
    const result = await runStory(view, entry, TIMEOUT, { visual: true, a11y: false });
    if (result.status !== 'passed') throw new Error(result.error);
    const { png } = await shoot(view, {}, DEFAULT_VIEWPORT, undefined, SCALE);
    const props: ShareCard = {
      title: shareTitle(entry),
      description: entry.title.replaceAll('/', ' / '),
      siteName,
      png: png.toBase64(),
      ...sizeOf(png),
    };
    await card.evaluate(`globalThis.__SOROE_SHARE__(${JSON.stringify(props)})`);
    const file = join(outDir, SHARE_DIR, entry.id);
    await Bun.write(`${file}.png`, await capture(card, { x: 0, y: 0, ...CARD }, CARD));
    await Bun.write(`${file}.html`, sharePageHtml(share, siteName, entry, true));
  };

  const open = async (): Promise<Bun.WebView> => {
    const view = await openView(url, undefined, TIMEOUT);
    views.push(view);
    await setViewport(view, DEFAULT_VIEWPORT);
    return view;
  };
  const queue = stories.values();
  const work = async (): Promise<void> => {
    let view = await open();
    const card = await openPage(serverUrl(servers[1]), undefined);
    views.push(card);
    await setViewport(card, CARD);
    /* oxlint-disable no-await-in-loop -- 1 つのページではストーリーを順番に撮る */
    // oxlint-disable-next-line no-restricted-syntax -- 1 つのページではストーリーを順番に撮る
    for (const entry of queue) {
      if (await isHeld(view)) {
        view.close();
        view = await open();
      }
      try {
        await take(view, card, entry);
      } catch (error) {
        failed.push(entry.id);
        log.debug(`no picture of ${entry.id}: ${String(error)}`);
      }
    }
    /* oxlint-enable no-await-in-loop */
  };

  try {
    await cardPage(cards);
    const count = Math.min(defaultWorkers(), stories.length);
    await Promise.all(Array.from({ length: count }, work));
  } finally {
    views.forEach((view) => {
      view.close();
    });
    await Promise.all(servers.map((server) => server.stop(true)));
    await rm(cards, { recursive: true, force: true });
  }
  const taken = stories.length - failed.length;
  log.info(
    `took ${log.bold(String(taken))} pictures for links ${log.dim(`(${String(Math.round(performance.now() - t0))} ms)`)}`,
  );
  if (failed.length > 0)
    log.warn(
      `${String(failed.length)} stories have no picture for their link: ${failed.join(', ')}`,
    );
  return failed;
}

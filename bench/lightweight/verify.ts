/**
 * Checks that each static build really holds the catalog: every one of the 45 stories is opened
 * on its own in headless Chrome, and counts as rendered once the theme wrapper (.app-root, put
 * there by the catalog's decorator or by the adapter) has content. Run after build.ts.
 *
 * usage: bun verify.ts <work-dir> <out.json> [tool...]
 */
import { existsSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import type { Page } from '@playwright/test';

import { launch, pickTools, readJson, sleep } from './common';
import type { StoryRef } from './tools';

const [workArg, outFile, ...names] = process.argv.slice(2);
if (workArg === undefined || outFile === undefined)
  throw new Error('usage: bun verify.ts <work-dir> <out.json> [tool...]');
const tools = pickTools(names);

/** A plain static file server for one build folder (folders answer with their index.html). */
function serve(dir: string): { url: string; stop: () => void } {
  const server = Bun.serve({
    port: 0,
    fetch(req) {
      let file = path.join(dir, decodeURIComponent(new URL(req.url).pathname));
      if (!file.startsWith(dir)) return new Response('forbidden', { status: 403 });
      if (existsSync(file) && statSync(file).isDirectory()) file = path.join(file, 'index.html');
      return existsSync(file)
        ? new Response(Bun.file(file))
        : new Response('not found', { status: 404 });
    },
  });
  return { url: `http://localhost:${String(server.port)}`, stop: () => void server.stop(true) };
}

/** True once some frame of the page shows story content inside the theme wrapper. */
async function rendered(page: Page, timeoutMs: number): Promise<boolean> {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    for (const frame of page.frames()) {
      const found = await frame.$('.app-root > *').catch(() => null);
      if (found !== null) return true;
    }
    await sleep(50);
  }
  return false;
}

const browser = await launch();
const result: Record<string, { rendered: number; total: number; failed: string[] }> = {};
try {
  for (const tool of tools) {
    const stories = readJson<StoryRef[]>(path.join(workArg, `stories-${tool.framework}.json`));
    const server = serve(path.resolve(workArg, tool.name, tool.build.out));
    const failed: string[] = [];
    try {
      const context = await browser.newContext();
      for (const story of stories) {
        const page = await context.newPage();
        await page.goto(tool.staticStoryUrl(server.url, story)).catch(() => undefined);
        if (!(await rendered(page, 15_000))) failed.push(`${story.title} / ${story.name}`);
        await page.close();
      }
      await context.close();
    } finally {
      server.stop();
    }
    result[tool.name] = { rendered: stories.length - failed.length, total: stories.length, failed };
    console.log(
      `  verify ${tool.name}: ${String(stories.length - failed.length)}/${String(stories.length)} stories rendered`,
    );
  }
} finally {
  await browser.close();
}
writeFileSync(outFile, `${JSON.stringify(result, null, 2)}\n`);

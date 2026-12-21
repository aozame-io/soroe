/**
 * Dev server, cold: caches removed, server started, the Button "Primary" story opened in the
 * tool's UI. `first_story_ms` = start → the button is on screen. Then Button's source is saved
 * three times with a new attribute; `hmr_ms` = save → the attribute is on screen.
 * Frames are polled every few ms, so each number may be a few ms late (the same for all tools).
 *
 * usage: bun dev.ts <work-dir> <runs> <out.json> [tool...]
 */
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import type { Page } from '@playwright/test';

import { launch, median, pickTools, sleep, toolEnv } from './common';
import type { Tool } from './tools';

const [workArg, runsArg, outFile, ...names] = process.argv.slice(2);
if (workArg === undefined || runsArg === undefined || outFile === undefined) {
  throw new Error('usage: bun dev.ts <work-dir> <runs> <out.json> [tool...]');
}
const tools = pickTools(names);
const runs = Number(runsArg);
const PORT = 6406;

/** The edit made to the Button component, per framework. */
const HMR = {
  react: {
    file: 'src/components/Button.tsx',
    find: 'className={`btn',
    insert: (tag: string) => `data-hmr="${tag}" className={\`btn`,
  },
  vue: {
    file: 'src/components/Button.vue',
    find: ":class=\"['btn'",
    insert: (tag: string) => `data-hmr="${tag}" :class="['btn'`,
  },
} as const;

/** Polls every frame of the page until the selector matches; returns the time it was seen. */
async function seen(page: Page, selector: string, timeoutMs: number): Promise<number> {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    for (const frame of page.frames()) {
      if ((await frame.$(selector).catch(() => null)) !== null) return performance.now();
    }
    await sleep(5);
  }
  throw new Error(`"${selector}" did not appear within ${String(timeoutMs)} ms`);
}

async function untilHttp(proc: Bun.Subprocess, url: string): Promise<void> {
  const end = Date.now() + 180_000;
  while (Date.now() < end) {
    if (proc.exitCode !== null) throw new Error(`dev server exited with ${String(proc.exitCode)}`);
    try {
      const res = await fetch(url);
      if (res.status < 500) return;
    } catch {
      // not listening yet
    }
    await sleep(10);
  }
  throw new Error('dev server did not answer within 180 s');
}

function stop(proc: Bun.Subprocess): void {
  // The tools start child processes (esbuild, workers): end the whole process group.
  try {
    process.kill(-proc.pid, 'SIGKILL');
  } catch {
    proc.kill('SIGKILL');
  }
}

async function once(tool: Tool, page: Page): Promise<{ first: number; hmr: number[] }> {
  const root = path.join(workArg ?? '', tool.name);
  for (const c of tool.caches) rmSync(path.join(root, c), { recursive: true, force: true });
  const edit = HMR[tool.framework];
  const file = path.join(root, edit.file);
  const original = readFileSync(file, 'utf8');
  if (!original.includes(edit.find)) throw new Error(`"${edit.find}" not found in ${file}`);
  const t0 = performance.now();
  const proc = Bun.spawn([...tool.dev.cmd(PORT)], {
    cwd: root,
    env: toolEnv(),
    stdout: 'ignore',
    stderr: 'ignore',
    detached: true,
  });
  try {
    const url = tool.dev.storyUrl(PORT);
    await untilHttp(proc, url);
    await page.goto(url);
    const first = (await seen(page, '.app-root .btn', 180_000)) - t0;
    const hmr: number[] = [];
    for (let k = 0; k < 3; k += 1) {
      await sleep(1000);
      const tag = `t${String(k)}${String(Date.now())}`;
      const t1 = performance.now();
      writeFileSync(file, original.replace(edit.find, edit.insert(tag)));
      hmr.push((await seen(page, `[data-hmr="${tag}"]`, 30_000)) - t1);
    }
    return { first, hmr };
  } finally {
    writeFileSync(file, original);
    stop(proc);
    await sleep(500);
  }
}

const browser = await launch();
const result: Record<string, unknown> = {};
try {
  for (const tool of tools) {
    const firsts: number[] = [];
    const hmrs: number[] = [];
    for (let i = 0; i < runs; i += 1) {
      const context = await browser.newContext();
      const page = await context.newPage();
      try {
        const r = await once(tool, page);
        firsts.push(r.first);
        hmrs.push(...r.hmr);
        console.log(
          `  dev ${tool.name} run ${String(i + 1)}: first story ${(r.first / 1000).toFixed(2)} s, HMR ${r.hmr.map((x) => x.toFixed(0)).join(' / ')} ms`,
        );
      } finally {
        await context.close();
      }
    }
    result[tool.name] = {
      first_story_ms: Math.round(median(firsts)),
      hmr_ms: Math.round(median(hmrs)),
      first_story_samples_ms: firsts.map(Math.round),
      hmr_samples_ms: hmrs.map(Math.round),
    };
  }
} finally {
  await browser.close();
}
writeFileSync(outFile, `${JSON.stringify(result, null, 2)}\n`);

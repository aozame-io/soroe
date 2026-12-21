/**
 * End-to-end: `soroe build` and dev start of examples/react + N generated MDX pages
 * (docs/gen/*.mdx, attached to Button.stories), with each compiler swapped in for '@mdx-js/mdx'.
 * A copy of WC_DIR gets one patch in src/mdx.ts: import(process.env.WC_MDX_ENGINE ?? '@mdx-js/mdx').
 * Runs are interleaved (js, mdxjs-rs, satteri, js, ...) so drift hits every engine alike.
 *   bun build.ts → JSON on stdout
 */
import { cp, mkdir, readdir, rm, symlink } from 'node:fs/promises';
import { join } from 'node:path';

import { ENGINES, type EngineName } from './engines.ts';
import { project } from './gen.ts';

const WC_DIR = process.env.WC_DIR ?? '';
const WORK = process.env.WORK ?? '/tmp/wc-bench-mdx';
const RUNS = Number(process.env.BUILD_RUNS ?? process.env.RUNS ?? 7);
const PAGES = (process.env.PAGES ?? '0 200').split(/\s+/u).map(Number);
const DEV_RUNS = Number(process.env.DEV_RUNS ?? 5);
const PORT = 6390;

const WC = join(WORK, 'wc-patched');
await rm(WC, { recursive: true, force: true });
await mkdir(WC);
for (const entry of await readdir(WC_DIR)) {
  if (['node_modules', '.git', 'catalog-static'].includes(entry)) continue;
  await cp(join(WC_DIR, entry), join(WC, entry), { recursive: true });
}
await symlink(join(WC_DIR, 'node_modules'), join(WC, 'node_modules'));
const mdxTs = join(WC, 'src', 'mdx.ts');
const src = await Bun.file(mdxTs).text();
const patched = src.replace(
  "import('@mdx-js/mdx')",
  "import(process.env['WC_MDX_ENGINE'] ?? '@mdx-js/mdx')",
);
if (patched === src)
  throw new Error("src/mdx.ts no longer has import('@mdx-js/mdx'): update the patch in build.ts");
await Bun.write(mdxTs, patched);

async function makeProject(n: number): Promise<string> {
  // Inside the copy, so 'soroe', 'react', ... resolve exactly as for examples/react.
  const dir = join(WC, 'examples', `react-mdx${n}`);
  await rm(dir, { recursive: true, force: true });
  await cp(join(WC, 'examples', 'react'), dir, { recursive: true });
  await rm(join(dir, 'catalog-static'), { recursive: true, force: true });
  for (const p of project(n)) await Bun.write(join(dir, 'docs', 'gen', p.name), p.code);
  return dir;
}

const engineEnv = (e: EngineName): Record<string, string> =>
  e === 'js' ? {} : { WC_MDX_ENGINE: join(import.meta.dir, ENGINES[e]) };
const median = (xs: number[]) =>
  [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? Number.NaN;

async function build(dir: string, e: EngineName): Promise<number> {
  const out = join(dir, `out-${e}`);
  await rm(out, { recursive: true, force: true });
  const t = performance.now();
  const p = Bun.spawn(['bun', join(WC, 'src', 'cli.ts'), 'build', '--cwd', dir, '-o', out], {
    env: { ...process.env, ...engineEnv(e) },
    stdout: 'pipe',
    stderr: 'pipe',
  });
  const code = await p.exited;
  const ms = performance.now() - t;
  if (code !== 0) throw new Error(`build ${e} failed: ${await new Response(p.stderr).text()}`);
  return ms;
}

/** Process start → "ready" line (index built, every MDX page compiled, server listening). */
async function devStart(dir: string, e: EngineName): Promise<number> {
  const t = performance.now();
  const p = Bun.spawn(['bun', join(WC, 'src', 'cli.ts'), 'dev', '--cwd', dir, '-p', String(PORT)], {
    env: { ...process.env, ...engineEnv(e), NO_COLOR: '1' },
    stdout: 'pipe',
    stderr: 'pipe',
  });
  const reader = p.stdout.getReader();
  let text = '';
  try {
    while (!/localhost:\d+/u.test(text)) {
      const { value, done } = await reader.read();
      if (done) throw new Error(`dev ${e} exited: ${text}${await new Response(p.stderr).text()}`);
      text += new TextDecoder().decode(value);
    }
    return performance.now() - t;
  } finally {
    p.kill();
    await p.exited;
  }
}

const engines = Object.keys(ENGINES) as EngineName[];
const result: Record<string, unknown> = { runs: RUNS, dev_runs: DEV_RUNS };
for (const n of PAGES) {
  const dir = await makeProject(n);
  const builds = Object.fromEntries(engines.map((e) => [e, [] as number[]]));
  const devs = Object.fromEntries(engines.map((e) => [e, [] as number[]]));
  for (const e of engines) await build(dir, e); // warm the OS file cache and Bun's transpiler cache
  for (let i = 0; i < RUNS; i++) for (const e of engines) builds[e]?.push(await build(dir, e));
  for (let i = 0; i < DEV_RUNS; i++) for (const e of engines) devs[e]?.push(await devStart(dir, e));
  result[`pages_${n}`] = Object.fromEntries(
    engines.map((e) => [
      e,
      {
        build_ms: median(builds[e] ?? []),
        dev_ready_ms: median(devs[e] ?? []),
        build_all: builds[e],
      },
    ]),
  );
  console.error(`pages=${n}`, JSON.stringify(result[`pages_${n}`]));
}
console.log(JSON.stringify(result, null, 2));

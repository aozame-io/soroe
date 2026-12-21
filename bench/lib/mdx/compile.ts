/**
 * In-process compile timings, one engine per process (so JIT state of one doesn't help another).
 *   bun compile.ts <engine>          → JSON on stdout
 * cold_*: fresh process, time to import the compiler and the first compile of `small`
 * warm_*: median of RUNS compiles after WARMUP compiles (small, huge), and of RUNS passes over
 *         the 200-page project (all pages compiled one after another, as `build` and dev start do)
 * Engine "rspress-mdx-rs" is reference only (see engines.ts).
 */
import { pathToFileURL } from 'node:url';

import { DEPS, requireDep } from './deps.ts';
import { type Compile, type EngineName, load } from './engines.ts';
import { huge, project, small } from './gen.ts';

const name = process.argv[2] ?? 'js';
const RUNS = Number(process.env.RUNS ?? 15);
const WARMUP = Number(process.env.WARMUP ?? 10);
const opts = {
  jsxImportSource: '/wc/jsx',
  baseUrl: pathToFileURL('/project/docs/x/page.mdx').href,
};

const t0 = performance.now();
let compile: Compile;
if (name === 'rspress-mdx-rs') {
  const rs = requireDep(`${DEPS}/node_modules/@rspress/mdx-rs`) as {
    compileSync: (o: object) => { code: string };
  };
  compile = async (value) =>
    rs.compileSync({
      value,
      filepath: '/project/docs/x/page.mdx',
      development: false,
      root: '/project',
    }).code;
} else {
  compile = await load(name as EngineName);
}
const t1 = performance.now();
await compile(small(), opts);
const t2 = performance.now();

const median = (xs: number[]) =>
  [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? Number.NaN;
async function time(fn: () => Promise<unknown>, runs = RUNS, warmup = WARMUP): Promise<number> {
  for (let i = 0; i < warmup; i++) await fn();
  const out: number[] = [];
  for (let i = 0; i < runs; i++) {
    const s = performance.now();
    await fn();
    out.push(performance.now() - s);
  }
  return median(out);
}

const S = small();
const H = huge();
const P = project();
// First full pass over the project in a fresh-ish process = what one `build` pays.
const p0 = performance.now();
for (const p of P) await compile(p.code, opts);
const firstPass = performance.now() - p0;

const result = {
  engine: name,
  bytes: { small: S.length, huge: H.length, project: P.reduce((n, p) => n + p.code.length, 0) },
  cold_import_ms: t1 - t0,
  cold_first_small_ms: t2 - t1,
  project_first_pass_ms: firstPass,
  warm_small_ms: await time(() => compile(S, opts), RUNS * 4),
  warm_huge_ms: await time(() => compile(H, opts), RUNS, 3),
  warm_project_ms: await time(
    async () => {
      for (const p of P) await compile(p.code, opts);
    },
    Math.max(5, Math.floor(RUNS / 3)),
    2,
  ),
};
console.log(JSON.stringify(result));

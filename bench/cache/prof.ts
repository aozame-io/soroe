// What would a build cache save? Runs one `soroe build` in-process and times the Bun.build calls.
// With PCACHE=<folder>, every bundler plugin's onLoad result is cached on disk by plugin name +
// path + file contents (a stand-in for a real build cache): run once to fill it, again to hit it.
// usage: cd <project> && [PCACHE=<dir>] NODE_ENV=production bun prof.ts <soroe checkout> build -o <out>
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const t0 = performance.now();
const [, , wc, ...args] = process.argv;
const stats: Record<string, { ms: number; n: number }> = {};
const add = (k: string, ms: number) => {
  const s = (stats[k] ??= { ms: 0, n: 0 });
  s.ms += ms;
  s.n++;
};
const CACHE = process.env.PCACHE;
if (CACHE) mkdirSync(CACHE, { recursive: true });

type Load = (args: { path: string; namespace: string }) => unknown;
async function cachedLoad(name: string, cb: Load, a: { path: string; namespace: string }) {
  let src: Uint8Array | undefined;
  try {
    src = readFileSync(a.path);
  } catch {
    add('miss (unreadable)', 0);
    return cb(a);
  }
  const h = new Bun.CryptoHasher('sha256');
  h.update(`${name}\0${a.path}\0${a.namespace}\0`);
  h.update(src);
  const f = `${CACHE}/${h.digest('hex')}.json`;
  if (existsSync(f)) {
    add('hit', 0);
    const j: unknown = JSON.parse(readFileSync(f, 'utf8'));
    return j ?? undefined;
  }
  const r = (await cb(a)) as Record<string, unknown> | undefined;
  if (r === undefined) {
    writeFileSync(f, 'null');
    add('miss', 0);
  } else if (
    typeof r.contents === 'string' &&
    Object.keys(r).every((k) => k === 'contents' || k === 'loader')
  ) {
    writeFileSync(f, JSON.stringify(r));
    add('miss', 0);
  } else add(`uncacheable ${Object.keys(r).join(',')}`, 0);
  return r;
}

type Plugin = { name?: string; setup: (b: Record<string, unknown>) => unknown };
const wrapPlugin = (p: Plugin): Plugin => ({
  ...p,
  setup(b) {
    const orig = (b.onLoad as (o: unknown, cb: Load) => unknown).bind(b);
    b.onLoad = (opts: unknown, cb: Load) =>
      orig(opts, async (a) => (CACHE ? cachedLoad(p.name ?? '?', cb, a) : cb(a)));
    return p.setup(b);
  },
});
const realBuild = Bun.build.bind(Bun);
// oxlint-disable-next-line typescript/no-explicit-any -- swapping a Bun API for timing only
(Bun as any).build = async (o: Bun.BuildConfig) => {
  const s = performance.now();
  try {
    return await realBuild({
      ...o,
      plugins: (o.plugins ?? []).map((p) => wrapPlugin(p as Plugin)),
    } as Bun.BuildConfig);
  } finally {
    add(
      `Bun.build ${String(o.entrypoints[0]).split('/').slice(-2).join('/')}`,
      performance.now() - s,
    );
  }
};
process.on('exit', () => {
  console.error(`PROF total ${(performance.now() - t0).toFixed(0)} ms`);
  for (const [k, v] of Object.entries(stats).toSorted((a, b) => b[1].ms - a[1].ms))
    console.error(`PROF ${v.ms.toFixed(0).padStart(7)} ms  x${v.n}  ${k}`);
});
const { cli } = (await import(`${wc}/src/cli.ts`)) as { cli: (a: string[]) => Promise<void> };
await cli(args);

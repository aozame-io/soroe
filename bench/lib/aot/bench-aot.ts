// Runs each AOT form of the CLI (lib/aot/variants.ts) on one fixture.
// usage: bun bench-aot.ts <fixture-dir> <variants-dir> <runs> <out.json>
import { existsSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [fx, vd, runsArg, outFile] = process.argv.slice(2);
if (!fx || !vd || !outFile)
  throw new Error('usage: bench-aot.ts <fixture-dir> <variants-dir> <runs> <out.json>');
const runs = Number(runsArg ?? 5);
const exe = (v: string) => join(vd, v, 'soroe');
const forms: Record<string, string[]> = {
  src: ['bun', 'node_modules/soroe/src/cli.ts'], // what bunx / bun run does today
  'npm-shim': ['node', 'node_modules/soroe/bin/cli.js'], // npm / pnpm / yarn users (Node finds bun, re-execs)
  bundle: ['bun', join(vd, 'bundle/cli.js')],
  'bundle-minify': ['bun', join(vd, 'bundle-minify/cli.js')],
  compile: [exe('compile')],
  'compile-bytecode': [exe('compile-bytecode')],
  aot: [exe('aot')],
  'aot-trim': [exe('aot-trim')],
};
const env = { ...process.env, SOROE_DEV_CHILD: undefined };
function time(cmd: string[], prep?: () => void) {
  const ms: number[] = [];
  let rss = 0;
  let stdout = '';
  for (let i = 0; i < runs; i++) {
    prep?.();
    const t = performance.now();
    const p = Bun.spawnSync(cmd, { cwd: fx, env, stdout: 'pipe', stderr: 'pipe' });
    ms.push(performance.now() - t);
    if (p.exitCode !== 0)
      return {
        error: (p.stderr.toString() + p.stdout.toString()).trim().split('\n').slice(-2).join(' '),
      };
    rss = Math.max(rss, Number(p.resourceUsage?.maxRSS ?? 0) / 1024 / 1024);
    stdout = p.stdout.toString();
  }
  ms.sort((a, b) => a - b);
  return {
    median_ms: Math.round(ms[Math.floor(runs / 2)] * 10) / 10,
    min_ms: Math.round(ms[0] * 10) / 10,
    peak_rss_mb: Math.round(rss),
    stdout,
  };
}
const out: Record<string, unknown> = {};
let reference: string | undefined;
for (const [name, cmd] of Object.entries(forms)) {
  if (cmd[0].startsWith('/') && !existsSync(cmd[0])) {
    out[name] = { error: 'not built' };
    continue;
  }
  const help = time([...cmd, '--help']);
  const index = time([...cmd, 'index']);
  const build = time([...cmd, 'build'], () =>
    rmSync(join(fx, 'catalog-static'), { recursive: true, force: true }),
  );
  // same output as the plain CLI? (index.json of the build)
  const idx = existsSync(join(fx, 'catalog-static/index.json'))
    ? await Bun.file(join(fx, 'catalog-static/index.json')).text()
    : '';
  reference ??= idx;
  const size = cmd[0].startsWith('/') ? Math.round(statSync(cmd[0]).size / 1_048_576) : undefined;
  const strip = (r: ReturnType<typeof time>) => {
    const { stdout: _s, ...rest } = r as { stdout?: string };
    return rest;
  };
  out[name] = {
    help: strip(help),
    index: strip(index),
    build: strip(build),
    same_output: idx !== '' && idx === reference,
    exe_mb: size,
  };
  console.log(
    `  ${name.padEnd(16)} help ${'median_ms' in help ? help.median_ms : 'ERR'} | index ${'median_ms' in index ? index.median_ms : 'ERR'} | build ${'median_ms' in build ? build.median_ms : `ERR ${(build as { error: string }).error}`}`,
  );
}
writeFileSync(outFile, `${JSON.stringify(out, null, 2)}\n`);

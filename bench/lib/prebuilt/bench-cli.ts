// --help / index / build with one form of the CLI, alternating nothing else.
// usage: bun bench-cli.ts <fixture-dir> <cli-entry> <runs> <out.json>
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [fx, entry, runsArg, outFile] = process.argv.slice(2);
if (!fx || !entry || !outFile)
  throw new Error('usage: bench-cli.ts <fixture-dir> <cli-entry> <runs> <out.json>');
const runs = Number(runsArg ?? 15);
const env = { ...process.env, SOROE_DEV_CHILD: undefined };
function time(args: string[], prep?: () => void) {
  const ms: number[] = [];
  for (let i = 0; i < runs; i++) {
    prep?.();
    const t = performance.now();
    const p = Bun.spawnSync(['bun', entry, ...args], {
      cwd: fx,
      env,
      stdout: 'pipe',
      stderr: 'pipe',
    });
    ms.push(performance.now() - t);
    if (p.exitCode !== 0) throw new Error(`${args.join(' ')} failed: ${p.stderr}`);
  }
  ms.sort((a, b) => a - b);
  return {
    median_ms: Math.round(ms[Math.floor(runs / 2)] * 10) / 10,
    min_ms: Math.round(ms[0] * 10) / 10,
  };
}
const out = {
  help: time(['--help']),
  index: time(['index']),
  build: time(['build'], () =>
    rmSync(join(fx, 'catalog-static'), { recursive: true, force: true }),
  ),
};
// same catalog from both forms? (the report compares this hash)
const index = readFileSync(join(fx, 'catalog-static/index.json'), 'utf8');
const entries = Object.keys(JSON.parse(index).entries).length;
Object.assign(out, { entries, index_hash: Bun.hash(index).toString(16) });
console.log(
  `  ${entries} entries | help ${out.help.median_ms} ms | index ${out.index.median_ms} ms | build ${out.build.median_ms} ms`,
);
writeFileSync(outFile, `${JSON.stringify(out, null, 2)}\n`);

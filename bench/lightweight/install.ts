/**
 * What adding each tool to a project costs at install time, the step CI repeats on every run:
 * cold install (empty package cache, no lockfile) with npm and with bun, then the packages and
 * size of node_modules. Two baselines hold only the framework and msw, which every project here
 * has anyway; subtract them to get the tool's own share.
 * npm runs with --ignore-scripts and bun blocks untrusted scripts by default, so postinstall
 * downloads do not count (none of the tools needs one).
 *
 * usage: bun install.ts <work-dir> <out.json> [tool...]
 */
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { du, pickTools, readJson, run } from './common';

const [workArg, outFile, ...names] = process.argv.slice(2);
if (workArg === undefined || outFile === undefined)
  throw new Error('usage: bun install.ts <work-dir> <out.json> [tool...]');
const work = path.resolve(workArg);
const base = path.join(work, 'install');

function countPackages(nm: string): number {
  let n = 0;
  const walk = (d: string): void => {
    let entries;
    try {
      entries = readdirSync(d, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      if (!e.isDirectory() || e.name.startsWith('.')) continue;
      if (e.name.startsWith('@')) {
        walk(path.join(d, e.name));
        continue;
      }
      n += 1;
      walk(path.join(d, e.name, 'node_modules'));
    }
  };
  walk(nm);
  return n;
}

/** The devDependencies of a generated project, with file: paths made absolute. */
function depsOf(tool: string): Record<string, string> {
  const pkg = readJson<{ devDependencies: Record<string, string> }>(
    path.join(work, tool, 'package.json'),
  );
  return Object.fromEntries(
    Object.entries(pkg.devDependencies).map(([n, v]) => [
      n,
      v.startsWith('file:../') ? `file:${path.join(work, v.slice(8))}` : v,
    ]),
  );
}

const variants: Record<string, Record<string, string>> = {
  'baseline-react': { react: '19.3.1', 'react-dom': '19.3.1', msw: '2.15.0' },
  'baseline-vue': { vue: '3.5.48', msw: '2.15.0' },
};
for (const t of pickTools(names)) variants[t.name] = depsOf(t.name);

const result: Record<string, Record<string, number>> = {};
for (const [name, deps] of Object.entries(variants)) {
  const res: Record<string, number> = {};
  for (const pm of ['npm', 'bun'] as const) {
    const dir = path.join(base, `${name}-${pm}`);
    const cache = path.join(base, `cache-${name}-${pm}`);
    rmSync(dir, { recursive: true, force: true });
    rmSync(cache, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    writeFileSync(
      path.join(dir, 'package.json'),
      JSON.stringify({ name: 'x', private: true, type: 'module', devDependencies: deps }, null, 2),
    );
    const ms =
      pm === 'npm'
        ? run(
            ['npm', 'install', '--no-audit', '--no-fund', '--ignore-scripts', '--cache', cache],
            dir,
          )
        : run(['bun', 'install'], dir, { ...process.env, BUN_INSTALL_CACHE_DIR: cache });
    res[`${pm}_cold_ms`] = Math.round(ms);
    if (pm === 'npm') {
      res['packages'] = countPackages(path.join(dir, 'node_modules'));
      res['node_modules_bytes'] = du(path.join(dir, 'node_modules'));
    }
    rmSync(cache, { recursive: true, force: true });
    rmSync(dir, { recursive: true, force: true });
  }
  result[name] = res;
  console.log(
    `  install ${name}: npm ${String(res['npm_cold_ms'])} ms, bun ${String(res['bun_cold_ms'])} ms, ${String(res['packages'])} packages, ${String(Math.round((res['node_modules_bytes'] ?? 0) / 1e6))} MB`,
  );
}
writeFileSync(outFile, `${JSON.stringify(result, null, 2)}\n`);

// What installing each tool costs a project of this framework: an empty project with the
// framework + only soroe, and the same with only Storybook (+ its Vite builder, plugins). Both
// sides get msw when the fixture has it, and Storybook msw-storybook-addon (soroe bundles its own).
// Cold install (empty package cache, no lockfile) with bun and npm, packages and node_modules size.
// usage: bun bench-install.ts <fixture-dir> <soroe.tgz> <out.json>
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [fx, tarball, outFile] = process.argv.slice(2);
if (!fx || !tarball || !outFile)
  throw new Error('usage: bench-install.ts <fixture-dir> <soroe.tgz> <out.json>');
const pkg = JSON.parse(readFileSync(join(fx, 'package.json'), 'utf8'));
const dev: Record<string, string> = pkg.devDependencies ?? {};
const isSb = (n: string) =>
  /storybook|^vite$|^@vitejs\/|^@sveltejs\/vite|^@preact\/preset-vite|^msw/.test(n);
const pick = (f: (n: string) => boolean) =>
  Object.fromEntries(Object.entries(dev).filter(([n]) => f(n)));
const variants = {
  wc: {
    ...pick((n) => n === '@vue/compiler-sfc' || n === 'msw'),
    '@soroe/soroe': `file:${tarball}`,
  },
  sb: pick(isSb),
};
const withSb = (process.env.TOOLS ?? 'wc sb').split(/\s+/).includes('sb');
const work = join(process.env.WORK ?? '/tmp', 'install-bench');

function sh(cmd: string[], cwd: string, env: Record<string, string> = {}) {
  const t = performance.now();
  const r = Bun.spawnSync(cmd, {
    cwd,
    env: { ...process.env, ...env },
    stdout: 'pipe',
    stderr: 'pipe',
  });
  if (r.exitCode !== 0)
    throw new Error(`${cmd.join(' ')} failed in ${cwd}:\n${r.stderr.toString().slice(-2000)}`);
  return performance.now() - t;
}
const du = (p: string) => Number(Bun.spawnSync(['du', '-sb', p]).stdout.toString().split('\t')[0]);
function countPackages(nm: string): number {
  let n = 0;
  const walk = (d: string) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      if (!e.isDirectory() || e.name.startsWith('.')) continue;
      if (e.name.startsWith('@')) {
        walk(join(d, e.name));
        continue;
      }
      n++;
      try {
        walk(join(d, e.name, 'node_modules'));
      } catch {}
    }
  };
  walk(nm);
  return n;
}

const out: Record<string, unknown> = {};
for (const [tool, devDependencies] of Object.entries(variants)) {
  if (tool === 'sb' && !withSb) continue;
  const res: Record<string, number> = {};
  for (const pm of ['bun', 'npm'] as const) {
    const dir = join(work, `${tool}-${pm}`);
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    writeFileSync(
      join(dir, 'package.json'),
      JSON.stringify(
        {
          name: 'x',
          private: true,
          type: 'module',
          dependencies: pkg.dependencies ?? {},
          devDependencies,
        },
        null,
        2,
      ),
    );
    const cache = join(work, `cache-${tool}-${pm}`);
    rmSync(cache, { recursive: true, force: true });
    const ms =
      pm === 'bun'
        ? sh(['bun', 'install', '--no-save'], dir, { BUN_INSTALL_CACHE_DIR: cache })
        : sh(
            ['npm', 'install', '--no-audit', '--no-fund', '--ignore-scripts', '--cache', cache],
            dir,
          );
    res[`${pm}_cold_ms`] = Math.round(ms);
    if (pm === 'npm') {
      res.packages = countPackages(join(dir, 'node_modules'));
      res.node_modules_mb = Math.round(du(join(dir, 'node_modules')) / 1024 / 1024);
    }
    rmSync(cache, { recursive: true, force: true });
  }
  out[tool] = res;
}
// the framework alone, for reference (what the project has anyway)
writeFileSync(outFile, `${JSON.stringify(out, null, 2)}\n`);
console.log(
  `  install ${Object.entries(out)
    .map(
      ([t, r]) =>
        `${t}: ${(r as Record<string, number>).packages} pkgs ${(r as Record<string, number>).node_modules_mb} MB, npm ${(r as Record<string, number>).npm_cold_ms} ms`,
    )
    .join(' | ')}`,
);

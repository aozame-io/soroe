// Measures a user's CI run with soroe: install (cold / warm cache) + --version + build + test.
// Driven by ../ci.ts (env: WORK, RUNS, PMS, TARBALL, WC_DIR, LABEL, RESULTS).
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';

const env = process.env as Record<string, string>;
const { WORK, TARBALL, WC_DIR, LABEL, RESULTS } = env;
// addon packages split out of the core (@soroe/addon-a11y, @soroe/addon-mdx), name → tarball
const ADDONS = JSON.parse(env.ADDON_TARBALLS ?? '{}') as Record<string, string>;
const RUNS = Number(env.RUNS ?? 3);
const PMS = (env.PMS ?? 'npm pnpm bun').split(/\s+/).filter(Boolean);
const PNPM = env.PNPM_VERSION ?? '12.30.1';

const sh = (
  cmd: string[],
  opts: { cwd?: string; env?: Record<string, string | undefined>; quiet?: boolean } = {},
) => {
  const t = performance.now();
  const r = Bun.spawnSync(cmd, {
    cwd: opts.cwd,
    env: { ...process.env, ...opts.env },
    stdout: 'pipe',
    stderr: 'pipe',
  });
  const ms = performance.now() - t;
  if (r.exitCode !== 0) {
    console.error(
      `FAILED (${r.exitCode}): ${cmd.join(' ')}\n${r.stdout.toString()}\n${r.stderr.toString()}`,
    );
    process.exit(1);
  }
  return { ms, out: r.stdout.toString() };
};
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0;
const duBytes = (p: string) =>
  existsSync(p) ? Number(sh(['du', '-sb', p]).out.split('\t')[0]) : 0;

// --- PATH without bun (a Node-only CI) --------------------------------------
const tools = join(WORK, 'tools');
rmSync(tools, { recursive: true, force: true });
mkdirSync(tools, { recursive: true });
for (const c of ['node', 'npm', 'npx']) symlinkSync(Bun.which(c)!, join(tools, c));
const nodePath = [
  tools,
  ...process.env.PATH!.split(':').filter((d) => d && !existsSync(join(d, 'bun'))),
].join(':');
const bunPath = process.env.PATH!;

// pnpm, installed once outside the timings
const pnpmDir = join(WORK, `pnpm-${PNPM}`);
if (!existsSync(join(pnpmDir, 'node_modules/pnpm'))) {
  mkdirSync(pnpmDir, { recursive: true });
  sh(['npm', 'i', '--prefix', pnpmDir, '--no-audit', '--no-fund', `pnpm@${PNPM}`]);
}
const pnpmBin = join(pnpmDir, 'node_modules/pnpm/bin/pnpm.mjs');

// --- the user's project: soroe's React example -----------------------
const wcPkg = JSON.parse(readFileSync(join(WC_DIR, 'package.json'), 'utf8'));
const dev = wcPkg.devDependencies as Record<string, string>;
const template = join(WORK, 'project-template');
rmSync(template, { recursive: true, force: true });
mkdirSync(template, { recursive: true });
for (const f of ['src', 'docs', 'public', '.soroe', 'soroe.config.ts']) {
  if (existsSync(join(WC_DIR, 'examples/react', f)))
    cpSync(join(WC_DIR, 'examples/react', f), join(template, f), { recursive: true });
}
const tsconfig = join(WC_DIR, 'tsconfig.json');
if (existsSync(tsconfig)) cpSync(tsconfig, join(template, 'tsconfig.json'));
// the example imports from ../happydom etc. only in tests; the catalog itself needs these
writeFileSync(
  join(template, 'package.json'),
  JSON.stringify(
    {
      name: 'ci-project',
      private: true,
      type: 'module',
      devDependencies: {
        '@soroe/soroe': `file:${TARBALL}`,
        ...Object.fromEntries(Object.entries(ADDONS).map(([n, t]) => [n, `file:${t}`])),
        react: dev.react,
        'react-dom': dev['react-dom'],
        '@mdx-js/mdx': dev['@mdx-js/mdx'],
        // the example mocks its API with the real msw-storybook-addon
        ...(dev.msw ? { msw: dev.msw, 'msw-storybook-addon': dev['msw-storybook-addon'] } : {}),
      },
    },
    null,
    2,
  ),
);

type Pm = {
  install: (frozen: boolean) => string[];
  cacheEnv: (dir: string) => Record<string, string>;
  lock: string;
  path: string;
  exec: string[];
};
const pms: Record<string, Pm> = {
  npm: {
    install: (frozen) =>
      frozen
        ? ['npm', 'ci', '--no-audit', '--no-fund']
        : ['npm', 'install', '--no-audit', '--no-fund'],
    cacheEnv: (d) => ({ npm_config_cache: d }),
    lock: 'package-lock.json',
    path: nodePath,
    exec: ['node_modules/.bin/soroe'],
  },
  pnpm: {
    install: (frozen) => [
      'node',
      pnpmBin,
      'install',
      ...(frozen ? ['--frozen-lockfile'] : []),
      '--config.confirmModulesPurge=false',
      // msw/esbuild have install scripts; the project needs neither (public/ has the worker), so
      // leave them unrun like npm --ignore-scripts would, instead of failing on ERR_PNPM_IGNORED_BUILDS
      '--config.strictDepBuilds=false',
    ],
    cacheEnv: (d) => ({
      npm_config_store_dir: join(d, 'store'),
      npm_config_cache_dir: join(d, 'meta'),
      XDG_DATA_HOME: d,
      XDG_CACHE_HOME: d,
    }),
    lock: 'pnpm-lock.yaml',
    path: nodePath,
    exec: ['node_modules/.bin/soroe'],
  },
  bun: {
    install: (frozen) => ['bun', 'install', ...(frozen ? ['--frozen-lockfile'] : [])],
    cacheEnv: (d) => ({ BUN_INSTALL_CACHE_DIR: d }),
    lock: 'bun.lock',
    path: bunPath,
    exec: ['bun', 'node_modules/.bin/soroe'],
  },
};

const topPackages = (nm: string) => {
  const rows: { name: string; bytes: number }[] = [];
  for (const e of readdirSync(nm)) {
    if (e.startsWith('.')) continue;
    if (e.startsWith('@'))
      for (const s of readdirSync(join(nm, e)))
        rows.push({ name: `${e}/${s}`, bytes: duBytes(join(nm, e, s)) });
    else rows.push({ name: e, bytes: duBytes(join(nm, e)) });
  }
  return rows.sort((a, b) => b.bytes - a.bytes);
};

const results: Record<string, unknown> = {};
for (const name of PMS) {
  const pm = pms[name];
  console.log(`▶ ${name}`);
  const proj = join(WORK, `project-${name}`);
  const cache = join(WORK, `cache-${name}`);
  // where soroe keeps a bun it fetched (only used when no bun is found; older versions ignore it)
  const bunCache = join(WORK, `bun-cache-${name}`);
  const run = (cmd: string[], extra: Record<string, string> = {}) =>
    sh(cmd, {
      cwd: proj,
      env: { PATH: pm.path, ...pm.cacheEnv(cache), SOROE_CACHE_DIR: bunCache, ...extra },
    });
  const fresh = () => {
    rmSync(proj, { recursive: true, force: true });
    cpSync(template, proj, { recursive: true });
  };
  // cold: no cache, no lockfile
  const cold: number[] = [];
  let downloadBytes = 0;
  for (let i = 0; i < RUNS; i += 1) {
    fresh();
    rmSync(cache, { recursive: true, force: true });
    cold.push(run(pm.install(false)).ms);
    downloadBytes = duBytes(cache);
  }
  const lock = readFileSync(join(proj, pm.lock));
  // warm: restored cache + lockfile, no node_modules (CI with a dependency cache)
  const warm: number[] = [];
  for (let i = 0; i < RUNS; i += 1) {
    fresh();
    writeFileSync(join(proj, pm.lock), lock);
    warm.push(run(pm.install(true)).ms);
  }
  const nm = join(proj, 'node_modules');
  const top = topPackages(nm);
  // first command on a machine without bun and without a restored bun cache
  const firstRun: number[] = [];
  for (let i = 0; i < RUNS; i += 1) {
    rmSync(bunCache, { recursive: true, force: true });
    firstRun.push(run([...pm.exec, '--version']).ms);
  }
  const bunCacheBytes = duBytes(bunCache);
  const version: number[] = [];
  const build: number[] = [];
  for (let i = 0; i < RUNS; i += 1) {
    version.push(run([...pm.exec, '--version']).ms);
    rmSync(join(proj, 'catalog-static'), { recursive: true, force: true });
    build.push(run([...pm.exec, 'build']).ms);
  }
  const which = run([...pm.exec, '--version'], { SOROE_DEBUG: '1' });
  results[name] = {
    coldInstallMs: median(cold),
    warmInstallMs: median(warm),
    cacheBytes: downloadBytes,
    nodeModulesBytes: duBytes(nm),
    packages: top.length,
    top: top.slice(0, 8),
    firstRunMs: median(firstRun),
    bunCacheBytes,
    versionMs: median(version),
    buildMs: median(build),
    raw: { cold, warm, firstRun, version, build },
    bunUsed:
      sh([
        'bash',
        '-c',
        `cd ${proj} && PATH=${pm.path} SOROE_DEBUG=1 ${pm.exec.join(' ')} --version 2>&1 >/dev/null`,
      ]).out.trim() || which.out.trim(),
  };
}

// test step (same for every package manager): bun on PATH, Chrome auto-detected or BUN_CHROME_PATH
const testProj = join(WORK, `project-${PMS.at(-1)}`);
const test: number[] = [];
for (let i = 0; i < RUNS; i += 1)
  test.push(sh(['bun', 'node_modules/.bin/soroe', 'test'], { cwd: testProj }).ms);
results.test = { ms: median(test), raw: test };

const tgz = statSync(TARBALL).size;
const out = {
  label: LABEL,
  date: new Date().toISOString(),
  runs: RUNS,
  bun: Bun.version,
  node: sh(['node', '--version']).out.trim(),
  cores: navigator.hardwareConcurrency,
  tarballBytes: tgz,
  results,
};
writeFileSync(join(RESULTS, 'ci.json'), JSON.stringify(out, null, 2));

const mb = (b: number) => `${(b / 1e6).toFixed(1)} MB`;
const s = (ms: number) => `${(ms / 1000).toFixed(2)} s`;
let md = `# CI cost of soroe (${LABEL})\n\n${out.date}, ${RUNS} runs (median), ${out.cores} cores, bun ${out.bun}, node ${out.node}. soroe tarball ${mb(tgz)}.\n`;
md += `Project = soroe's React example + its addon packages, react, react-dom, @mdx-js/mdx, msw. npm/pnpm run on a PATH without bun (Node-only CI); bun runs with bun on PATH.\n\n`;
md += `| | cold install | warm install (cache + lockfile) | PM cache | node_modules | packages | first run, empty bun cache | fetched bun | \`--version\` | build |\n|---|---|---|---|---|---|---|---|---|---|\n`;
for (const name of PMS) {
  const r = results[name] as Record<string, number>;
  md += `| ${name} | ${s(r.coldInstallMs)} | ${s(r.warmInstallMs)} | ${mb(r.cacheBytes)} | ${mb(r.nodeModulesBytes)} | ${r.packages} | ${s(r.firstRunMs)} | ${mb(r.bunCacheBytes)} | ${s(r.versionMs)} | ${s(r.buildMs)} |\n`;
}
md += `\n\`soroe test\` (all stories in Chrome): ${s((results.test as { ms: number }).ms)}\n\n`;
for (const name of PMS) {
  const r = results[name] as { top: { name: string; bytes: number }[]; bunUsed: string };
  md += `**${name}**: ${r.bunUsed}. Largest in node_modules: ${r.top.map((t) => `${t.name} ${mb(t.bytes)}`).join(', ')}\n\n`;
}
md += `Install times go through this machine's network; compare rows of one run, not across machines.\n`;
writeFileSync(join(RESULTS, 'CI.md'), md);
console.log(md);

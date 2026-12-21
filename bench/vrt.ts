import {
  appendFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Visual regression tests: soroe's `test --visual` against the Playwright-based ways of doing it
// with Storybook 11, on the same React "shop admin" catalog (fixtures/apps/react: 45 stories, plays, msw).
//
//   WC_DIRS="main=/tmp/wc-main new=$HOME/soroe" bun vrt.ts
//   RUNS=3 TOOLS="wc sb-test-runner playwright vitest lost-pixel" bun vrt.ts
//
// Per tool and run: `create` (no baselines → write all), `compare` (nothing changed → all must pass;
// any failure is a false positive) and `change` (one CSS rule changed → which shots fail).
// Storybook-based tools other than Vitest need a static build first: its time is measured once per
// run (`sb_build`) and reported next to them. soroe's numbers include its own build.
// Output: $RESULTS/vrt.jsonl + $RESULTS/VRT.md (default results/vrt-<date>/).
import { $, type Subprocess } from 'bun';

import {
  BENCH,
  env,
  machine,
  needEnv,
  pkgVersion,
  requireBun,
  sleep,
  words,
  writeJson,
} from './lib/common';

const WORK = (process.env['WORK'] = env('WORK', join(tmpdir(), 'wc-bench-work')));
const RUNS = Number(env('RUNS', '3'));
const TOOLS = words(env('TOOLS', 'wc sb-test-runner playwright vitest lost-pixel'));
const WC_DIRS = words(
  needEnv('WC_DIRS', 'set WC_DIRS="label=/path/to/soroe ..." (checkouts with mise install done)'),
).map((kv) => [kv.slice(0, kv.indexOf('=')), kv.slice(kv.indexOf('=') + 1)] as const);
const stamp = new Date().toISOString().replace(/^(\d+)-(\d+)-(\d+)T(\d+):(\d+).*$/u, '$1$2$3-$4$5');
const RESULTS = env('RESULTS', join(BENCH, 'results', `vrt-${stamp}`));
const PORT = env('PORT', '6411');
const browsers = (process.env['PLAYWRIGHT_BROWSERS_PATH'] = env(
  'PLAYWRIGHT_BROWSERS_PATH',
  '/opt/pw-browsers',
));
const chrome = (process.env['BUN_CHROME_PATH'] = env('BUN_CHROME_PATH', findChrome(browsers)));
process.env['LOST_PIXEL_DISABLE_TELEMETRY'] = '1';
process.env['STORYBOOK_DISABLE_TELEMETRY'] = '1';
delete process.env['CI'];
requireBun();
mkdirSync(RESULTS, { recursive: true });
mkdirSync(join(WORK, 'fixtures/apps'), { recursive: true });
const OUT = join(RESULTS, 'vrt.jsonl');
writeFileSync(OUT, '');

function findChrome(dir: string): string {
  if (!existsSync(dir)) return '';
  const found = readdirSync(dir)
    .filter((d) => d.startsWith('chromium-'))
    .map((d) => join(dir, d, 'chrome-linux64/chrome'))
    .filter((p) => existsSync(p))
    .toSorted();
  return found[0] ?? '';
}

function record(
  tool: string,
  phase: string,
  run: string,
  s: number,
  failed: number,
  shots: number,
): void {
  appendFileSync(OUT, `${JSON.stringify({ tool, phase, run, s, failed, shots })}\n`);
}
const plain = (file: string): string =>
  readFileSync(file, 'utf8').replaceAll(/\x1b\[[0-9;]*m/gu, '');
const secs = (t0: number): number => Math.round(performance.now() - t0) / 1000;
/** first number of the first match of `re` (a regex with one capture group), or `fallback` */
const num = (text: string, re: RegExp, fallback = 0): number => {
  const m = re.exec(text);
  return m?.[1] === undefined ? fallback : Number(m[1]);
};

// One app copy with Storybook, the Playwright-based tools and soroe installed (vrt/package.json + bun.lock).
const APP = join(WORK, 'fixtures/apps/vrt-react');
if (!existsSync(join(APP, 'node_modules/@storybook/test-runner'))) {
  rmSync(APP, { recursive: true, force: true });
  mkdirSync(APP, { recursive: true });
  cpSync(join(BENCH, 'fixtures/apps/react'), APP, { recursive: true, dereference: true });
  cpSync(join(BENCH, 'fixtures/apps/shared'), join(APP, 'shared'), {
    recursive: true,
    dereference: true,
  });
  for (const f of ['package.json', 'bun.lock']) cpSync(join(BENCH, 'vrt', f), join(APP, f));
  await $`bun install --frozen-lockfile`.cwd(APP).quiet();
  mkdirSync(join(APP, 'public'), { recursive: true });
  cpSync(
    join(APP, 'node_modules/msw/lib/mockServiceWorker.js'),
    join(APP, 'public/mockServiceWorker.js'),
  );
}
cpSync(join(BENCH, 'vrt/test-runner.ts'), join(APP, '.storybook/test-runner.ts'));
for (const f of [
  'playwright.config.ts',
  'pw-stories.spec.ts',
  'lostpixel.config.ts',
  'vitest.config.ts',
  'vitest.setup.ts',
])
  cpSync(join(BENCH, 'vrt', f), join(APP, f));
const theme = join(APP, 'shared/theme.css');
const original = readFileSync(theme, 'utf8');
const restore = (): void => writeFileSync(theme, original);
// The change: danger buttons lose their rounded corners (Button, Modal and LoginForm stories show them).
const change = (): void => appendFileSync(theme, '\n.btn--danger { border-radius: 0; }\n');

let server: Subprocess | undefined;
const stopServer = (): void => {
  server?.kill();
  server = undefined;
};
process.on('exit', () => {
  stopServer();
  restore();
});

function sbBuild(run: string): void {
  const t0 = performance.now();
  rmSync(join(APP, 'sb-static'), { recursive: true, force: true });
  Bun.spawnSync(
    [
      'node',
      'node_modules/storybook/dist/bin/dispatcher.js',
      'build',
      '-o',
      'sb-static',
      '--quiet',
    ],
    {
      cwd: APP,
      stdio: ['ignore', 'ignore', 'ignore'],
    },
  );
  record('sb-build', 'build', run, secs(t0), 0, 0);
}
async function sbServe(): Promise<void> {
  stopServer();
  server = Bun.spawn(['bun', join(BENCH, 'lib/serve.ts'), join(APP, 'sb-static'), PORT], {
    stdio: ['ignore', 'ignore', 'ignore'],
  });
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(`http://127.0.0.1:${PORT}/index.json`)).ok) return;
    } catch {
      // not up yet
    }
    await sleep(100);
  }
  console.error('static server did not start');
  process.exit(1);
}

/** Runs a tool with its output in <log>; never fails (a failing run is what is counted). */
function logged(log: string, cmd: string[], extra: Record<string, string> = {}): void {
  const p = Bun.spawnSync(cmd, {
    cwd: APP,
    env: { ...process.env, ...extra },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  writeFileSync(log, Buffer.concat([p.stdout, p.stderr]));
}

async function runTool(tool: string, phase: string, run: string): Promise<void> {
  const snap = join(WORK, 'vrt-snap', tool);
  const log = join(RESULTS, 'logs', `${tool}.${phase}.${run}.log`);
  mkdirSync(join(RESULTS, 'logs'), { recursive: true });
  if (phase === 'create') {
    rmSync(snap, { recursive: true, force: true });
    rmSync(`${snap}-report`, { recursive: true, force: true });
    // Vitest keeps its baselines next to the stories
    if (tool === 'vitest')
      for (const d of new Bun.Glob('src/*/__screenshots__').scanSync({
        cwd: APP,
        onlyFiles: false,
      }))
        rmSync(join(APP, d), { recursive: true, force: true });
  }
  mkdirSync(snap, { recursive: true });
  const create = phase === 'create';
  const t0 = performance.now();
  let t = 0;
  let failed = 0;
  let shots = 0;
  if (tool.startsWith('wc-')) {
    const name = tool.slice(3);
    const wcdir = WC_DIRS.findLast(([k]) => k === name)?.[1] ?? '';
    const extra = process.env['WC_WORKERS'] ? ['--max-workers', process.env['WC_WORKERS']] : [];
    // the app imports soroe from node_modules: point it at the checkout under test
    rmSync(join(APP, 'node_modules/soroe'), { recursive: true, force: true });
    symlinkSync(wcdir, join(APP, 'node_modules/soroe'));
    logged(log, [
      'bun',
      join(wcdir, 'src/cli.ts'),
      'test',
      create ? '--update' : '--visual',
      '--snapshots',
      snap,
      '--report',
      `${snap}-report`,
      ...extra,
    ]);
    t = secs(t0);
    const report = (await Bun.file(join(`${snap}-report`, 'report.json')).json()) as {
      results: { status: string }[];
    };
    shots = report.results.filter((x) => x.status !== 'obsolete').length;
    failed = report.results.filter((x) =>
      ['changed', 'missing', 'error'].includes(x.status),
    ).length;
  } else if (tool === 'sb-test-runner') {
    logged(
      log,
      [
        'node',
        'node_modules/.bin/test-storybook',
        '--url',
        `http://127.0.0.1:${PORT}`,
        '--index-json',
        create ? '-u' : '--ci',
      ],
      { SNAP_DIR: snap },
    );
    t = secs(t0);
    const line = /^Snapshots:.*$/mu.exec(plain(log))?.[0] ?? '';
    shots = num(line, /(\d+) total/u);
    failed = num(line, /(\d+) failed/u);
  } else if (tool === 'playwright') {
    logged(
      log,
      [
        'node',
        'node_modules/.bin/playwright',
        'test',
        '-c',
        'playwright.config.ts',
        create ? '--update-snapshots=all' : '--update-snapshots=none',
      ],
      {
        SNAP_DIR: snap,
        SB_DIR: join(APP, 'sb-static'),
        SB_URL: `http://127.0.0.1:${PORT}`,
      },
    );
    t = secs(t0);
    const text = plain(log);
    shots = [...text.matchAll(/^ +(\d+) (?:passed|failed|flaky)/gmu)].reduce(
      (s, m) => s + Number(m[1]),
      0,
    );
    failed = num(text, /^ +(\d+) failed/mu);
  } else if (tool === 'vitest') {
    logged(log, ['node', 'node_modules/.bin/vitest', 'run', ...(create ? ['-u'] : [])]);
    t = secs(t0);
    const line = /^ +Tests .*$/mu.exec(plain(log))?.[0] ?? '';
    shots = num(line, /\((\d+)\)/u);
    failed = num(line, /(\d+) failed/u);
  } else if (tool === 'lost-pixel') {
    logged(log, ['node', 'node_modules/.bin/lost-pixel', ...(create ? ['update'] : [])], {
      SNAP_DIR: snap,
      SB_DIR: join(APP, 'sb-static'),
    });
    t = secs(t0);
    shots = existsSync(join(snap, 'current'))
      ? [...new Bun.Glob('**/*.png').scanSync(join(snap, 'current'))].length
      : 0;
    failed = num(plain(log), /with (\d+) found differences/u);
  }
  record(tool, phase, run, t, failed, shots);
  console.log(
    `    ${tool} ${phase} #${run}: ${String(t)} s, ${String(failed)} of ${String(shots)} failed`,
  );
}

const tools = TOOLS.flatMap((t) => (t === 'wc' ? WC_DIRS.map(([k]) => `wc-${k}`) : [t]));
const needsSb = tools.some((t) => ['sb-test-runner', 'playwright', 'lost-pixel'].includes(t));

for (let r = 1; r <= RUNS; r++) {
  const run = String(r);
  console.log(`▶ run ${run}`);
  restore();
  if (needsSb) {
    sbBuild(run);
    await sbServe();
  }
  for (const tool of tools) {
    await runTool(tool, 'create', run);
    await runTool(tool, 'compare', run);
  }
  change();
  if (needsSb) {
    sbBuild(`${run}-change`);
    await sbServe();
  }
  for (const tool of tools) await runTool(tool, 'change', run);
  restore();
}
stopServer();
rmSync(join(APP, 'node_modules/soroe'), { recursive: true, force: true });
symlinkSync(join(WORK, 'soroe'), join(APP, 'node_modules/soroe'));
const { memGB: _mem, ...info } = await machine();
writeJson(join(RESULTS, 'env.json'), {
  ...info,
  chrome: (await $`${chrome} --version`.text()).trim(),
  wc: env('WC_DIRS', ''),
  storybook: await pkgVersion(APP, 'storybook'),
  testRunner: await pkgVersion(APP, '@storybook/test-runner'),
  jestImageSnapshot: await pkgVersion(APP, 'jest-image-snapshot'),
  playwright: await pkgVersion(APP, '@playwright/test'),
  vitest: await pkgVersion(APP, 'vitest'),
  lostPixel: await pkgVersion(APP, 'lost-pixel'),
  runs: RUNS,
  wcWorkers: env('WC_WORKERS', 'default'),
});
await $`bun ${join(BENCH, 'lib/vrt-report.ts')} ${RESULTS}`;

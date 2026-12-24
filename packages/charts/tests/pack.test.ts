/** The charts as the package that npm gets: the same HTML from all three frameworks, with its CSS and types. */
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { installUi, PACK_TIME } from '../../../tests/packedUi';
import { packCharts } from '../pack';

const FRAMEWORKS = ['react', 'preact', 'hono'] as const;
type Framework = (typeof FRAMEWORKS)[number];

let app: string;
const packed = (name = 'charts'): string => join(app, 'node_modules/@soroe', name);

beforeAll(async () => {
  app = await mkdtemp(join(tmpdir(), 'soroe-charts-'));
  await Promise.all([packCharts(packed()), installUi(packed('ui'))]);
  await mkdir(join(app, 'node_modules/@types'), { recursive: true });
  const installed = (name: string): string =>
    dirname(Bun.resolveSync(`${name}/package.json`, import.meta.dir));
  await Promise.all(
    [
      'react',
      'react-dom',
      'scheduler',
      '@types/react',
      '@types/react-dom',
      'csstype',
      'preact',
      'hono',
    ].map((name) => symlink(installed(name), join(app, 'node_modules', name))),
  );
  // Preact has no server renderer in this repository: the one of the tests of the icons is enough
  // for elements, but the charts have hooks. happy-dom draws them instead
  await symlink(
    installed('@happy-dom/global-registrator'),
    join(app, 'node_modules/@happy-dom-registrator'),
  );
}, PACK_TIME);
afterAll(() => rm(app, { recursive: true, force: true }));

const PAGE: Record<Framework, string> = {
  react: `import { renderToStaticMarkup } from 'react-dom/server';
    export const html = (node) => renderToStaticMarkup(node);`,
  preact: `import { GlobalRegistrator } from '@happy-dom-registrator';
    import { render } from 'preact';
    GlobalRegistrator.register();
    export const html = (node) => {
      const host = document.createElement('div');
      render(node, host);
      return host.innerHTML;
    };`,
  hono: `export const html = (node) => String(node);`,
};

const CHARTS = `
const data = [
  { month: 'Jan', orders: 1420, returns: 31 },
  { month: 'Feb', orders: 380, returns: null },
  { month: 'Mar', orders: 510, returns: -40 },
];
const series = [{ key: 'orders', label: 'Orders' }, { key: 'returns', label: 'Returns', color: 'tomato' }];
const pages = [
  <UiProvider locale="de-DE"><BarChart label="Bars" data={data} x="month" series={series} /></UiProvider>,
  <UiProvider locale="de-DE"><BarChart label="Stack" data={data} x="month" series={series} stacked xLabel="Month" /></UiProvider>,
  <UiProvider locale="de-DE"><LineChart label="Lines" data={data} x="month" series={series} area table={false} /></UiProvider>,
  <Sparkline label="Spark" values={[1, 3, null, 2]} area color={4} />,
  <ChartStyles nonce="abc" />,
  <UiProvider locale="de-DE"><ScatterChart label="Points" data={data} name="month" selected="0"
    x={{ key: 'orders', label: 'Orders', log: true }} y={{ key: 'returns', label: 'Returns' }}
    highlight={{ label: 'Large', when: (row) => row.orders > 1000 }} marks={[{ value: 10, label: 'Goal' }]} /></UiProvider>,
];`;

/** What each framework writes for the same charts, as text. */
async function drawn(framework: Framework): Promise<string[]> {
  const file = join(app, `${framework}.tsx`);
  const source = framework === 'hono' ? 'hono/jsx' : framework;
  await Bun.write(
    file,
    `/** @jsxRuntime automatic */
/** @jsxImportSource ${source} */
import { BarChart, ChartStyles, LineChart, ScatterChart, Sparkline } from '@soroe/charts/${framework}';
import { UiProvider } from '@soroe/ui/${framework}';
${PAGE[framework]}
${CHARTS}
console.log(JSON.stringify(pages.map(html)));`,
  );
  const printed: unknown = await Bun.$`bun ${file}`.cwd(app).json();
  if (!Array.isArray(printed)) throw new Error('no list');
  return printed.map(String);
}

/**
 * The HTML without what the frameworks write differently for the same page: the order of
 * declarations is kept, `;` at the end of a style and the form of an empty attribute are not.
 */
const plain = (html: string): string =>
  html
    .replaceAll(/<style[^>]*>[\s\S]*?<\/style>/gu, '')
    .replaceAll(/;(?=")/gu, '')
    .replaceAll(/:\s+/gu, ':')
    .replaceAll(/;\s+/gu, ';')
    .replaceAll('=""', '')
    .replaceAll('tabIndex', 'tabindex');

/** The charts in the HTML, without the provider around them. */
const chartOf = (html: string): string => /<figure[\s\S]*<\/figure>/u.exec(plain(html))?.[0] ?? '';

let pages: Record<Framework, string[]>;
const pageOf = (framework: Framework, at: number): string => pages[framework][at] ?? '';

test('all three frameworks write the same charts on a server, complete without a script', async () => {
  const [react = [], preact = [], hono = []] = await Promise.all(FRAMEWORKS.map(drawn));
  pages = { react, preact, hono };
  for (const at of [0, 1, 2, 5]) {
    const html = chartOf(pageOf('react', at));
    expect(html).not.toBe('');
    expect(chartOf(pageOf('preact', at))).toBe(html);
    expect(chartOf(pageOf('hono', at))).toBe(html);
  }
  expect(plain(pageOf('preact', 3))).toBe(plain(pageOf('react', 3)));
  expect(plain(pageOf('hono', 3))).toBe(plain(pageOf('react', 3)));

  const bars = chartOf(pageOf('react', 0));
  // The locale of the provider reaches the numbers
  expect(bars).toContain('>1.420<');
  expect(bars).toContain('aria-label="Bars"');
  expect(bars).toContain(
    'class="soroe-chart-bar soroe-chart-is-up" style="bottom:25%;height:71%;--mark:var(--soroe-chart-1)"',
  );
  expect(bars).toContain('style="bottom:25%;height:1.55%;--mark:tomato"');
  expect(bars).toContain('<summary class="soroe-chart-summary">Data table</summary>');
  expect(chartOf(pageOf('react', 1))).toContain(
    '<th scope="col" class="soroe-chart-cell soroe-chart-is-name soroe-chart-is-head">Month</th>',
  );
  const lines = chartOf(pageOf('react', 2));
  expect(lines).toContain(
    '<path class="soroe-chart-area" d="M16.67 75L16.67 4L50 56L83.33 49.5L83.33 75Z">',
  );
  expect(lines).not.toContain('<details');
  // Without a script there is nothing to press, and the chosen point is there all the same
  const points = chartOf(pageOf('react', 5));
  expect(points).toContain('<circle cx="85.126%" cy="11.25%" r="6.5"></circle>');
  expect(points).toContain('<div>Orders:1.420</div>');
  expect(points).not.toContain('role="listbox"');
  expect(plain(pageOf('react', 3))).toBe(
    '<span class="soroe-sparkline" role="img" aria-label="Spark" style="--mark:var(--soroe-chart-4)"><span class="soroe-sparkline-plot"><svg class="soroe-sparkline-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="soroe-sparkline-area" d="M0 100L0 100L33.33 0L33.33 100Z"></path><path class="soroe-sparkline-line" d="M0 100L33.33 0M100 50"></path></svg><span class="soroe-sparkline-end" style="left:100%;bottom:50%"></span></span></span>',
  );
}, 60_000);

test('every class in the HTML has its rule in the stylesheet, in the layer of Soroe UI', async () => {
  const css = await Bun.file(join(packed(), 'styles.css')).text();
  expect(css.startsWith('@layer soroe {')).toBe(true);
  expect(css).toContain('--soroe-chart-8:');
  const used = new Set(
    [0, 1, 2, 3, 5].flatMap((at) =>
      [...pageOf('react', at).matchAll(/class="(?<names>[^"]+)"/gu)].flatMap(
        (match) => match.groups?.['names']?.split(' ') ?? [],
      ),
    ),
  );
  const own = [...used].filter((name) => /^soroe-(?:chart|scatterChart|sparkline)/u.test(name));
  expect(own.length).toBeGreaterThan(25);
  for (const name of own) expect(css, name).toContain(`.${name}`);
  // Each file of a chart imports the styles of its own kind
  const files = await Promise.all(
    FRAMEWORKS.map((framework) => Bun.file(join(packed(), framework, 'index.js')).text()),
  );
  for (const index of files) expect(index).toContain("export { Sparkline } from './sparkline.js';");
});

test('only hono on a server draws the styles itself, with the nonce of the page', async () => {
  const css = await Bun.file(join(packed(), 'styles.css')).text();
  expect(pageOf('react', 4)).toBe('');
  expect(pageOf('preact', 4)).toBe('');
  expect(pageOf('hono', 4)).toBe(`<style nonce="abc">${css}</style>`);
});

test('an app that uses the sparkline alone gets neither the charts with axes nor their styles', async () => {
  const entry = join(app, 'one.ts');
  await Bun.write(
    entry,
    `import { Sparkline } from '@soroe/charts/preact';\nconsole.log(Sparkline);`,
  );
  const { outputs } = await Bun.build({
    entrypoints: [entry],
    minify: true,
    conditions: ['browser'],
    external: ['preact', 'preact/*', '@soroe/ui', '@soroe/ui/*'],
  });
  const js = (await outputs.find((file) => file.path.endsWith('.js'))?.text()) ?? '';
  const css = (await outputs.find((file) => file.path.endsWith('.css'))?.text()) ?? '';
  expect(js).toContain('soroe-sparkline-line');
  expect(js).not.toContain('soroe-chart-legend');
  expect(css).toContain('.soroe-sparkline');
  expect(css).not.toContain('.soroe-chart-legend');
  // The colors come with every chart, also the smallest
  expect(css).toContain('--soroe-chart-1:');
  expect(js.length).toBeLessThan(2000);
  // In React the charts are for the browser: they read the provider
  expect(await Bun.file(join(packed(), 'react/barChart.js')).text()).toStartWith("'use client';");
  expect(await Bun.file(join(packed(), 'react.server.js')).text()).toContain(
    'from "@soroe/ui/react"',
  );
});

test('the types fit each framework and refuse a wrong prop', async () => {
  const check = async (framework: Framework, use: string): Promise<string> => {
    const dir = join(app, `types-${framework}`);
    await Bun.write(
      join(dir, 'use.tsx'),
      `import { BarChart, LineChart, ScatterChart, Sparkline, type ChartSeries } from '@soroe/charts/${framework}';
const series: ChartSeries[] = [{ key: 'orders', label: 'Orders', color: 2 }];
const data = [{ month: 'Jan', orders: 1 }] as const;
export const all = [
  <BarChart label="a" data={data} x="month" series={series} stacked format={{ style: 'percent' }} />,
  <LineChart label="a" data={data} x="month" series={series} area format={(value) => String(value)} />,
  <Sparkline label="a" values={[1, null, 2]} />,
  <ScatterChart label="a" data={data} name="month" x={{ key: 'a', label: 'A', log: true }} y={{ key: 'b', label: 'B' }}
    onSelect={(id, row) => [id?.length, row?.['month']]} />,
  ${use},
];`,
    );
    await Bun.write(
      join(dir, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          target: 'ESNext',
          lib: ['ESNext', 'DOM', 'DOM.Iterable'],
          module: 'preserve',
          moduleResolution: 'bundler',
          jsx: 'react-jsx',
          jsxImportSource: framework === 'hono' ? 'hono/jsx' : framework,
          strict: true,
          exactOptionalPropertyTypes: true,
          noEmit: true,
          types: [],
        },
      }),
    );
    const { stdout, stderr, exitCode } = await Bun.$`bun check --no-script -p .`
      .cwd(dir)
      .nothrow()
      .quiet();
    return exitCode === 0 ? '' : stdout.toString() + stderr.toString();
  };
  for (const framework of FRAMEWORKS) {
    // oxlint-disable no-await-in-loop -- 同じフォルダに書いて、1 つずつ見る
    expect(await check(framework, '<Sparkline label="b" values={[]} area />'), framework).toBe('');
    expect(await check(framework, '<Sparkline label="b" values={["1"]} />'), framework).toContain(
      "Type 'string' is not assignable",
    );
    expect(
      await check(
        framework,
        '<BarChart label="b" data={data} x="month" series={series} color={9} />',
      ),
      framework,
    ).toContain("'color' does not exist");
    // oxlint-enable no-await-in-loop
  }
}, 120_000);

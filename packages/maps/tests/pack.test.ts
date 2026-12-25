/** The map as the package an app installs: the same HTML from all three frameworks, with its data, CSS and types. */
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { installUi, PACK_TIME } from '../../../tests/packedUi';
import { packMaps } from '../pack';

const FRAMEWORKS = ['react', 'preact', 'hono'] as const;
type Framework = (typeof FRAMEWORKS)[number];

let app: string;
const packed = (name = 'maps'): string => join(app, 'node_modules/@soroe', name);

beforeAll(async () => {
  app = await mkdtemp(join(tmpdir(), 'soroe-maps-'));
  await Promise.all([packMaps(packed()), installUi(packed('ui'))]);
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
  // for elements, but the map has hooks. happy-dom draws them instead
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

const MAPS = `
const data = [
  { country: 'JP', users: 12900, plan: 'pro' },
  { country: 'FR', users: 7400, plan: 'free' },
  { country: 'BR', users: null, plan: 'free' },
];
const plans = [{ key: 'pro', label: 'Pro' }, { key: 'free', label: 'Free', color: 'tomato' }];
const pages = [
  <UiProvider locale="de-DE"><WorldMap label="Users" data={data} value="users" /></UiProvider>,
  <UiProvider locale="ja"><WorldMap label="Plans" data={data} category="plan" categories={plans} patterns center="JP" zoom /></UiProvider>,
  <UiProvider locale="en"><WorldMap label="Japan" data={data} value="users" map={detailed} only focus="JP" fit="main" table={false} /></UiProvider>,
  <MapStyles nonce="abc" />,
];`;

/** What each framework writes for the same maps, as text. */
async function drawn(framework: Framework): Promise<string[]> {
  const file = join(app, `${framework}.tsx`);
  const source = framework === 'hono' ? 'hono/jsx' : framework;
  await Bun.write(
    file,
    `/** @jsxRuntime automatic */
/** @jsxImportSource ${source} */
import { MapStyles, WorldMap } from '@soroe/maps/${framework}';
import { detailed } from '@soroe/maps/detailed';
import { UiProvider } from '@soroe/ui/${framework}';
${PAGE[framework]}
${MAPS}
console.log(JSON.stringify(pages.map(html)));`,
  );
  const printed: unknown = await Bun.$`bun ${file}`.cwd(app).json();
  if (!Array.isArray(printed)) throw new Error('no list');
  return printed.map(String);
}

/**
 * The HTML without what the frameworks write differently for the same page: the order of
 * declarations is kept, `;` at the end of a style and the form of an empty attribute are not. The
 * ids that tie a pattern to its shapes are made by each framework in its own way.
 */
const plain = (html: string): string =>
  html
    .replaceAll(/<style[^>]*>[\s\S]*?<\/style>/gu, '')
    .replaceAll(/;(?=")/gu, '')
    .replaceAll(/:\s+/gu, ':')
    .replaceAll(/;\s+/gu, ';')
    .replaceAll('=""', '')
    .replaceAll(/(?<=id="|url\(#)[^")]*(?=-\d+[")])/gu, 'ID')
    .replaceAll(/\s(?:tabindex|tabIndex)="-?\d"/gu, '');

/** The map in the HTML, without the provider around it. */
const mapOf = (html: string): string => /<figure[\s\S]*<\/figure>/u.exec(plain(html))?.[0] ?? '';

let pages: Record<Framework, string[]>;
const pageOf = (framework: Framework, at: number): string => pages[framework][at] ?? '';

test('all three frameworks write the same map on a server, complete without a script', async () => {
  const [react = [], preact = [], hono = []] = await Promise.all(FRAMEWORKS.map(drawn));
  pages = { react, preact, hono };
  [0, 1, 2].forEach((at) => {
    const html = mapOf(pageOf('react', at));
    expect(html).not.toBe('');
    expect(mapOf(pageOf('preact', at)) === html, `preact ${at}`).toBe(true);
    expect(mapOf(pageOf('hono', at)) === html, `hono ${at}`).toBe(true);
  });
  const users = mapOf(pageOf('react', 0));
  expect(users).toContain('aria-label="Users"');
  // The locale of the provider reaches the names and the numbers (`plain` takes the space after a colon).
  // The map's own words are in English, Japanese and Chinese
  expect(users).toContain('aria-label="Japan:12.900"');
  expect(users).toContain('aria-label="Frankreich:7.400"');
  expect(users).toContain('aria-label="Brasilien:No data"');
  expect(users).toContain('<summary class="soroe-map-summary">');
  const plans = mapOf(pageOf('react', 1));
  expect(plans).toContain('aria-label="日本:Pro"');
  expect(plans).toContain('<pattern');
  // With `center` the sheet is cut on the far side of that country: Japan is in its middle
  expect(plans).not.toBe(users);
  const japan = mapOf(pageOf('react', 2));
  expect(japan.match(/<path[^>]* role="img"/gu)).toHaveLength(1);
  expect(japan).not.toContain('<details');
}, 60_000);

test('every class in the HTML has its rule in the stylesheet, in the layer of Soroe UI', async () => {
  const css = await Bun.file(join(packed(), 'styles.css')).text();
  expect(css.startsWith('@layer soroe {')).toBe(true);
  expect(css).toContain('--soroe-chart-8:');
  const used = new Set(
    [0, 1, 2].flatMap((at) =>
      [...pageOf('react', at).matchAll(/class="(?<names>[^"]+)"/gu)].flatMap(
        (match) => match.groups?.['names']?.split(' ') ?? [],
      ),
    ),
  );
  const own = [...used].filter((name) => name.startsWith('soroe-map'));
  expect(own.length).toBeGreaterThan(12);
  own.forEach((name) => {
    expect(css, name).toContain(`.${name}`);
  });
});

test('only hono on a server draws the styles itself, with the nonce of the page', async () => {
  const css = await Bun.file(join(packed(), 'styles.css')).text();
  expect(pageOf('react', 3)).toBe('');
  expect(pageOf('preact', 3)).toBe('');
  expect(pageOf('hono', 3)).toBe(`<style nonce="abc">${css}</style>`);
});

test('the colors by kind are those of the charts', async () => {
  const colors = async (name: string): Promise<string[]> => {
    const css = await Bun.file(join(import.meta.dir, `../../${name}/src/colors.module.css`)).text();
    return css.match(/--soroe-chart-\d: [^;]+;/gu) ?? [];
  };
  expect(await colors('maps')).toHaveLength(8);
  expect(await colors('maps')).toEqual(await colors('charts'));
});

test('an app gets the light outlines once, and the detailed ones only when it asks', async () => {
  const built = async (source: string): Promise<string> => {
    const entry = join(app, 'one.tsx');
    await Bun.write(entry, source);
    const { outputs } = await Bun.build({
      entrypoints: [entry],
      minify: true,
      conditions: ['browser'],
      external: ['preact', 'preact/*', '@soroe/ui', '@soroe/ui/*'],
    });
    return (await outputs.find((file) => file.path.endsWith('.js'))?.text()) ?? '';
  };
  const usual = await built(
    `import { WorldMap } from '@soroe/maps/preact';\nimport { light } from '@soroe/maps/light';\nconsole.log(WorldMap, light);`,
  );
  const both = await built(
    `import { WorldMap } from '@soroe/maps/preact';\nimport { detailed } from '@soroe/maps/detailed';\nconsole.log(WorldMap, detailed);`,
  );
  // The light outlines are a file of their own: the map and the app read the same one
  expect(usual.split('Natural Earth 5.1.1')).toHaveLength(2);
  expect(usual.length).toBeLessThan(90_000);
  expect(usual).not.toContain('Hokkaido');
  expect(both.length).toBeGreaterThan(usual.length + 200_000);
  // In React the map is for the browser: it reads the provider and listens
  expect(await Bun.file(join(packed(), 'react/worldMap.js')).text()).toStartWith("'use client';");
  expect(await Bun.file(join(packed(), 'react.server.js')).text()).toContain(
    'from "@soroe/ui/react"',
  );
});

test('the types fit each framework and refuse a wrong prop', async () => {
  const check = async (framework: Framework, use: string): Promise<string> => {
    const dir = join(app, `types-${framework}`);
    await Bun.write(
      join(dir, 'use.tsx'),
      `import { WorldMap, mapFromGeoJson, type MapData, type MapRow } from '@soroe/maps/${framework}';
import { detailed } from '@soroe/maps/detailed';
import { japan, japanWithNorthernTerritories } from '@soroe/maps/japan';
import { light } from '@soroe/maps/light';
import { china, chinaWithTaiwan } from '@soroe/maps/china';
import { france } from '@soroe/maps/france';
import { germany } from '@soroe/maps/germany';
import { unitedKingdom } from '@soroe/maps/united-kingdom';
import { unitedStates } from '@soroe/maps/united-states';
const data: MapRow[] = [{ country: 'JP', users: 1 }];
const own: MapData = mapFromGeoJson([], { source: 'mine', id: (properties) => String(properties['code']) });
export const all = [
  <WorldMap label="a" data={data} value="users" focus="Europe" center="JP" map={detailed} />,
  <WorldMap label="a" data={data} category="plan" focus={['JP', 'FR']} only fit="main" map={light} />,
  <WorldMap label="a" map={own} focus={{ west: 120, south: 20, east: 150, north: 50 }} onSelect={(id) => id.length} />,
  <WorldMap label="a" map={japan} focus="kanto" />,
  <WorldMap label="a" map={japanWithNorthernTerritories} />,
  <WorldMap label="a" map={unitedStates} projection="conic" />,
  ...[china, chinaWithTaiwan, france, germany, unitedKingdom].map((map) => <WorldMap label="a" map={map} />),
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
  // oxlint-disable-next-line no-restricted-syntax -- 同じフォルダに書いて、1 つずつ見る
  for (const framework of FRAMEWORKS) {
    // oxlint-disable no-await-in-loop -- 同じフォルダに書いて、1 つずつ見る
    expect(await check(framework, '<WorldMap label="b" zoom />'), framework).toBe('');
    expect(
      await check(framework, '<WorldMap label="b" projection="globe" />'),
      framework,
    ).toContain('is not assignable');
    expect(await check(framework, '<WorldMap label="b" colour="red" />'), framework).toContain(
      "'colour' does not exist",
    );
    // oxlint-enable no-await-in-loop
  }
}, 120_000);

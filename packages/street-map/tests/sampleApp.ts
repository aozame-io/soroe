/**
 * An app that uses the map as it comes from npm: the packed packages in a folder, a page for each
 * framework bundled as an app would, and a server for the pages, some tiles and MapLibre's worker.
 */
import { mkdir, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { installUi } from '../../../tests/packedUi';
import { DARK_TOWN, TOWN } from '../../ui-catalog/stories/sampleTown';
import { packStreetMap } from '../pack';

export const FRAMEWORKS = ['react', 'preact', 'hono'] as const;
type Framework = (typeof FRAMEWORKS)[number];

export type SampleApp = {
  /** The folder of the app, with `dist/<framework>/` in it. */
  dir: string;
  /** The address of the server, with a slash at its end. */
  url: string;
  /** What was asked of the server, by the page and by MapLibre. */
  asked: string[];
  stop: () => Promise<void>;
};

const MOUNT: Record<Framework, string> = {
  react: `import { createRoot } from 'react-dom/client';
    const mount = (node, root) => createRoot(root).render(node);`,
  preact: `import { render } from 'preact';
    const mount = (node, root) => render(node, root);`,
  hono: `import { render } from 'hono/jsx/dom';
    const mount = (node, root) => render(node, root);`,
};

/** The page of one framework: a map as the address asks for it, and what it told the app in `window.told`. */
async function bundle(app: string, framework: Framework): Promise<void> {
  const entry = join(app, `${framework}.tsx`);
  await Bun.write(
    entry,
    `/** @jsxRuntime automatic */
/** @jsxImportSource ${framework === 'hono' ? 'hono/jsx' : framework} */
import { PlaceField, StreetMap } from '@soroe/street-map/${framework}';
import { UiProvider } from '@soroe/ui/${framework}';
import { DARK_TOWN, TOWN } from './town.json';
${MOUNT[framework]}
const asked = new URLSearchParams(location.search);
// Every tile takes longer to paint, as on a computer without a graphics card
if (asked.has('slow')) {
  const { drawElements } = WebGL2RenderingContext.prototype;
  WebGL2RenderingContext.prototype.drawElements = function (...given) {
    drawElements.apply(this, given);
    const end = performance.now() + 40;
    while (performance.now() < end);
  };
}
const kind = asked.get('map') ?? 'town';
const map = {
  town: TOWN,
  tiles: { tiles: '/tiles/{z}/{x}/{y}.png' },
  broken: { tiles: '/broken/{z}/{x}/{y}.png' },
  missing: { style: '/missing.json' },
}[kind];
const count = Number(asked.get('pins') ?? 3);
const NEAR = [[30, 160, 'Station'], [30.0045, 160.0052, 'Bakery'], [29.9955, 159.9948, 'Library']];
const pins = Array.from({ length: count }, (_, i) => count > 3
  ? { id: 'p' + i, title: 'Pin ' + i, latitude: 30 + Math.sin(i) * 20, longitude: 160 + Math.cos(i * 1.3) * 20 }
  : { id: NEAR[i][2], title: NEAR[i][2], latitude: NEAR[i][0], longitude: NEAR[i][1], text: 'About ' + NEAR[i][2] });
window.told = { moves: 0 };
const worker = asked.has('noworker') ? undefined : '/maplibre/maplibre-gl-worker.mjs';
const shared = { map, worker, darkMap: kind === 'town' ? DARK_TOWN : undefined, onError: (error) => { window.told.error = error.kind; } };
mount(
  <UiProvider theme={asked.get('theme') ?? 'light'}>
    {asked.has('field')
      ? <PlaceField label="Where to" name="place" {...shared} defaultValue={{ latitude: 30, longitude: 160 }} onChange={(value) => { window.told.value = value; }} />
      : <StreetMap label="Shops" pins={pins} group={!asked.has('apart')} polite={asked.has('polite')} {...shared}
          location={asked.has('here') ? { latitude: 30.002, longitude: 160.002, accuracy: 80 } : undefined}
          onMove={(view) => { window.told.view = view; window.told.moves += 1; }}
          onSelect={(pin) => { window.told.pin = pin?.id ?? null; }}
          onPress={(point) => { window.told.point = point; }} />}
  </UiProvider>,
  document.getElementById('root'),
);`,
  );
  const built = await Bun.build({
    entrypoints: [entry],
    outdir: join(app, 'dist', framework),
    target: 'browser',
    conditions: ['browser'],
    splitting: true,
    define: { 'process.env.NODE_ENV': '"production"' },
  });
  if (!built.success) throw new Error(`no page for ${framework}`);
  const css = built.outputs.find(({ path }) => path.endsWith('.css'));
  await Bun.write(
    join(app, `${framework}.html`),
    `<!doctype html><html lang="en"><meta charset="utf-8">
<link rel="stylesheet" href="/dist/${framework}/${css === undefined ? '' : css.path.split('/').at(-1)}">
<body><div id="root"></div><script type="module" src="/dist/${framework}/${framework}.js"></script>`,
  );
}

/** Builds the app and serves it. Every tile is the same picture. */
export async function sampleApp(tile: Uint8Array<ArrayBuffer>): Promise<SampleApp> {
  const asked: string[] = [];
  const app = await mkdtemp(join(tmpdir(), 'soroe-street-map-'));
  const packed = (name: string): string => join(app, 'node_modules/@soroe', name);
  await Promise.all([packStreetMap(packed('street-map')), installUi(packed('ui'))]);
  const installed = (name: string): string =>
    dirname(Bun.resolveSync(`${name}/package.json`, import.meta.dir));
  await mkdir(join(app, 'node_modules'), { recursive: true });
  await Promise.all(
    ['react', 'react-dom', 'scheduler', 'preact', 'hono', 'maplibre-gl'].map((name) =>
      symlink(installed(name), join(app, 'node_modules', name)),
    ),
  );
  await Bun.write(join(app, 'town.json'), JSON.stringify({ TOWN, DARK_TOWN }));
  await Promise.all(FRAMEWORKS.map((framework) => bundle(app, framework)));
  const maplibre = installed('maplibre-gl');
  const server = Bun.serve({
    port: 0,
    fetch({ url }) {
      const { pathname } = new URL(url);
      asked.push(pathname);
      if (pathname.startsWith('/tiles/'))
        return new Response(tile, { headers: { 'content-type': 'image/png' } });
      if (pathname.startsWith('/broken/')) return new Response('no', { status: 500 });
      if (pathname.startsWith('/missing')) return new Response('nothing here', { status: 404 });
      // A copy of MapLibre's worker, as the guide tells an app to serve it
      if (pathname.startsWith('/maplibre/'))
        return new Response(Bun.file(join(maplibre, 'dist', pathname.slice(10))));
      return new Response(Bun.file(join(app, pathname)));
    },
  });
  return {
    dir: app,
    url: server.url.href,
    asked,
    async stop() {
      await server.stop(true);
      await rm(app, { recursive: true, force: true });
    },
  };
}

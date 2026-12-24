/**
 * An app that uses the packed editor as one from npm: a small page for each framework, bundled for a browser and
 * served. For browser.test.ts and pack.test.ts.
 */
import { mkdir, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { installUi } from '../../../tests/packedUi';
import { FRAMEWORKS, type Framework } from '../../ui/build';
import { packDiagram } from '../pack';

export { FRAMEWORKS } from '../../ui/build';
export type SampleApp = {
  /** The folder with `node_modules` in it. */
  dir: string;
  /** With a `/` at its end. */
  url: string;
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

const HOOKS: Record<Framework, string> = {
  react: 'react',
  preact: 'preact/hooks',
  hono: 'hono/jsx',
};

/**
 * The page of one framework: an editor on the file, which tells `window` what it is now. With `?held` the app keeps
 * the drawing itself, and `window.away()` takes the editor off the page.
 */
async function bundle(app: string, framework: Framework): Promise<void> {
  const entry = join(app, `${framework}.tsx`);
  await Bun.write(
    entry,
    `/** @jsxRuntime automatic */
/** @jsxImportSource ${framework === 'hono' ? 'hono/jsx' : framework} */
import { DiagramEditor, readDrawio, writeDrawio } from '@soroe/diagram/${framework}';
import { useState } from '${HOOKS[framework]}';
import { UiProvider } from '@soroe/ui/${framework}';
${MOUNT[framework]}
const first = await readDrawio(await (await fetch('/sample.drawio')).text());
window.edits = 0;
window.file = writeDrawio(first);
const tell = (diagram) => { window.edits += 1; window.file = writeDrawio(diagram); };
function Held() {
  const [diagram, setDiagram] = useState(first);
  const [on, setOn] = useState(true);
  window.away = () => setOn(false);
  window.reset = () => setDiagram(first);
  if (!on) return <p id="gone">gone</p>;
  return <DiagramEditor label="A sample" diagram={diagram} onChange={(next) => { tell(next); setDiagram(next); }} />;
}
mount(
  <UiProvider>
    {location.search === '?held' ? <Held /> : <DiagramEditor label="A sample" defaultDiagram={first} onChange={tell} />}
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
<style>body { margin: 0 }</style>
<body><div id="root"></div><script type="module" src="/dist/${framework}/${framework}.js"></script>`,
  );
}

/** Builds the app and serves it with this drawing. */
export async function sampleApp(file: string): Promise<SampleApp> {
  const app = await mkdtemp(join(tmpdir(), 'soroe-diagram-'));
  const packed = (name: string): string => join(app, 'node_modules/@soroe', name);
  await Promise.all([packDiagram(packed('diagram')), installUi(packed('ui'))]);
  const installed = (name: string): string =>
    dirname(Bun.resolveSync(`${name}/package.json`, import.meta.dir));
  await mkdir(join(app, 'node_modules'), { recursive: true });
  await Promise.all(
    ['react', 'react-dom', 'scheduler', 'preact', 'hono'].map((name) =>
      symlink(installed(name), join(app, 'node_modules', name)),
    ),
  );
  await Bun.write(join(app, 'sample.drawio'), file);
  await Promise.all(FRAMEWORKS.map((framework) => bundle(app, framework)));
  const server = Bun.serve({
    port: 0,
    fetch: ({ url }) => new Response(Bun.file(join(app, new URL(url).pathname))),
  });
  return {
    dir: app,
    url: server.url.href,
    async stop() {
      await server.stop(true);
      await rm(app, { recursive: true, force: true });
    },
  };
}

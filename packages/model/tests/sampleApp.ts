/**
 * An app that uses the viewer as it comes from npm: the packed packages in a folder, a page for each
 * framework bundled as an app would, and a server for the pages, the files and a copy of the decoder of three.js.
 */
import { mkdir, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { installUi } from '../../../tests/packedUi';
import { packModel } from '../pack';

export const FRAMEWORKS = ['react', 'preact', 'hono'] as const;
type Framework = (typeof FRAMEWORKS)[number];

export type SampleApp = {
  /** The folder of the app, with `dist/<framework>/` in it. */
  dir: string;
  /** The address of the server, with a slash at its end. */
  url: string;
  /** What was asked of the server, by the page and by the worker of the decoder. */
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

/** The page of one framework: a viewer on the file and from the side that the address names. */
async function bundle(app: string, framework: Framework): Promise<void> {
  const entry = join(app, `${framework}.tsx`);
  await Bun.write(
    entry,
    `/** @jsxRuntime automatic */
/** @jsxImportSource ${framework === 'hono' ? 'hono/jsx' : framework} */
import { ModelViewer } from '@soroe/model/${framework}';
import { UiProvider } from '@soroe/ui/${framework}';
import { useState } from '${framework === 'hono' ? 'hono/jsx' : framework === 'preact' ? 'preact/hooks' : 'react'}';
${MOUNT[framework]}
const asked = new URLSearchParams(location.search);
/** With \`?comments\`: one on the model, and those that are added. */
function Page() {
  const [threads, setThreads] = useState([
    { id: 'one', place: { point: [0, 0.5, 0.5] }, entries: [{ id: '1', name: 'Ada', text: 'Too high?' }] },
  ]);
  window.threads = threads;
  const comments = {
    threads,
    onAdd: (text, place) =>
      setThreads((all) => [...all, { id: 'new', place, entries: [{ id: '2', name: 'Me', text }] }]),
  };
  return <UiProvider>
    <ModelViewer
      comments={asked.has('comments') ? comments : undefined}
      src={'/files/' + asked.get('file')}
      label="A sample"
      view={asked.get('view') ?? 'front'}
      assets={asked.has('assets') ? '/three/' : undefined}
      vrm={() => import('@pixiv/three-vrm')}
      onLoad={(info) => { window.opened = info; }}
      onError={(error) => { window.failed = error.kind; }}
    />
  </UiProvider>;
}
mount(<Page />, document.getElementById('root'));`,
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
<style>section { height: 500px }</style>
<body><div id="root"></div>
<script>
  // So that the tests can look at the picture after it was painted
  const own = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, options) {
    return own.call(this, type, { ...options, preserveDrawingBuffer: true });
  };
</script><script type="module" src="/dist/${framework}/${framework}.js"></script>`,
  );
}

/** Builds the app and serves it with these files under `/files/`. */
export async function sampleApp(
  files: Readonly<Record<string, Uint8Array<ArrayBuffer>>>,
): Promise<SampleApp> {
  const asked: string[] = [];
  const app = await mkdtemp(join(tmpdir(), 'soroe-model-'));
  const packed = (name: string): string => join(app, 'node_modules/@soroe', name);
  await Promise.all([packModel(packed('model')), installUi(packed('ui'))]);
  const installed = (name: string): string =>
    dirname(Bun.resolveSync(`${name}/package.json`, import.meta.dir));
  await mkdir(join(app, 'node_modules/@pixiv'), { recursive: true });
  await Promise.all(
    ['react', 'react-dom', 'scheduler', 'preact', 'hono', 'three', '@pixiv/three-vrm'].map((name) =>
      symlink(installed(name), join(app, 'node_modules', name)),
    ),
  );
  await Promise.all(FRAMEWORKS.map((framework) => bundle(app, framework)));
  const libs = installed('three');
  const server = Bun.serve({
    port: 0,
    fetch({ url }) {
      const { pathname } = new URL(url);
      asked.push(pathname);
      const file = files[pathname.replace('/files/', '')];
      if (file !== undefined) return new Response(file);
      if (pathname.startsWith('/files/')) return new Response('nothing here', { status: 404 });
      // A copy of the folder with the decoder, as the guide tells an app to serve it
      if (pathname.startsWith('/three/'))
        return new Response(Bun.file(join(libs, 'examples/jsm/libs', pathname.slice(7))));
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

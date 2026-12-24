/**
 * An app that uses the viewer as it comes from npm: the packed packages in a folder, a page for each
 * framework bundled as an app would, and a server for the pages, the files and a copy of pdf.js.
 */
import { mkdir, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { installUi } from '../../../tests/packedUi';
import { packPdf } from '../pack';

export const FRAMEWORKS = ['react', 'preact', 'hono'] as const;
type Framework = (typeof FRAMEWORKS)[number];

export type SampleApp = {
  /** The folder of the app, with `dist/<framework>/` in it. */
  dir: string;
  /** The address of the server, with a slash at its end. */
  url: string;
  /** What was asked of the server, by the page and by pdf.js's worker. */
  asked: string[];
  stop: () => Promise<void>;
};

const STATE: Record<Framework, string> = {
  react: 'react',
  preact: 'preact/hooks',
  hono: 'hono/jsx',
};

const MOUNT: Record<Framework, string> = {
  react: `import { createRoot } from 'react-dom/client';
    const mount = (node, root) => createRoot(root).render(node);`,
  preact: `import { render } from 'preact';
    const mount = (node, root) => render(node, root);`,
  hono: `import { render } from 'hono/jsx/dom';
    const mount = (node, root) => render(node, root);`,
};

/** The page of one framework: a viewer on the file, the zoom and the worker that the address names. */
async function bundle(app: string, framework: Framework): Promise<void> {
  const entry = join(app, `${framework}.tsx`);
  await Bun.write(
    entry,
    `/** @jsxRuntime automatic */
/** @jsxImportSource ${framework === 'hono' ? 'hono/jsx' : framework} */
import { PdfViewer } from '@soroe/pdf/${framework}';
import { UiProvider } from '@soroe/ui/${framework}';
import { useState } from '${STATE[framework]}';
${MOUNT[framework]}
const asked = new URLSearchParams(location.search);
const zoom = asked.get('zoom');
const text = (id, name, said) => ({ id, name, text: said, mine: name === 'Me' });
const NOTES = [
  { id: 'one', place: { page: 1, quote: { text: 'Quarterly report' } }, entries: [text('1', 'Ada', 'A new title?')] },
  { id: 'far', place: { page: 4 }, entries: [text('2', 'Me', 'The last page')] },
];
/** With \`?comments\`: kept in the page, and saved a moment later as with a server. */
function useNotes() {
  const [threads, setThreads] = useState(NOTES);
  const change = async (next) => {
    await new Promise((done) => setTimeout(done, 20));
    setThreads(next);
  };
  const edit = (id, entries) =>
    change((all) => all.map((one) => (one.id === id ? { ...one, entries: entries(one.entries) } : one)));
  window.threads = threads;
  return {
    threads,
    onAdd: (said, place) => change((all) => [...all, { id: 'new', place, entries: [text('3', 'Me', said)] }]),
    onReply: (said, { id }) => edit(id, (all) => [...all, text('4', 'Me', said)]),
    onDelete: (_entry, { id }) => change((all) => all.filter((one) => one.id !== id)),
  };
}
function Page() {
  const notes = useNotes();
  return <UiProvider>
    <PdfViewer
      comments={asked.has('comments') ? notes : undefined}
      src={'/files/' + asked.get('file')}
      label="A sample"
      download
      assets="/pdfjs/"
      worker={asked.has('worker') ? '/pdfjs/build/pdf.worker.min.mjs' : undefined}
      page={asked.has('page') ? Number(asked.get('page')) : undefined}
      zoom={zoom === null ? 1 : zoom === 'width' ? zoom : Number(zoom)}
      onLoad={(file) => { window.opened = file.pages; }}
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
<body><div id="root"></div><script type="module" src="/dist/${framework}/${framework}.js"></script>`,
  );
}

/** Builds the app and serves it with these files under `/files/`. */
export async function sampleApp(
  files: Readonly<Record<string, Uint8Array<ArrayBuffer>>>,
): Promise<SampleApp> {
  const asked: string[] = [];
  const app = await mkdtemp(join(tmpdir(), 'soroe-pdf-'));
  const packed = (name: string): string => join(app, 'node_modules/@soroe', name);
  await Promise.all([packPdf(packed('pdf')), installUi(packed('ui'))]);
  const installed = (name: string): string =>
    dirname(Bun.resolveSync(`${name}/package.json`, import.meta.dir));
  await mkdir(join(app, 'node_modules'), { recursive: true });
  await Promise.all(
    ['react', 'react-dom', 'scheduler', 'preact', 'hono', 'pdfjs-dist'].map((name) =>
      symlink(installed(name), join(app, 'node_modules', name)),
    ),
  );
  await Promise.all(FRAMEWORKS.map((framework) => bundle(app, framework)));
  const pdfjs = installed('pdfjs-dist');
  const server = Bun.serve({
    port: 0,
    fetch({ url }) {
      const { pathname } = new URL(url);
      asked.push(pathname);
      const file = files[pathname.replace('/files/', '')];
      if (file !== undefined)
        return new Response(file, { headers: { 'content-type': 'application/pdf' } });
      if (pathname.startsWith('/files/')) return new Response('nothing here', { status: 404 });
      // A copy of pdf.js's folder, as the guide tells an app to serve it
      if (pathname.startsWith('/pdfjs/'))
        return new Response(Bun.file(join(pdfjs, pathname.slice(7))));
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

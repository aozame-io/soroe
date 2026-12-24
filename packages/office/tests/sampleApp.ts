/**
 * An app that uses the viewers as they come from npm: the packed packages in a folder, a page for each
 * framework bundled as an app would, and a server for the pages and the files.
 */
import { mkdir, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { installUi } from '../../../tests/packedUi';
import { packOffice } from '../pack';

export const FRAMEWORKS = ['react', 'preact', 'hono'] as const;
type Framework = (typeof FRAMEWORKS)[number];

export type SampleApp = {
  /** The address of the server, with a slash at its end. */
  url: string;
  /** What was asked of the server. */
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

/** The page of one framework: a viewer on the file that the address names, or a preview of it. */
async function bundle(app: string, framework: Framework): Promise<void> {
  const entry = join(app, `${framework}.tsx`);
  await Bun.write(
    entry,
    `/** @jsxRuntime automatic */
/** @jsxImportSource ${framework === 'hono' ? 'hono/jsx' : framework} */
import { DocxViewer, docxFiles, XlsxViewer, xlsxFiles } from '@soroe/office/${framework}';
import { FilePreview, UiProvider } from '@soroe/ui/${framework}';
${MOUNT[framework]}
const asked = new URLSearchParams(location.search);
const name = asked.get('file');
const about = {
  src: '/files/' + name,
  label: 'A sample',
  onLoad: (file) => { window.opened = file?.sheets ?? true; },
  onError: (error) => { window.failed = error.kind; },
};
mount(
  <UiProvider>
    {asked.has('preview') ? (
      <FilePreview
        items={[{ id: 'one', name }]}
        current="one"
        onCurrent={() => undefined}
        viewers={[xlsxFiles, docxFiles]}
        source={() => about.src}
      />
    ) : name.endsWith('.xlsx') ? <XlsxViewer {...about} /> : <DocxViewer {...about} />}
  </UiProvider>,
  document.getElementById('root'),
);`,
  );
  const built = await Bun.build({
    entrypoints: [entry],
    outdir: join(app, 'dist', framework),
    target: 'browser',
    conditions: ['browser'],
    define: { 'process.env.NODE_ENV': '"production"' },
  });
  if (!built.success) throw new Error(`no page for ${framework}`);
  await Bun.write(
    join(app, `${framework}.html`),
    `<!doctype html><html lang="en"><meta charset="utf-8">
<link rel="stylesheet" href="/dist/${framework}/${framework}.css">
<body><div id="root"></div><script type="module" src="/dist/${framework}/${framework}.js"></script>`,
  );
}

/** Builds the app and serves it with these files under `/files/`. */
export async function sampleApp(
  files: Readonly<Record<string, Uint8Array<ArrayBuffer>>>,
): Promise<SampleApp> {
  const asked: string[] = [];
  const app = await mkdtemp(join(tmpdir(), 'soroe-office-'));
  const packed = (name: string): string => join(app, 'node_modules/@soroe', name);
  await Promise.all([packOffice(packed('office')), installUi(packed('ui'))]);
  await mkdir(join(app, 'node_modules'), { recursive: true });
  await Promise.all(
    ['react', 'react-dom', 'scheduler', 'preact', 'hono'].map((name) =>
      symlink(
        dirname(Bun.resolveSync(`${name}/package.json`, import.meta.dir)),
        join(app, 'node_modules', name),
      ),
    ),
  );
  await Promise.all(FRAMEWORKS.map((framework) => bundle(app, framework)));
  const server = Bun.serve({
    port: 0,
    fetch({ url }) {
      const { pathname } = new URL(url);
      asked.push(pathname);
      const file = files[pathname.replace('/files/', '')];
      if (file !== undefined) return new Response(file);
      if (pathname.startsWith('/files/')) return new Response('nothing here', { status: 404 });
      return new Response(Bun.file(join(app, pathname)));
    },
  });
  return {
    url: server.url.href,
    asked,
    async stop() {
      await server.stop(true);
      await rm(app, { recursive: true, force: true });
    },
  };
}

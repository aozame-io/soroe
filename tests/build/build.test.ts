import { afterAll, expect, test } from 'bun:test';
import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { serveDir, serverUrl } from '../../src/server/build/serveStatic';
import { buildStatic } from '../../src/server/build/static';
import { entryIds, readJson } from '../support/helpers';

const outDir = join(tmpdir(), `soroe-build-${process.pid}`);
afterAll(() => rm(outDir, { recursive: true, force: true }));

test('an imported image is a URL next to its script, wherever the catalog is hosted', async () => {
  const root = join(outDir, 'image-project');
  await Bun.write(join(root, 'src/logo.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>');
  await Bun.write(
    join(root, 'src/Logo.stories.ts'),
    `import logo from './logo.svg';
export default { title: 'Logo' };
export const Default = { render: () => \`<img src="\${logo}">\` };`,
  );
  const out = join(root, 'out');
  const res = await buildStatic({ cwd: root, outDir: out, renderer: 'vanilla', quiet: true });
  const image = res.files.find((f) => f.endsWith('.svg')) ?? '';
  expect(image).toMatch(/^assets\/logo-\w+\.svg$/u);
  const script = res.files.find((f) => f.startsWith('assets/Logo.stories-')) ?? '';
  const code = await Bun.file(join(out, script)).text();
  expect(code).toContain(`new URL("./${image.slice('assets/'.length)}",import.meta.url).href`);
});

test('static build produces a self-contained catalog', async () => {
  const res = await buildStatic({
    cwd: join(import.meta.dir, '../../examples/react'),
    outDir,
    quiet: true,
  });
  expect(entryIds(await readJson(join(outDir, 'index.json'))).length).toBeGreaterThan(10);
  // only the pages, the index and the manifests keep stable names; everything else is
  // content-hashed in assets/
  const unhashed = res.files.filter(
    (f) => !/^assets\/[\w.-]+-[a-z0-9]{8}\.(js|css|woff2)$/u.test(f) && !f.startsWith('services/'),
  );
  expect(unhashed).toEqual([
    'iframe.html',
    'index.html',
    'index.json',
    'manifests/components.html',
    'manifests/components.json',
    'manifests/docs.json',
    'soroe-search.json',
  ]);
  // story files are code-split into lazy chunks
  expect(res.files.some((f) => f.startsWith('assets/Button.stories-'))).toBe(true);

  // every script and stylesheet the pages reference exists
  const iframe = await Bun.file(join(outDir, 'iframe.html')).text();
  const index = await Bun.file(join(outDir, 'index.html')).text();
  const refs = [...`${iframe}${index}`.matchAll(/(?:href|src)="\.\/([^"]+)"/gu)].map((m) => m[1]);
  expect(refs.length).toBeGreaterThanOrEqual(4);
  refs.forEach((ref) => {
    expect(res.files).toContain(ref ?? '');
  });
  // the preview's own styles and the CSS it imports are one bundled stylesheet,
  // with the CSS of the lazily loaded stories, which is not downloaded a second time
  expect(iframe).toMatch(/<script type="module" crossorigin src="\.\/assets\/iframe-\w+\.js">/u);
  expect(iframe).toMatch(/href="\.\/assets\/iframe-\w+\.css"/u);
  const sheets = res.files.filter((f) => f.endsWith('.css') && !f.includes('/manager-'));
  expect(sheets).toHaveLength(1);
  expect(sheets[0]).toMatch(/^assets\/iframe-\w+\.css$/u);
  const css = await Bun.file(join(outDir, sheets[0] ?? '')).text();
  expect(css.includes('.acme-btn{')).toBe(true);
  expect(iframe).not.toContain('<style>');
  expect(index).toMatch(/<link rel="stylesheet" href="\.\/assets\/manager-\w+\.css">/u);
  expect(index).toMatch(/<script type="module" src="\.\/assets\/manager-\w+\.js" onerror="/u);
  // the docgen of Button (props, doc comments, enum values, defaults) ships with its stories
  const chunks = await Promise.all(
    res.files.filter((f) => f.endsWith('.js')).map((f) => Bun.file(join(outDir, f)).text()),
  );
  const chunk = chunks.find((c) => c.includes('{displayName:"Button"')) ?? '';
  expect(chunk).toContain('{displayName:"Button"');
  expect(chunk).toContain('description:"Visual style of the button"');
  expect(chunk).toContain(`raw:'"small" | "medium" | "large"'`);
  expect(chunk).toContain(`defaultValue:{value:"'medium'"}`);
  // axe-core is the package's own minified file, copied as it is and read for the first check only:
  // its address is next to the script that asks for it, wherever the catalog is hosted
  const axe = res.files.find((f) => /^assets\/axe\.min-\w+\.js$/u.test(f)) ?? '';
  const shipped = join(import.meta.dir, '../../node_modules/axe-core/axe.min.js');
  expect(await Bun.file(join(outDir, axe)).text()).toBe(await Bun.file(shipped).text());
  const asked = `new URL("./${axe.slice('assets/'.length)}",import.meta.url).href`;
  expect(chunks.filter((c) => c.includes(asked))).toHaveLength(1);
  expect(iframe).not.toContain(axe);
});

test('a rebuild of unchanged sources gives the same file names', async () => {
  const again = join(outDir, 'again');
  const cwd = join(import.meta.dir, '../../examples/vanilla');
  const a = await buildStatic({ cwd, outDir: again, quiet: true });
  // not quiet: also prints the summary line
  const b = await buildStatic({ cwd, outDir: again });
  expect(b.files).toEqual(a.files);
});

test('previewHead is added to iframe.html as written, not bundled', async () => {
  const root = join(tmpdir(), `soroe-head-${process.pid}`);
  try {
    await Bun.write(
      join(root, 'src/Hello.stories.ts'),
      "export default { title: 'Hello' };\nexport const World = { render: () => '<p>hi</p>' };\n",
    );
    await Bun.write(join(root, 'public/fonts.css'), 'p { color: red }');
    // a root-relative URL to a staticDirs file can't be resolved by the bundler
    const head = '<link rel="stylesheet" href="/fonts.css"><script>window.__head = 1</script>';
    const res = await buildStatic({
      cwd: root,
      renderer: 'vanilla',
      staticDirs: ['public'],
      previewHead: head,
      quiet: true,
    });
    expect(await Bun.file(join(res.outDir, 'fonts.css')).exists()).toBe(true);
    const iframe = await Bun.file(join(res.outDir, 'iframe.html')).text();
    // last in <head>, after the catalog's own styles, so it can override them
    expect(iframe).toContain(`${head}</head>`);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('serveDir serves files and refuses paths outside the root', async () => {
  const root = join(tmpdir(), `soroe-serve-${process.pid}`);
  await Bun.write(join(root, 'index.html'), '<h1>ok</h1>');
  await Bun.write(join(root, 'assets/app-0123abcd.js'), 'export {};');
  const server = serveDir(root, { port: 0, hostname: '127.0.0.1' });
  try {
    const url = serverUrl(server);
    const [page, asset, missing, outside] = await Promise.all([
      fetch(url),
      fetch(`${url}assets/app-0123abcd.js`),
      fetch(`${url}missing.js`),
      fetch(`${url}..%2Fetc%2Fpasswd`),
    ]);
    expect(await page.text()).toBe('<h1>ok</h1>');
    expect(page.headers.get('cache-control')).toBe('no-cache');
    // hashed assets never change under the same URL
    expect(asset.headers.get('cache-control')).toBe('public, max-age=31536000, immutable');
    expect(missing.status).toBe(404);
    expect(outside.status).toBe(403);
  } finally {
    await server.stop(true);
    await rm(root, { recursive: true, force: true });
  }
});

test('bunfig.toml plugins are used by the static build (Tailwind CSS v4)', async () => {
  const cwd = join(import.meta.dir, '../../examples/tailwind');
  const tailwindOut = join(outDir, 'tailwind');
  const res = await buildStatic({ cwd, outDir: tailwindOut, quiet: true });
  const css = await Promise.all(
    res.files.filter((f) => f.endsWith('.css')).map((f) => Bun.file(join(tailwindOut, f)).text()),
  );
  const all = css.join('\n');
  // utilities used in stories, the theme added with @theme and classes written in MDX
  expect(all).toContain('.bg-brand-500');
  expect(all).toContain('--color-brand-500');
  expect(all).toContain('.bg-brand-50');
  // nothing is left for the browser to process
  expect(all).not.toContain('@import "tailwindcss"');
});

test('built-in renderers are bundled from the project, so react resolves to its copy', async () => {
  const root = join(import.meta.dir, '../../examples/react');
  const copy = join(root, 'node_modules/.cache/soroe/renderers/react.tsx');
  const { writePreviewEntry } = await import('../../src/server/build/builder');
  const { loadConfig } = await import('../../src/server/config/config');
  const entry = await writePreviewEntry(await loadConfig(root), []);
  expect(await Bun.file(entry).text()).toContain(copy);
  const code = await Bun.file(copy).text();
  expect(code).toContain("from 'react-dom/client'");
  expect(code).not.toMatch(/from '\.\.?\//u);
});

test('dropRepeatedCss drops only the sheets whose every source is in the sheets of the page', async () => {
  const { dropRepeatedCss } = await import('../../src/server/build/iframe');
  const sheets = {
    'assets/iframe-1.css': ['base.css', 'button.css'],
    'assets/Button.stories-1.css': ['button.css'],
    'assets/Half.stories-1.css': ['button.css', 'half.css'],
    'assets/Unknown.stories-1.css': [],
  };
  const outputs = Object.fromEntries(
    Object.entries(sheets).map(([path, inputs]) => [
      `./${path}`,
      { inputs: Object.fromEntries(inputs.map((i) => [i, {}])) },
    ]),
  );
  const page = '<link rel="stylesheet" href="./assets/iframe-1.css">';
  const left = (html: string, metafile: unknown): string[] => {
    const files = new Map(
      [...Object.keys(sheets), 'assets/logo.svg'].map((path) => [path, new Blob([''])]),
    );
    dropRepeatedCss(html, files, metafile);
    return [...files.keys()];
  };
  const all = [...Object.keys(sheets), 'assets/logo.svg'];
  expect(left(page, { outputs })).toEqual(all.filter((f) => !f.includes('Button')));
  expect(left('<p>', { outputs })).toEqual(all);
  expect(left(page, undefined)).toEqual(all);
});

test('finishIframeHtml links story CSS, preloads static imports and appends previewHead', async () => {
  const { finishIframeHtml } = await import('../../src/server/build/iframe');
  const html =
    '<head><link rel="stylesheet" crossorigin href="./assets/iframe-a.css"><script type="module" crossorigin src="./assets/iframe-b.js"></script></head>';
  const files = new Map<string, Blob>([
    ['assets/iframe-a.css', new Blob([''])],
    ['assets/iframe-b.js', new Blob([''])],
    ['assets/Card.stories-c.css', new Blob([''])],
    ['assets/shared-d.js', new Blob([''])],
  ]);
  const metafile = {
    outputs: {
      './assets/iframe-b.js': {
        imports: [
          { path: './assets/shared-d.js', kind: 'import-statement' },
          { path: './assets/Card.stories-e.js', kind: 'dynamic-import' },
        ],
      },
    },
  };
  const out = finishIframeHtml(html, files, metafile, '<meta name="x">');
  expect(out).toBe(
    `${html.slice(0, -7)}<link rel="stylesheet" crossorigin href="./assets/Card.stories-c.css">
<link rel="modulepreload" crossorigin href="./assets/shared-d.js">
<meta name="x"></head>`,
  );
  // story stylesheets come out in the same order however Bun listed them
  const css = (names: string[]) => new Map(names.map((n): [string, Blob] => [n, new Blob([''])]));
  const links = (page: string) =>
    [...page.matchAll(/href="\.\/(assets\/[^"]+\.css)"/gu)].map((m) => m[1]);
  const order = ['assets/b.stories-1.css', 'assets/a.stories-2.css'];
  expect(links(finishIframeHtml('<head></head>', css(order), undefined, ''))).toEqual(
    links(finishIframeHtml('<head></head>', css(order.toReversed()), undefined, '')),
  );
  // nothing to add, no metafile
  expect(finishIframeHtml(html, new Map(), undefined, '')).toBe(html);
  expect(() => finishIframeHtml('<p>', new Map(), undefined, '')).toThrow('</head>');
});

test('staticImports ignores malformed metafiles', async () => {
  const { staticImports } = await import('../../src/server/build/iframe');
  const html = '<script src="./a.js"></script>';
  expect(staticImports({}, html)).toEqual([]);
  expect(staticImports({ outputs: { './a.js': 1 } }, html)).toEqual([]);
  expect(staticImports({ outputs: { './a.js': {} } }, html)).toEqual([]);
  expect(
    staticImports({ outputs: { './a.js': { imports: [1, { kind: 'import-statement' }] } } }, html),
  ).toEqual([]);
});

test('bundler errors and bad plugins surface as a BuildError with the location', async () => {
  const { BuildError } = await import('../../src/compile/bundler/buildError');
  const root = join(tmpdir(), `soroe-broken-${process.pid}`);
  try {
    await Bun.write(
      join(root, 'src/Broken.stories.ts'),
      "import missing from './missing';\nexport default { title: 'Broken' };\nexport const A = { render: () => missing };\n",
    );
    const err: unknown = await buildStatic({ cwd: root, renderer: 'vanilla', quiet: true }).catch(
      (error: unknown) => error,
    );
    expect(err).toBeInstanceOf(BuildError);
    expect(String(err)).toContain('Broken.stories.ts:1:');

    await Bun.write(join(root, 'plugin.ts'), 'export default { name: 42 };');
    await Bun.write(join(root, 'bunfig.toml'), '[serve.static]\nplugins = ["./plugin.ts"]\n');
    await Bun.write(join(root, 'src/Broken.stories.ts'), "export default { title: 'Ok' };\n");
    const bad: unknown = await buildStatic({ cwd: root, renderer: 'vanilla', quiet: true }).catch(
      (error: unknown) => error,
    );
    expect(String(bad)).toContain('must default-export { name, setup }');
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('the dev page writes previewHead from the browser, so Bun never tries to bundle it', async () => {
  const { devPreviewHead } = await import('../../src/server/build/iframe');
  expect(devPreviewHead('')).toBe('');
  const head = '<link rel="stylesheet" href="/fonts.css"><script>window.x = "</script>"</script>';
  const tag = devPreviewHead(head);
  // one inline script and nothing that could close it early
  expect(tag.match(/<\/?script/gu)).toEqual(['<script', '</script']);
  const literal = tag.slice('<script>document.write('.length, -')</script>'.length);
  expect(JSON.parse(literal)).toBe(head);
});

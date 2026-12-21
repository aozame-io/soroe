import { afterAll, expect, test } from 'bun:test';
import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { serveDir, serverUrl } from '../src/serveStatic';
import { buildStatic } from '../src/static';
import { entryIds, readJson } from './helpers';

const outDir = join(tmpdir(), `wc-build-${process.pid}`);
afterAll(() => rm(outDir, { recursive: true, force: true }));

test('static build produces a self-contained catalog', async () => {
  const res = await buildStatic({
    cwd: join(import.meta.dir, '../examples/react'),
    outDir,
    quiet: true,
  });
  expect(res.files).toContain('index.html');
  expect(res.files).toContain('iframe.html');
  expect(res.files).toContain('preview.js');
  expect(res.files).toContain('manager.js');
  expect(entryIds(await readJson(join(outDir, 'index.json'))).length).toBeGreaterThan(10);
  // story files are code-split into lazy chunks
  expect(res.files.some((f) => f.startsWith('assets/Button.stories'))).toBe(true);
  // component CSS is linked from the preview
  const iframe = await Bun.file(join(outDir, 'iframe.html')).text();
  expect(iframe).toMatch(/<link rel="stylesheet" href="\.\/(preview|assets\/).*\.css">/u);
  // built-in addons are bundled into both halves
  const manager = await Bun.file(join(outDir, 'manager.js')).text();
  expect(manager).toContain('measureEnabled');
  expect(manager).toContain('pseudo-states');
  const preview = await Bun.file(join(outDir, 'preview.js')).text();
  expect(preview).toContain('measureEnabled');
});

test('serveDir serves files and refuses paths outside the root', async () => {
  const root = join(tmpdir(), `wc-serve-${process.pid}`);
  await Bun.write(join(root, 'index.html'), '<h1>ok</h1>');
  const server = serveDir(root, { port: 0, hostname: '127.0.0.1' });
  try {
    const url = serverUrl(server);
    const [page, missing, outside] = await Promise.all([
      fetch(url),
      fetch(`${url}missing.js`),
      fetch(`${url}..%2Fetc%2Fpasswd`),
    ]);
    expect(await page.text()).toBe('<h1>ok</h1>');
    expect(missing.status).toBe(404);
    expect(outside.status).toBe(403);
  } finally {
    await server.stop(true);
    await rm(root, { recursive: true, force: true });
  }
});

test('bunfig.toml plugins are used by the static build (Tailwind CSS v4)', async () => {
  const cwd = join(import.meta.dir, '../examples/tailwind');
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
  const root = join(import.meta.dir, '../examples/react');
  const copy = join(root, 'node_modules/.cache/web-catalog/renderers/react.tsx');
  const { writePreviewEntry } = await import('../src/builder');
  const { loadConfig } = await import('../src/config');
  const entry = await writePreviewEntry(await loadConfig(root), []);
  expect(await Bun.file(entry).text()).toContain(copy);
  const code = await Bun.file(copy).text();
  expect(code).toContain("from 'react-dom/client'");
  expect(code).not.toMatch(/from '\.\.?\//u);
});

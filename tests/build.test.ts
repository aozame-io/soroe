import { afterAll, expect, test } from 'bun:test';
import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { buildStatic } from '../src/static';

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
  const index = await Bun.file(join(outDir, 'index.json')).json();
  expect(Object.keys(index.entries).length).toBeGreaterThan(10);
  // story files are code-split into lazy chunks
  expect(res.files.some((f) => f.startsWith('assets/Button.stories'))).toBe(true);
  // component CSS is linked from the preview
  const iframe = await Bun.file(join(outDir, 'iframe.html')).text();
  expect(iframe).toMatch(/<link rel="stylesheet" href="\.\/(preview|assets\/).*\.css">/);
});

/** `soroe dev` started while one story file cannot be parsed: the others are served, and the file is named. */
import { afterAll, beforeAll, expect, spyOn, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { startDevServer, type DevServer } from '../../src/server/dev/server';
import { entryIds, fetchJson } from '../support/helpers';

let dir: string;
let srv: DevServer;
const errors: string[] = [];

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'soroe-dev-broken-'));
  await Bun.write(
    join(dir, 'src/Good.stories.ts'),
    "export default { title: 'Good' };\nexport const One = { render: () => '<p>good</p>' };\n",
  );
  await Bun.write(
    join(dir, 'src/Bad.stories.ts'),
    "export default { title: 'Bad' };\nexport const Two = { args: { x: };\n",
  );
  const told = spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
    errors.push(args.join(' '));
  });
  srv = await startDevServer({ cwd: dir, renderer: 'vanilla', port: 16_306 });
  told.mockRestore();
});
afterAll(async () => {
  await srv.close();
  await rm(dir, { recursive: true, force: true });
});

test('the server starts and names the file, the line and the column', () => {
  expect(errors.join('\n')).toContain('src/Bad.stories.ts:2:33: Unexpected }');
});

test('the other stories are there, and their bundle is made', async () => {
  expect(entryIds(await fetchJson(`${srv.url}index.json`))).toEqual(['good--one']);
  const page = await fetch(`${srv.url}iframe.html`);
  const script = /<script[^>]+src="(?<src>[^"]+)"/u.exec(await page.text())?.groups?.['src'];
  const bundle = await fetch(new URL(script ?? 'missing', srv.url));
  expect(bundle.status).toBe(200);
  const code = await bundle.text();
  expect(code).toContain('<p>good</p>');
});

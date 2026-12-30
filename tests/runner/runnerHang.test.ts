/** `soroe test` with stories that never end, against a real headless Chrome: only they may fail. */
import { afterAll, beforeAll, expect, spyOn, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { runTests, type TestOptions } from '../../src/server/runner/runner';
import { warmChrome } from '../support/chrome';

warmChrome();

let dir: string;

const STORIES = `
const render = () => '<p>ok</p>';
const forever = () => new Promise(() => {});
export default { title: 'Hang' };
export const Before = { render };
export const Loader = { loaders: [forever], render };
export const Between = { render };
export const Play = { render, play: forever };
export const Busy = { render, play: () => { while (true); } };
export const After = { render };
`;

/** Hangs only when it is drawn again for its second mode. */
const MODES = `
export default { title: 'Modes' };
export const Dark = {
  render: () => '<p>ok</p>',
  play: ({ globals }) => (globals.look === 'dark' ? new Promise(() => {}) : undefined),
  parameters: { visual: { modes: { light: { look: 'light' }, dark: { look: 'dark' } } } },
};
export const Next = { render: () => '<p>next</p>' };
`;

const COVERED = `
import { early, late } from './covered.js';
export default { title: 'Covered' };
export const Early = { render: early };
export const Hang = { render: () => '', play: () => new Promise(() => {}) };
export const Late = { render: late };
`;

const run = (folder: string, more: TestOptions = {}) =>
  runTests({
    cwd: join(dir, folder),
    renderer: 'vanilla',
    timeout: 3000,
    maxWorkers: 1, // all of them on one page
    ...more,
  });

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'soroe-hang-'));
  await Bun.write(join(dir, 'all/src/Hang.stories.js'), STORIES);
  await Bun.write(join(dir, 'modes/src/Modes.stories.js'), MODES);
  await Bun.write(join(dir, 'covered/src/Covered.stories.js'), COVERED);
  await Bun.write(
    join(dir, 'covered/src/covered.js'),
    "export const early = () => 'early';\nexport const late = () => 'late';\n",
  );
  (['log', 'warn', 'error'] as const).forEach((method) => {
    spyOn(console, method).mockImplementation(() => undefined);
  });
});
afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

test('the stories after one that hangs still run', async () => {
  const { results } = await run('all');
  expect(results.map(({ id, error }) => [id, error])).toEqual([
    ['hang--before', undefined],
    ['hang--loader', 'hang--loader timed out after 3000 ms'],
    ['hang--between', undefined],
    ['hang--play', 'hang--play timed out after 3000 ms'],
    ['hang--busy', 'hang--busy timed out after 3000 ms'],
    ['hang--after', undefined],
  ]);
}, 60_000);

test('also when it hangs while its screenshots are taken', async () => {
  const { results, visual } = await run('modes', {
    screenshots: { dir: join(dir, 'shots'), reportDir: join(dir, 'report'), missing: 'write' },
  });
  expect(results.map(({ id, status }) => [id, status])).toEqual([
    ['modes--dark', 'failed'],
    ['modes--next', 'passed'],
  ]);
  expect(visual?.results.map(({ file, status }) => [file, status])).toEqual([
    ['modes--dark.light.png', 'new'],
    ['modes--dark.dark.png', 'error'],
    ['modes--next.png', 'new'],
  ]);
}, 60_000);

test('the coverage has what ran before it and after it', async () => {
  const { coverage } = await run('covered', { coverageDir: join(dir, 'coverage') });
  expect(coverage?.table).toMatch(/covered\.js \| +100\.00 \| +100\.00/u);
}, 60_000);

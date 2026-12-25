/** `soroe test --coverage` against a real headless Chrome, as `tests/runner/runner.test.ts`. */
import { afterAll, beforeAll, expect, spyOn, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { cli } from '../../src/cli';

let dir: string;
const out: string[] = [];

const MATH = `export function add(a, b) {
  return a + b;
}

export function unused(n) {
  if (n > 1) return n * 2;
  return n;
}
`;

const STORIES = `import { add } from './math.js';
export default { title: 'Cov' };
export const Sum = { render: () => '<p>' + String(add(1, 2)) + '</p>' };
`;

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'soroe-coverage-'));
  await Bun.write(join(dir, 'src/math.js'), MATH);
  await Bun.write(join(dir, 'src/Cov.stories.js'), STORIES);
  await Bun.write(
    join(dir, 'soroe.config.ts'),
    `export default { renderer: 'vanilla', addons: [{ name: '@storybook/addon-coverage', options: { istanbul: { include: ['src/**'] } } }] };`,
  );
  (['log', 'warn', 'error'] as const).forEach((method) => {
    spyOn(console, method).mockImplementation((...a: unknown[]) => {
      out.push(a.map(String).join(' '));
    });
  });
});
afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

test('--coverage writes lcov and Istanbul JSON for the files the stories ran', async () => {
  await cli(['test', '--cwd', dir, '--coverage']);
  expect(process.exitCode ?? 0).toBe(0);
  const lcov = await Bun.file(join(dir, 'coverage/storybook/lcov.info')).text();
  // As Vitest's lcov: relative to the project, in the OS's own spelling
  expect(lcov).toContain(`SF:${join('src', 'math.js')}\n`);
  // Stories are left out by default.
  expect(lcov).not.toContain('Cov.stories');
  expect(lcov).toContain('FNDA:1,add');
  expect(lcov).toContain('FNDA:0,unused');
  expect(lcov).toContain('DA:2,1');
  expect(lcov).toContain('DA:6,0');
  const json: unknown = await Bun.file(
    join(dir, 'coverage/storybook/coverage-storybook.json'),
  ).json();
  expect(Object.keys(json as object)).toEqual([join(dir, 'src/math.js')]);
  const printed = out.join('\n');
  expect(printed).toContain('src/math.js');
  expect(printed).toContain('coverage written to coverage/storybook');
}, 60_000);

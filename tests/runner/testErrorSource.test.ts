/**
 * What a failing test says besides its message: the lines of the project's files, and what the
 * stories wrote to the console. In a real headless Chrome, as in tests/tools/testRunTool.test.ts.
 */
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { mkdir, mkdtemp, realpath, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { errorSource } from '../../src/server/runner/errorSource';
import { runTests, type TestSummary } from '../../src/server/runner/runner';
import { runTools } from '../../src/server/tools/cli';

const work = await realpath(await mkdtemp(join(tmpdir(), 'soroe-error-source-')));
const root = join(work, 'app');
// Bun names the sources by their real path: a project reached through a link has to say the same
const linkedRoot = join(work, 'link', 'app');
afterAll(() => rm(work, { recursive: true, force: true }));

const FILES = {
  'app/soroe.config.js':
    "export default { renderer: 'vanilla', stories: ['src/**/*.stories.js'] };",
  'app/src/logo.svg': '<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4" />',
  'app/src/card.js': `import logo from './logo.svg';

export const picture = () => '<img alt="" src="' + logo + '">';

export function card(user) {
  return picture() + user.name.toUpperCase();
}

export function button() {
  const el = document.createElement('button');
  el.textContent = 'Go';
  el.addEventListener('click', () => {
    throw new Error('the handler broke');
  });
  return el;
}
`,
  // another package of the workspace
  'ui/label.js': "export const label = () => {\n  throw new TypeError('no label');\n};\n",
  'app/src/Card.stories.js': `import { expect } from '@soroe/soroe/test';
import { label } from '../../ui/label.js';
import { button, card } from './card';

export default { title: 'Card' };
export const NoUser = { render: () => card(undefined) };
export const Workspace = { render: () => '<p>' + label() + '</p>' };
export const Handler = {
  render: () => button(),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button'));
  },
};
export const Assertion = {
  render: () => '<p>one</p>',
  play: async ({ canvas }) => {
    await expect(canvas.getByText('one')).toHaveTextContent('two');
  },
};
export const Writes = {
  render: () => {
    console.warn('careful with %s', 'this');
    console.warn('careful with %s', 'this');
    console.error(new Error('logged'));
    console.log('not shown');
    return '<p>ok</p>';
  },
};
export const WritesToo = {
  render: () => {
    console.warn('careful with this');
    if (process.env.NODE_ENV === 'development') console.warn('only in development');
    return '<p>ok</p>';
  },
};
`,
};

let production: TestSummary;
let printed = '';
beforeAll(async () => {
  await Promise.all(Object.entries(FILES).map(([f, text]) => Bun.write(join(work, f), text)));
  await mkdir(join(root, 'node_modules/@soroe'), { recursive: true });
  await symlink(join(import.meta.dir, '../..'), join(root, 'node_modules/@soroe/soroe'));
  await symlink(work, join(work, 'link'));
  production = await runTests({ cwd: root, quiet: true });
  const output = join(work, 'out.txt');
  const args = ['test', 'run', '--files', 'src/Card', '--cwd', linkedRoot, '-o', output];
  expect(await runTools(args)).toBe(1);
  printed = await Bun.file(output).text();
}, 60_000);

const line = (file: keyof typeof FILES, text: string): number =>
  FILES[file].split('\n').findIndex((l) => l.includes(text)) + 1;
const CARD = `at src/card.js:${String(line('app/src/card.js', 'user.name'))}`;
const LABEL = `at ../ui/label.js:${String(line('ui/label.js', 'throw'))}`;
const HANDLER = `at src/card.js:${String(line('app/src/card.js', 'throw'))}`;
const ASSERTION = `at src/Card.stories.js:${String(line('app/src/Card.stories.js', "'two'"))}`;

test('soroe test: the lines of the project, from the minified build', () => {
  const stack = (id: string): string | undefined =>
    production.results.find((r) => r.id === id)?.stack;
  expect(stack('card--no-user')).toStartWith(`${CARD}\nat src/Card.stories.js:`);
  expect(stack('card--workspace')).toStartWith(LABEL);
  expect(stack('card--assertion')).toBe(ASSERTION);
  // the message quotes it already
  expect(stack('card--handler')).toBeUndefined();
  const handler = production.results.find((r) => r.id === 'card--handler');
  expect(handler?.error).toContain(`Error: the handler broke\n    ${HANDLER}`);
  expect(handler?.error).not.toContain('http://');
});

test('test run, in a project behind a link: the same, after the message of each failing story', () => {
  expect(printed).toContain(`(reading 'name')\n\n${CARD}\n`);
  expect(printed).toContain(`no label\n\n${LABEL}\n`);
  expect(printed).toContain(HANDLER);
  expect(printed).toContain(ASSERTION);
});

test('test run: warnings and errors on the console, each once with its stories', () => {
  const logged = line('app/src/Card.stories.js', 'logged');
  expect(printed).toContain(
    `## Console Output

- **warning** in card--writes, card--writes-too:
  careful with this
- **error** in card--writes:
  Error: logged
      at src/Card.stories.js:${String(logged)}
- **warning** in card--writes-too:
  only in development
`,
  );
  expect(printed).not.toContain('not shown');
  expect(printed).toContain('Console output does not fail a story');
  // `soroe test` runs what a build publishes
  const written = production.results.find((r) => r.id === 'card--writes-too')?.console;
  expect(written).toEqual([{ level: 'warning', text: 'careful with this' }]);
});

test('scripts that are not of the build, or have no map, are left out', async () => {
  const dir = join(work, 'built');
  await Bun.write(join(dir, 'a.js'), 'boom()');
  await Bun.write(join(dir, 'b.js'), 'boom()');
  await Bun.write(join(dir, 'b.js.map'), '{}');
  const source = errorSource(dir, root);
  const at = (script: string): string => `    at f (http://127.0.0.1:1/${script}:1:1)`;
  const text = ['Error: x', at('a.js'), at('b.js'), at('gone.js')].join('\n');
  expect(await source.frames(text)).toBeUndefined();
  expect(await source.message(text)).toBe('Error: x');
  expect(await source.message('see http://127.0.0.1:1/a.js:1:1')).toBe('see a.js');
  expect(await source.message('nothing to look at')).toBe('nothing to look at');
});

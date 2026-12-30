import { afterAll, expect, test } from 'bun:test';
import { mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { directImports } from '../../src/compile/plugins/barrelImports';

const dir = await realpath(await mkdtemp(join(tmpdir(), 'soroe-barrel-')));
afterAll(async () => rm(dir, { recursive: true, force: true }));

/** A package `name` in `dir`; its answers are kept by file, so each test has its own package. */
async function pkg(name: string, files: Record<string, string>, sideEffects: unknown = false) {
  const root = join(dir, name);
  const all = { 'package.json': JSON.stringify({ name, sideEffects }), ...files };
  await Promise.all(Object.entries(all).map(async ([f, text]) => Bun.write(join(root, f), text)));
  return {
    file: (f: string): string => JSON.stringify(join(root, f)),
    run: (code: string): string =>
      directImports(code, (spec) => (spec === name ? join(root, 'index.js') : undefined)),
  };
}

test('an icon is imported from its own file, through an index of indexes', async () => {
  const icons = await pkg('icons', {
    'index.js': `/** @license */
export * as icons from './icons/index.js';
export * from './icons/index.js';
export * from './aliases';
export { default as Icon } from './Icon.svelte';
`,
    // a folder inside the package may have a package.json without a name
    'icons/package.json': '{ "type": "module" }',
    'icons/index.js': `export { default as Check } from './check.svelte'; // one
export { default as X } from './x.svelte';`,
    'icons/check.svelte': '<i />',
    'icons/x.svelte': '<i />',
    'aliases.js':
      "export { default as CheckIcon, default as LucideCheck } from './icons/check.svelte'",
    'Icon.svelte': '<i />',
  });
  expect(
    icons.run(`import * as $ from 'svelte/internal/client';
import { Check, X as Close } from 'icons';
import { CheckIcon, Icon, icons } from "icons";
const text = 1;`),
  ).toBe(`import * as $ from 'svelte/internal/client';
import { default as Check } from ${icons.file('icons/check.svelte')}; import { default as Close } from ${icons.file('icons/x.svelte')};
import { default as CheckIcon } from ${icons.file('icons/check.svelte')}; import { default as Icon } from ${icons.file('Icon.svelte')}; import * as icons from ${icons.file('icons/index.js')};
const text = 1;`);
});

test('names of plain modules are found among several `export *`', async () => {
  const lib = await pkg('lib', {
    'index.js': "export * from './a.js';\nexport * from './b.js';",
    'a.js': 'export const a = 1;',
    'b.js': 'const b = 2; export { b as bee };',
  });
  expect(lib.run("import { bee, a } from 'lib';")).toBe(
    `\nimport { bee as bee } from ${lib.file('b.js')}; import { a as a } from ${lib.file('a.js')};`,
  );
});

const LEFT_ALONE = {
  'the package has side effects': { sideEffects: true },
  'only some files have side effects': { sideEffects: ['*.css'] },
  'the index does something itself': { index: "export { a } from './a.js';\nconsole.log(1);" },
  'the index imports from another package': { index: "export { a } from 'other';" },
  'the name is not there': { index: "export { b } from './a.js';" },
  'two files have the name': { index: "export * from './a.js';\nexport * from './b.js';" },
};
Object.entries<{
  index?: string;
  sideEffects?: unknown;
}>(LEFT_ALONE).forEach(([why, { index, sideEffects = false }]) => {
  test(`left alone: ${why}`, async () => {
    const name = why.replaceAll(' ', '-');
    const lib = await pkg(
      name,
      {
        'index.js': index ?? "export { a } from './a.js';",
        'a.js': 'export const a = 1;',
        'b.js': 'export const a = 2;',
      },
      sideEffects,
    );
    const code = `import { a } from '${name}';`;
    expect(lib.run(code)).toBe(code);
  });
});

test('only the imports a module starts with are touched', async () => {
  const lib = await pkg('top', {
    'index.js': "export { a } from './a.js';",
    'a.js': 'export const a = 1;',
  });
  const code = `import def, { a as x } from 'top';
import * as all from 'top';
import { a as y } from './top';
const shown = \`
import { a } from 'top';
\`;`;
  expect(lib.run(code)).toBe(code);
});

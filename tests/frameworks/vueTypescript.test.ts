import { expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { compileSfc } from '../../src/compile/plugins/vue';

const plugin = join(import.meta.dir, '../../src/compile/plugins/vue.ts');

// In a process of its own: the compiler keeps the first typescript that it is given.
test("the project's typescript is loaded for types of packages, not for the project's own", async () => {
  const dir = await mkdtemp(join(tmpdir(), 'soroe-vue-ts-'));
  const sfc = (from: string): string =>
    `<script setup lang="ts">\nimport type { Props } from '${from}';\ndefineProps<Props>();\n</script>\n<template><b>{{ label }}</b></template>\n`;
  const files = {
    'node_modules/typescript/package.json': '{ "name": "typescript", "main": "index.js" }',
    'node_modules/typescript/index.js': "throw new Error('typescript was loaded');",
    'props.ts': 'export interface Props { label: string }\n',
    'Own.vue': sfc('./props'),
    'Package.vue': sfc('@acme/types'),
    'run.ts': `import { compileSfc } from ${JSON.stringify(plugin)};
const compile = (file: string) =>
  compileSfc(import.meta.dir + '/' + file).then(({ code }) => /\\blabel: \\{ type:/u.test(code), String);
console.log(await compile('Own.vue'));
console.log(await compile('Package.vue'));`,
  };
  await Promise.all(Object.entries(files).map(([f, text]) => Bun.write(join(dir, f), text)));
  const out = await Bun.$`${process.execPath} ${join(dir, 'run.ts')}`.text();
  const [own, ofPackage] = out.split('\n');
  await rm(dir, { recursive: true, force: true });
  expect(own).toBe('true');
  expect(ofPackage).toContain('typescript was loaded');
});

/** A project whose `typescript` is this code, with a component that reads a package's type. The real ones: tests/repo/vueTypes.ts */
async function projectWith(typescript: string): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'soroe-vue-api-'));
  const files = {
    'node_modules/typescript/package.json': '{ "name": "typescript", "main": "index.cjs" }',
    'node_modules/typescript/index.cjs': `module.exports = ${typescript};`,
    'Package.vue': `<script setup lang="ts">\nimport type { Props } from '@acme/types';\ndefineProps<Props>();\n</script>\n<template><b>{{ label }}</b></template>\n`,
    'run.ts': `import { compileSfc } from ${JSON.stringify(plugin)};
console.log(await compileSfc(import.meta.dir + '/Package.vue').then(({ code }) => code, String));`,
  };
  await Promise.all(Object.entries(files).map(([f, text]) => Bun.write(join(dir, f), text)));
  return dir;
}

test('a typescript with the API (6) is asked for the types of packages', async () => {
  const dir = await projectWith(
    "{ findConfigFile: () => { throw new Error('the API was asked'); }, sys: {} }",
  );
  await expect(compileSfc(join(dir, 'Package.vue'))).rejects.toThrow('the API was asked');
  await rm(dir, { recursive: true, force: true });
});

test('without the API (7) the error says what to install', async () => {
  const dir = await projectWith("{ version: '7.1.2' }");
  const out = await Bun.$`${process.execPath} ${join(dir, 'run.ts')}`.text();
  await rm(dir, { recursive: true, force: true });
  expect(out).toContain('TypeScript 7 has no API');
  expect(out).toContain('typescript@npm:@typescript/typescript6');
});

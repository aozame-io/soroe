/**
 * Vue の `defineProps<T>()` が、パッケージの型を、使う側の `typescript` で読めるかを確かめる（tests/checks/types.ts から起こす）。
 * 6 なら読める。7 には型を探す API が無いので、何を入れればよいかを言う。
 */
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { Compiler } from './compilers';

const plugin = join(import.meta.dir, '../../src/compile/plugins/vue.ts');

/** props の型を `from` から読む部品を、この `typescript` のあるプロジェクトで変換する */
async function compiled(
  { dir: typescript }: Compiler,
  type: string,
  from: string,
): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'soroe-vue-types-'));
  const files = {
    'node_modules/typescript/package.json': '{ "name": "typescript", "main": "index.cjs" }',
    'node_modules/typescript/index.cjs': `module.exports = require(${JSON.stringify(Bun.resolveSync('typescript', typescript))});`,
    'node_modules/@acme/types/package.json': '{ "name": "@acme/types", "types": "index.d.ts" }',
    'node_modules/@acme/types/index.d.ts':
      'export interface TriggerProps { value: string; disabled?: boolean }\n',
    'tsconfig.json': '{ "compilerOptions": { "module": "preserve", "strict": true } }',
    'base.ts':
      "import type { TriggerProps } from '@acme/types';\nexport interface Polymorphic { asChild?: boolean }\nexport interface Props extends TriggerProps, Polymorphic { label: string }\n",
    'Tab.vue': `<script setup lang="ts">\nimport type { ${type} } from '${from}';\ndefineProps<${type}>();\n</script>\n<template><button>{{ value }}</button></template>\n`,
    'run.ts': `import { compileSfc } from ${JSON.stringify(plugin)};
console.log(await compileSfc(import.meta.dir + '/Tab.vue').then(({ code }) => code, String));`,
  };
  await Promise.all(Object.entries(files).map(([path, text]) => Bun.write(join(dir, path), text)));
  // 変換するものは、最初に渡された typescript を持ち続けるので、版ごとに別のプロセスで動かす
  const out = await Bun.$`${process.execPath} ${join(dir, 'run.ts')}`.text();
  await rm(dir, { recursive: true, force: true });
  return out;
}

/** 1 つの版の typescript で確かめる。だめな所を返す（無ければ空） */
export async function vueProblems(compiler: Compiler): Promise<string[]> {
  const isSeven = compiler.label === 'tsc 7';
  // 6: 別のファイルの型が継いでいる、パッケージの型まで
  const out = await (isSeven
    ? compiled(compiler, 'TriggerProps', '@acme/types')
    : compiled(compiler, 'Props', './base.ts'));
  const wanted = isSeven
    ? ['TypeScript 7 has no API', 'typescript@npm:@typescript/typescript6']
    : ['label', 'value', 'disabled', 'asChild'].map((prop) => `${prop}: { type:`);
  return wanted
    .filter((text) => !out.includes(text))
    .map((text) => `「${text}」が出ていない\n${out}`);
}

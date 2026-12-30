/** `async` functions of a project with zone.js, with a stand-in for the project's TypeScript. */
import { afterAll, expect, test } from 'bun:test';
import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { lowerAsync } from '../../src/compile/angular/zoneAsync';
import angularPlugin from '../../src/compile/plugins/angular';

const base = join(tmpdir(), `soroe-zone-async-${crypto.randomUUID()}`);
afterAll(() => rm(base, { recursive: true, force: true }));

/** Says with which settings it was asked, and marks what it rewrote. */
const TYPESCRIPT = `exports.transpileModule = (code, { compilerOptions: o }) => ({
  outputText: '/*! ' + [o.target, o.module, o.verbatimModuleSyntax] + ' */' + code.replace('async ', ''),
});`;

async function project(name: string, polyfills: string[], typescript?: string): Promise<string> {
  const root = join(base, name);
  const files = {
    'angular.json': JSON.stringify({
      projects: {
        app: { projectType: 'application', architect: { build: { options: { polyfills } } } },
      },
    }),
    'src/save.ts': `export const save = async (n: number) => n;\n`,
    'src/polyfills.ts': `import 'zone.js';\n`,
    ...(typescript === undefined
      ? {}
      : {
          'node_modules/typescript/package.json': '{"name":"typescript","main":"index.js"}',
          'node_modules/typescript/index.js': typescript,
        }),
  };
  await Promise.all(Object.entries(files).map(([file, text]) => Bun.write(join(root, file), text)));
  return root;
}

async function built(root: string): Promise<string> {
  const { outputs } = await Bun.build({
    entrypoints: [join(root, 'src/save.ts')],
    root,
    plugins: [angularPlugin],
  });
  return (await outputs[0]?.text()) ?? '';
}

test('with zone.js, the TypeScript of the project rewrites async functions', async () => {
  const roots = await Promise.all([
    project('zone', ['zone.js'], TYPESCRIPT),
    project('file', ['src/polyfills.ts'], TYPESCRIPT),
  ]);
  const codes = await Promise.all(roots.map((root) => built(root)));
  codes.forEach((code) => {
    // ES2016, ES modules, and no import dropped
    expect(code).toContain('/*! 3,99,true */');
    expect(code).not.toContain('async (n)');
  });
});

test('without zone.js, async functions stay as they are', async () => {
  expect(await built(await project('none', [], TYPESCRIPT))).toContain('async (n)');
});

test('a script without async, or a project without a TypeScript that can, changes nothing', async () => {
  const lower = await lowerAsync(await project('sync', ['zone.js'], TYPESCRIPT));
  expect(lower('const a = 1;')).toBe('const a = 1;');
  const newer = await lowerAsync(await project('native', ['zone.js'], 'exports.version = "7";'));
  expect(newer('async () => 1')).toBe('async () => 1');
});

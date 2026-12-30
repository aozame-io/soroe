/** `soroe init` names in package.json what the framework's preset needs and the project lacks. */
import { afterAll, expect, spyOn, test } from 'bun:test';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { init } from '../../src/server/cli/init';
import { installCommand } from '../../src/server/cli/initProject';

const made: string[] = [];
const out: string[] = [];
spyOn(console, 'log').mockImplementation((...args: unknown[]) => {
  out.push(args.join(' '));
});

afterAll(async () => {
  await Promise.all(made.map(async (dir) => rm(dir, { recursive: true, force: true })));
});

async function project(pkg: string): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'soroe-init-'));
  made.push(dir);
  await Bun.write(join(dir, 'package.json'), pkg);
  return dir;
}

test('an Astro project without the compiler gets it as a devDependency, and is told to install', async () => {
  // Astro 7 compiles with @astrojs/compiler-rs and no longer brings @astrojs/compiler
  const dir = await project('{\n\t"name": "site",\n\t"dependencies": { "astro": "^7.0.0" }\n}\n');
  out.length = 0;
  await init(dir);
  const text = await Bun.file(join(dir, 'package.json')).text();
  expect(JSON.parse(text)).toEqual({
    name: 'site',
    dependencies: { astro: '^7.0.0' },
    devDependencies: { '@astrojs/compiler': '^4.0.0' },
  });
  // the file keeps its own indentation
  expect(text).toStartWith('{\n\t"name": "site",');
  expect(out.join('\n')).toContain('added @astrojs/compiler to devDependencies of package.json');
  expect(out.join('\n')).toContain('bun install');
});

test('a project that has the compiler keeps its package.json', async () => {
  const named = '{ "dependencies": { "astro": "*", "@astrojs/compiler": "^4.1.0" } }';
  const dir = await project(named);
  await init(dir);
  expect(await Bun.file(join(dir, 'package.json')).text()).toBe(named);

  // installed by an older Astro, without being named
  const brought = '{ "dependencies": { "astro": "^5.0.0" } }';
  const other = await project(brought);
  await mkdir(join(other, 'node_modules/@astrojs/compiler'), { recursive: true });
  await Bun.write(
    join(other, 'node_modules/@astrojs/compiler/package.json'),
    '{ "name": "@astrojs/compiler", "version": "4.0.0" }',
  );
  await init(other);
  expect(await Bun.file(join(other, 'package.json')).text()).toBe(brought);
});

test('the install command is that of the package manager that ran init', () => {
  expect(installCommand('pnpm/10.1.0 npm/? node/v24.0.0 linux x64')).toBe('pnpm install');
  expect(installCommand('yarn/4.5.0 npm/? node/v24.0.0')).toBe('yarn install');
  expect(installCommand('npm/11.0.0 node/v24.0.0')).toBe('npm install');
  expect(installCommand('bun/1.5.0')).toBe('bun install');
  expect(installCommand()).toBe('bun install');
});

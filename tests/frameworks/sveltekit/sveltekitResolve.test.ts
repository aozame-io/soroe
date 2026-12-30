import { afterEach, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';

import { kitConfig } from '../../../src/compile/frameworks/sveltekit/kitConfig';
import { explicitEnvModule } from '../../../src/compile/frameworks/sveltekit/publicEnv';
import { publicEnvModule } from '../../../src/compile/frameworks/sveltekit/readEnv';
import { buildStatic } from '../../../src/server/build/static';
import { loadConfig } from '../../../src/server/config/config';

const examples = join(import.meta.dir, '../../../examples');

test("kit.alias in SvelteKit's `'dir/*'` form, and packages that export only the `svelte` condition", async () => {
  const dir = await mkdtemp(join(examples, 'sveltekit/.tmp-'));
  try {
    await Bun.write(
      join(dir, 'svelte.config.js'),
      "export default { kit: { alias: { 'styles/*': 'src/styles/*' } } };\n",
    );
    await Bun.write(
      join(dir, 'src/styles/tokens.ts'),
      "export const tone = 'from-styles-alias';\n",
    );
    // Like @zag-js/svelte: no `default`, `import` or `browser` condition at all
    await Bun.write(
      join(dir, 'node_modules/svelte-only/package.json'),
      JSON.stringify({
        name: 'svelte-only',
        exports: { '.': { types: './x.d.ts', svelte: './src/index.js' } },
      }),
    );
    await Bun.write(
      join(dir, 'node_modules/svelte-only/src/index.js'),
      "export const lib = 'from-svelte-condition';\n",
    );
    await Bun.write(
      join(dir, 'src/A.stories.ts'),
      "import { tone } from 'styles/tokens.ts';\nimport { lib } from 'svelte-only';\nexport default { title: 'A', render: () => tone + lib };\nexport const B = {};\n",
    );
    await Bun.write(
      join(dir, 'bunfig.toml'),
      '[serve.static]\nplugins = ["../../../src/compile/frameworks/sveltekit/plugin.ts"]\n',
    );
    await Bun.write(join(dir, 'soroe.config.ts'), "export default { renderer: 'svelte' };\n");
    const outDir = join(dir, 'out');
    const res = await buildStatic({ cwd: dir, outDir, quiet: true });
    const js = await Promise.all(
      res.files.filter((f) => f.endsWith('.js')).map(async (f) => Bun.file(join(outDir, f)).text()),
    );
    expect(js.join('\n')).toContain('from-styles-alias');
    expect(js.join('\n')).toContain('from-svelte-condition');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

const dirs: string[] = [];
async function project(files: Record<string, string>): Promise<string> {
  const dir = await mkdtemp(join(examples, 'sveltekit/.tmp-'));
  dirs.push(dir);
  const all = {
    'bunfig.toml':
      '[serve.static]\nplugins = ["../../../src/compile/frameworks/sveltekit/plugin.ts"]\n',
    'soroe.config.ts':
      "import { sveltekit } from '../../../src/compile/frameworks/sveltekit';\nexport default sveltekit();\n",
    ...files,
  };
  await Promise.all(Object.entries(all).map(([name, text]) => Bun.write(join(dir, name), text)));
  return dir;
}
afterEach(async () => {
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

const story = (code: string): string =>
  `${code}\nexport default { title: 'A', render: () => String(value) };\nexport const One = {};\n`;

test('static/ is served at the root, after the staticDirs of the project', async () => {
  const root = await project({
    'static/favicon.svg': '<svg/>',
    'static/a.txt': 'from static',
    'public/a.txt': 'from public',
    'src/A.stories.ts': story('const value = 1;'),
  });
  const config = await loadConfig(root);
  expect(config.staticDirs).toEqual([
    { from: join(root, 'public'), to: '/' },
    { from: join(root, 'static'), to: '/' },
  ]);
  const outDir = join(root, 'out');
  await buildStatic({ cwd: root, outDir, quiet: true });
  expect(await Bun.file(join(outDir, 'favicon.svg')).text()).toBe('<svg/>');
  expect(await Bun.file(join(outDir, 'a.txt')).text()).toBe('from public');

  await Bun.write(
    join(root, 'svelte.config.js'),
    "export default { kit: { files: { assets: 'public', src: 'app' } } };\n",
  );
  expect(kitConfig(root)).toEqual({
    lib: join(root, 'src/lib'),
    src: join(root, 'app'),
    assets: join(root, 'public'),
    alias: {},
  });
  const without = await project({});
  const { staticDirs } = await loadConfig(without);
  expect(staticDirs).toEqual([]);
});

/** The part of SvelteKit 3 and devalue that reading `src/env.ts` uses. */
const KIT = {
  'node_modules/@sveltejs/kit/package.json':
    '{ "name": "@sveltejs/kit", "exports": { "./package.json": "./package.json", "./internal/env": "./env.js" } }',
  'node_modules/@sveltejs/kit/env.js': `export function validate(variables, value, name, issues) {
  if (value === undefined) issues[name] = 'is missing';
  return variables[name].schema ? variables[name].schema(value) : value;
}
export function handle_issues(issues) {
  for (const [name, issue] of Object.entries(issues)) throw new Error(name + ' ' + issue);
}`,
  'node_modules/devalue/package.json': '{ "name": "devalue", "main": "index.js" }',
  'node_modules/devalue/index.js': 'exports.uneval = (v) => JSON.stringify(v);',
  '.env': 'HOST=example.com\nPORT=80\nTOKEN=secret-token\n',
  'src/env.ts': `import { building } from '$app/env';
console.log('noise');
export const variables = {
  HOST: { public: true, static: true },
  PORT: { public: true, schema: (v: string) => (building ? 0 : Number(v)) },
  TOKEN: {},
};`,
};

test('$app/env/public has the public variables of src/env.ts, checked', async () => {
  const root = await project({
    ...KIT,
    'src/A.stories.ts': story(
      "import { HOST, PORT } from '$app/env/public';\nconst value = [HOST, typeof PORT];",
    ),
  });
  const outDir = join(root, 'out');
  const res = await buildStatic({ cwd: root, outDir, quiet: true });
  const texts = await Promise.all(res.files.map((f) => Bun.file(join(outDir, f)).text()));
  expect(texts.join('\n')).toContain('example.com');
  expect(texts.join('\n')).not.toContain('secret-token');

  const file = join(root, 'src/env.ts');
  expect(await publicEnvModule(file, root)).toBe(
    'export const HOST = "example.com";\nexport const PORT = 80;',
  );
  await Bun.write(file, 'export const variables = { NOPE: { public: true } };');
  expect(() => explicitEnvModule(root, join(root, 'src'))).toThrow('NOPE is missing');
  await Bun.write(join(root, 'src/none.ts'), 'export const a = 1;');
  await expect(publicEnvModule(join(root, 'src/none.ts'), root)).rejects.toThrow('variables');
  expect(explicitEnvModule(root, join(root, 'nowhere'))).toBe('');
});

test('server-only modules fail with what to do instead', async () => {
  const fails = async (name: string): Promise<unknown> => {
    const root = await project({ 'src/A.stories.ts': story(`import * as value from '${name}';`) });
    try {
      return await buildStatic({ cwd: root, outDir: join(root, 'out'), quiet: true });
    } catch (error) {
      return String(error);
    }
  };
  const names = ['$app/env/private', '$app/server', '$app/nope'];
  const [env, server, unknown] = await Promise.all(names.map((name) => fails(name)));
  expect(env).toContain('$app/env/private is a server-only module');
  expect(server).toContain('$app/server is a server-only module');
  expect(unknown).toContain('$app/nope is not available');
});

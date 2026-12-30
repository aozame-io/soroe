import { afterAll, expect, test } from 'bun:test';
import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { previewAnnotations } from '../../src/compile/angular/preset';

const root = join(tmpdir(), `soroe-angular-preset-${crypto.randomUUID()}`);
afterAll(() => rm(root, { recursive: true, force: true }));

test('polyfill files run, also in a package marked as having no side effects', async () => {
  const files = {
    'angular.json': JSON.stringify({
      projects: {
        kit: { architect: { build: { options: { polyfills: ['libs/kit/polyfills.ts'] } } } },
      },
    }),
    'libs/kit/package.json': JSON.stringify({ name: 'kit', sideEffects: false }),
    'libs/kit/polyfills.ts': `import 'zone';`,
    'node_modules/zone/package.json': JSON.stringify({ name: 'zone', main: 'index.js' }),
    'node_modules/zone/index.js': `globalThis.zoneLoaded = true;`,
  };
  await Promise.all(Object.entries(files).map(([name, text]) => Bun.write(join(root, name), text)));
  const [entry = '', ...rest] = await previewAnnotations(['/preview.ts'], { root });
  expect(rest).toEqual(['/preview.ts']);
  const { outputs } = await Bun.build({ entrypoints: [entry], minify: true });
  const code = await outputs[0]?.text();
  expect(code).toContain('zoneLoaded');
});

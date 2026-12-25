/**
 * What of the design system people get with Soroe: only what its own screens use. The rest of the
 * library (packages/ui/jsx/lib) must not make their install or their catalog bigger.
 */
import { expect, test } from 'bun:test';
import { join } from 'node:path';

import pkg from '../../../package.json' with { type: 'json' };

const ROOT = join(import.meta.dir, '../../..');
const read = (file: string): Promise<string> => Bun.file(join(ROOT, file)).text();

/** The names in `{ … }` of an import or an export, types left out. */
const names = (list = ''): string[] =>
  list
    .split(',')
    .map((name) => name.trim())
    .filter((name) => name !== '' && !name.startsWith('type '));

test('the components for the screens do not read the library', async () => {
  const files = await Array.fromAsync(new Bun.Glob('packages/ui/{src,jsx}/*.{ts,tsx}').scan(ROOT));
  const texts = await Promise.all(files.map(read));
  const readers = files.filter((_, i) => texts[i]?.includes('/lib/') === true);
  expect(readers).toEqual(['packages/ui/jsx/index.ts']);
  expect(pkg.imports['#ui/jsx']).toBe('./packages/ui/jsx/soroe.ts');
  expect(pkg.files).toContain('!packages/ui/jsx/index.ts');
  expect(pkg.files.filter((glob) => !glob.startsWith('!') && glob.includes('jsx'))).toEqual([
    'packages/ui/jsx/*.ts',
    'packages/ui/jsx/*.tsx',
  ]);
});

test('each file of components for the screens is used by one, or by another component of theirs', async () => {
  const barrel = await read('packages/ui/jsx/soroe.ts');
  const exported = [...barrel.matchAll(/export \{(?<list>[^}]*)\} from '\.\/(?<file>\w+)'/gu)];
  const screens = await Array.fromAsync(new Bun.Glob('src/**/*.{ts,tsx}').scan(ROOT));
  const parts = await Array.fromAsync(new Bun.Glob('packages/ui/jsx/*.tsx').scan(ROOT));
  const partTexts = await Promise.all(parts.map(read));
  const texts = await Promise.all(screens.map(read));
  const used = new Set(
    texts.flatMap((text) =>
      [...text.matchAll(/import \{(?<list>[^}]*)\} from '#ui\/jsx'/gu)].flatMap((m) =>
        names(m.groups?.['list']),
      ),
    ),
  );
  const idle = exported
    .filter((m) => !names(m.groups?.['list']).some((name) => used.has(name)))
    .map((m) => m.groups?.['file'])
    .filter((file) => !partTexts.some((text) => text.includes(`from './${file ?? ''}'`)));
  expect(exported.length).toBeGreaterThan(5);
  expect(idle).toEqual([]);
});

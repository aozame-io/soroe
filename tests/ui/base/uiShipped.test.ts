/**
 * People get packages/ui with Soroe, so it has only what its own screens use. Parts for apps are in Najimu:
 * here they would make an install and a catalog bigger.
 */
import { expect, test } from 'bun:test';
import { join } from 'node:path';

const ROOT = join(import.meta.dir, '../../..');
const read = (file: string): Promise<string> => Bun.file(join(ROOT, file)).text();

/** The names in `{ … }` of an import or an export, types left out. */
const names = (list = ''): string[] =>
  list
    .split(',')
    .map((name) => name.trim())
    .filter((name) => name !== '' && !name.startsWith('type '));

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

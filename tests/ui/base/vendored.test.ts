/**
 * The parts of Soroe's screens are Najimu's. People get those that are bundled into vendor/ui/ with Soroe, so
 * the entries (scripts/vendor/ui/) name only what the screens use, and nothing goes around them.
 */
import { expect, test } from 'bun:test';
import { basename, join } from 'node:path';

const ROOT = join(import.meta.dir, '../../..');
const read = async (glob: string): Promise<[string, string][]> => {
  const files = await Array.fromAsync(new Bun.Glob(glob).scan(ROOT));
  return Promise.all(
    files.map(async (file): Promise<[string, string]> => [
      file,
      await Bun.file(join(ROOT, file)).text(),
    ]),
  );
};

/** The names in `{ … }` of an import or an export, types left out. */
const names = (list = ''): string[] =>
  list
    .replaceAll(/\/\/.*$/gmu, '')
    .split(',')
    .map((name) => name.trim())
    .filter((name) => name !== '' && !/^type (?!as )/u.test(name))
    .map((name) => name.split(' as ')[0] ?? '');

/** `#ui/jsx: Button` for each part that a file takes from an entry. */
function usedIn(text: string): string[] {
  const listed = [
    ...text.matchAll(/(?:import|export) \{(?<list>[^}]*)\} from '(?<from>#ui[\w/]*)'/gu),
    ...text.matchAll(/const \{(?<list>[^}]*)\} = await import\('(?<from>#ui[\w/]*)'\)/gu),
  ].flatMap(({ groups }) =>
    names(groups?.['list']).map((name) => `${groups?.['from'] ?? ''}: ${name}`),
  );
  const whole = [...text.matchAll(/import \* as (?<as>\w+) from '(?<from>#ui[\w/]*)'/gu)].flatMap(
    ({ groups }) =>
      [...text.matchAll(new RegExp(String.raw`\b${groups?.['as'] ?? ''}\.(\w+)`, 'gu'))].map(
        ([, name = '']) => `${groups?.['from'] ?? ''}: ${name}`,
      ),
  );
  return [...listed, ...whole];
}

const screens = await read('src/**/*.{ts,tsx}');
const entries = await read('scripts/vendor/ui/*.ts');

test('the screens read Najimu through #ui only', () => {
  const direct = screens.filter(([, text]) => /(?:from|import\() ?'@najimu\//u.test(text));
  expect(direct.map(([file]) => file)).toEqual([]);
});

test('an entry has no part that no screen uses', () => {
  const used = new Set(screens.flatMap(([, text]) => usedIn(text)));
  const idle = entries.flatMap(([file, text]) => {
    const name = basename(file, '.ts');
    const from = name === 'index' ? '#ui' : `#ui/${name}`;
    return [...text.matchAll(/export \{(?<list>[^}]*)\}/gu)]
      .flatMap(({ groups }) => names(groups?.['list']))
      .filter((part) => !used.has(`${from}: ${part}`))
      .map((part) => `${from}: ${part}`);
  });
  expect(entries.length).toBeGreaterThan(10);
  expect(idle).toEqual([]);
});

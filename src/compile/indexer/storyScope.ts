/**
 * What the code of a story file can name: its imports and its own declarations. The bundler appends a
 * line that tells the browser (src/ui/preview/edited/scope.ts), so that code written in the Code tab
 * can use them.
 *
 * Only names that the file's code really uses are told. Naming a type would break the build, and
 * naming an import that is not used would put it into the catalog.
 */
import { extname } from 'node:path';

import { codeMask } from '../../shared/csf/codeMask';
import { STORY_SCOPES } from '../../story/run/hookNames';

const LOADERS: Partial<Record<string, 'js' | 'jsx' | 'ts' | 'tsx'>> = {
  '.js': 'js',
  '.mjs': 'js',
  '.jsx': 'jsx',
  '.ts': 'ts',
  '.mts': 'ts',
  '.tsx': 'tsx',
};

const transpilers = new Map<string, Bun.Transpiler>();
function transpilerFor(loader: 'js' | 'jsx' | 'ts' | 'tsx'): Bun.Transpiler {
  const made =
    transpilers.get(loader) ??
    new Bun.Transpiler({
      loader,
      deadCodeElimination: false,
      inline: false,
      trimUnusedImports: true,
    });
  transpilers.set(loader, made);
  return made;
}

const NAME = String.raw`[$A-Z_a-z][\w$]*`;
/** As the transpiler prints them: one import on a line, and declarations at the start of one. */
const IMPORT = new RegExp(
  String.raw`^import (?:(?<def>${NAME})(?:, )?)?(?:\* as (?<space>${NAME})|\{(?<named>[^}]*)\})? from `,
  'gmu',
);
const DECLARED = new RegExp(
  String.raw`^(?:export )?(?:async )?(?:const|let|var|function\*?|class) (?<name>${NAME})`,
  'gmu',
);

/** `{ a, b as c }`: the names on this side. */
const localNames = (named: string): string[] =>
  named
    .split(',')
    .map((part) => part.trim().split(' as ').at(-1) ?? '')
    .filter((name) => name !== '');

const unique = (names: readonly string[]): string[] => [...new Set(names)];

/**
 * A namespace (`import * as Dialog`) is told with the members that the file uses: handing it over as a
 * whole would put everything the package has into the catalog.
 */
function members(space: string, code: string): string {
  const used = [
    ...code.matchAll(new RegExp(String.raw`(?<![\w$.])${space}\.(?<member>${NAME})`, 'gu')),
  ].flatMap((m) => m.groups?.['member'] ?? []);
  return `({ ${unique(used)
    .map((name) => `${name}: ${space}.${name}`)
    .join(', ')} })`;
}

/** Name → the expression that gives it, for the code of `original`. */
export function scopeOf(file: string, original: string): Map<string, string> {
  const loader = LOADERS[extname(file)];
  if (loader === undefined) return new Map();
  let code = '';
  try {
    // Masked: what stands in texts and comments is no code
    // oxlint-disable-next-line node/no-sync -- 0.3 ms, and the plugins that call this are not async
    code = codeMask(transpilerFor(loader).transformSync(original));
  } catch {
    return new Map(); // the bundler tells what is wrong with it
  }
  const imports = [...code.matchAll(IMPORT)].map((m) => m.groups ?? {});
  const plain = imports.flatMap(({ def, named = '' }) => [def ?? [], localNames(named)].flat());
  const declared = [...code.matchAll(DECLARED)].flatMap((m) => m.groups?.['name'] ?? []);
  const spaces = imports.flatMap(({ space }) => space ?? []);
  return new Map([
    // What the transpiler adds itself (the JSX runtime) is not in the file
    ...unique([...plain, ...declared])
      .filter((name) => original.includes(name))
      .map((name) => [name, name] as const),
    ...unique(spaces).map((name) => [name, members(name, code)] as const),
  ]);
}

/**
 * The line for the story file. Each name is asked for only when code is written: a framework's plugin
 * may have renamed one, and then only that one is missing.
 */
export function scopeRegistration(file: string, original: string, key: string): string {
  const names = [...scopeOf(file, original)].map(([name, value]) => `${name}: () => ${value}`);
  if (names.length === 0) return '';
  return `;(globalThis[Symbol.for(${JSON.stringify(STORY_SCOPES)})] ??= new Map()).set(${key}, { ${names.join(', ')} });\n`;
}

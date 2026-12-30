/**
 * What a module declares, imports and exports, by name: the parts that the list of changed stories
 * follows (src/server/project/usage.ts) and compares before and after a change. A story that takes `Badge`
 * from `components/index.ts` uses the Badge there, and not the other components.
 */
import { extname } from 'node:path';

import { isStyles, SCRIPT } from './graph';
import { emptyNames, readTree, type ModuleNames } from './moduleTree';

/** The unit of a module that is read as one. */
export const WHOLE = '*';
/**
 * The style sheets that belong to the component in the file. Those of a file that passes others on
 * (`index.ts`) are for all of them.
 */
export function ownStyles(names: ModuleNames): string[] {
  const passesOn =
    names.stars.length > 0 ||
    [...names.exports.values()].some((e) => 'from' in e || !names.owner.has(e.local));
  return passesOn || names.units.size === 0 ? [] : names.bare.filter(isStyles);
}

/** The imports of a file that is not parsed, and what it passes on. */
const IMPORTS =
  /\bimport\s*(?<clause>[^'"();]+?)\s*\bfrom\s*['"](?<spec>[^'"]+)['"]|\bimport\s*['"](?<bare>[^'"]+)['"]|\bimport\s*\(\s*['"](?<dynamic>[^'"]+)['"]\s*\)|\bexport\s*(?:\*|\{[^}]*\})[^'";]*?\bfrom\s*['"](?<star>[^'"]+)['"]/gu;

/** `import Def, { a as b }` / `import * as ns`: the names in the clause. */
function clauseNames(clause: string): { local: string; name: string }[] {
  const [, named = ''] = /\{(?<named>[^}]*)\}/u.exec(clause) ?? [];
  const inBraces = named.split(',').flatMap((part) => {
    const [name = '', local = name] = part.trim().split(/\s+as\s+/u);
    return name === '' || name.startsWith('type ') ? [] : [{ local, name }];
  });
  const others = clause.replace(/\{[^}]*\}/u, '').split(',');
  return [
    ...inBraces,
    ...others.flatMap((part) => {
      const text = part.trim();
      if (text === '') return [];
      const [, space] = /^\*\s+as\s+(\S+)$/u.exec(text) ?? [];
      return [space === undefined ? { local: text, name: 'default' } : { local: space, name: '*' }];
    }),
  ];
}

/** Without a syntax tree: the names it imports, all used by the one unit it is. */
function readWhole(source: string): ModuleNames {
  const out = emptyNames(true);
  const dynamic: string[] = [];
  [...source.matchAll(IMPORTS)].forEach(({ groups = {} }) => {
    const { clause, spec, bare, dynamic: loaded, star } = groups;
    if (loaded !== undefined) dynamic.push(loaded);
    if (star !== undefined) dynamic.push(star);
    if (bare !== undefined) out.bare.push(bare);
    if (spec === undefined || clause === undefined || /^type\s/u.test(clause)) return;
    clauseNames(clause).forEach(({ local, name }) => {
      out.imports.set(local, { spec, name });
    });
  });
  out.units.set(WHOLE, { text: source, refs: new Set(out.imports.keys()), dynamic });
  return out;
}

/** What a macro returns is not known here; what it is made of does not matter. */
const MACRO = /\bwith\s*\{\s*type:\s*['"]macro['"]\s*,?\s*\}/gu;

const transpilers = new Map<string, Bun.Transpiler>();
function transpiler(file: string): Bun.Transpiler {
  const ext = extname(file);
  const loader = ext.endsWith('tsx')
    ? 'tsx'
    : ext.endsWith('ts')
      ? 'ts'
      : ext.endsWith('jsx')
        ? 'jsx'
        : 'js';
  let found = transpilers.get(loader);
  if (found === undefined) {
    // Nothing worked out ahead: a changed constant changes the unit that declares it, and no other
    found = new Bun.Transpiler({ loader, deadCodeElimination: false, inline: false });
    transpilers.set(loader, found);
  }
  return found;
}

/** The last reading of each file: the dev server asks again after every save. */
const cache = new Map<string, { source: string; names: ModuleNames }>();

export async function moduleNames(file: string, source: string): Promise<ModuleNames> {
  if (!SCRIPT.test(file)) return readWhole(source);
  // Loaded when a list is asked for: most runs of the CLI need none
  const { parse } = await import('#vendor/acorn.js');
  try {
    const code = await transpiler(file).transform(source.replace(MACRO, ''));
    const { body } = parse(code, { ecmaVersion: 'latest', sourceType: 'module' });
    return readTree(code, body);
  } catch {
    return readWhole(source);
  }
}

export async function cachedModuleNames(file: string, source: string): Promise<ModuleNames> {
  const known = cache.get(file);
  if (known?.source === source) return known.names;
  const names = await moduleNames(file, source);
  cache.set(file, { source, names });
  return names;
}

/**
 * Imports from a package's index file, taken straight to the file that has the component:
 * `import { Check } from 'lucide-svelte'` → `import { default as Check } from '…/check.svelte'`.
 *
 * An index of an icon library re-exports thousands of components, and a bundler reads every file
 * an index names before it drops the unused ones. Bun skips them for JavaScript, but `.svelte` files
 * go through a compiler, which made 1,700 unused icons most of a build. It is done only where it
 * changes nothing: the package says `"sideEffects": false`, and the files on the way hold nothing
 * but re-exports.
 */
// oxlint-disable node/no-sync -- コンポーネントを 1 つずつ変換する途中で、読んだ答えを使い回す
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';

/** Where a name comes from: `name` of `file`, or all of it (`*`). */
type Origin = { file: string; name: string };
type Index = { names: Map<string, Origin>; stars: string[] };

const COMMENT = /\/\*[\s\S]*?\*\/|\/\/[^\n]*/gu;
const REEXPORT =
  /\s*export\s*(?:\{(?<list>[^}]*)\}|\*(?:\s*as\s+(?<all>[\w$]+))?)\s*from\s*(?<q>["'])(?<spec>\.[^"']*)\k<q>\s*;?/uy;
/** The imports a compiled module starts with (code further down may be text in a string). */
const IMPORT =
  /\s*(?:\/\*[\s\S]*?\*\/|\/\/[^\n]*|import\b(?:\s*\{(?<list>[^}]*)\}\s*from\s*(?<q>["'])(?<spec>[^"']+)\k<q>|[^"';]*["'][^"']+["'])\s*;?)/uy;
const NAME = /^(?<name>[\w$]+)(?:\s+as\s+(?<as>[\w$]+))?$/u;

const isFile = (path: string): boolean =>
  statSync(path, { throwIfNoEntry: false })?.isFile() === true;

function relativeFile(spec: string, from: string): string | undefined {
  const path = join(dirname(from), spec);
  return [path, `${path}.js`, join(path, 'index.js')].find((p) => isFile(p));
}

const parts = (list: string): { name: string; as: string }[] | undefined => {
  const texts = list
    .split(',')
    .map((p) => p.trim())
    .filter((text) => text !== '');
  const found = texts.flatMap((text) => {
    const { name, as } = NAME.exec(text)?.groups ?? {};
    return name === undefined ? [] : [{ name, as: as ?? name }];
  });
  return found.length === texts.length ? found : undefined;
};

/** The file's re-exports; undefined when it holds anything else. */
function readIndex(file: string): Index | undefined {
  if (!file.endsWith('.js')) return undefined;
  const code = readFileSync(file, 'utf8').replaceAll(COMMENT, '').trimEnd();
  const index: Index = { names: new Map(), stars: [] };
  REEXPORT.lastIndex = 0;
  // oxlint-disable-next-line no-restricted-syntax -- a sticky pattern goes on from where the one before ended, and gives up at the first line it does not know
  while (REEXPORT.lastIndex < code.length) {
    const m = REEXPORT.exec(code)?.groups;
    const target = relativeFile(m?.['spec'] ?? '', file);
    if (m === undefined || target === undefined) return undefined;
    const { list, all } = m;
    if (list !== undefined) {
      const named = parts(list);
      if (named === undefined) return undefined;
      named.forEach(({ name, as }) => {
        index.names.set(as, { file: target, name });
      });
    } else if (all === undefined) index.stars.push(target);
    else index.names.set(all, { file: target, name: '*' });
  }
  return index;
}

const indexes = new Map<string, Index | undefined>();
function indexOf(file: string): Index | undefined {
  if (!indexes.has(file)) indexes.set(file, readIndex(file));
  return indexes.get(file);
}

const transpiler = new Bun.Transpiler({ loader: 'js' });
const ownExports = new Map<string, Set<string>>();
/** The names a file that is no index exports itself. */
function exportsOf(file: string): Set<string> {
  let found = ownExports.get(file);
  if (found === undefined) {
    found = new Set(
      file.endsWith('.js') ? transpiler.scan(readFileSync(file, 'utf8')).exports : ['default'],
    );
    ownExports.set(file, found);
  }
  return found;
}

/** Every file that `name` of `file` may come from; more than one, and the import is left alone. */
function origins(file: string, name: string, seen = new Set<string>()): Origin[] {
  if (seen.has(file)) return [];
  seen.add(file);
  const index = name === '*' ? undefined : indexOf(file);
  if (index === undefined) return name === '*' || exportsOf(file).has(name) ? [{ file, name }] : [];
  const own = index.names.get(name);
  if (own !== undefined) return origins(own.file, own.name, new Set());
  if (name === 'default') return []; // `export *` leaves it out
  return index.stars.flatMap((star) => origins(star, name, seen));
}

const pure = new Map<string, boolean>();
/** True if the package of `file` says that its modules do nothing by themselves. */
function hasNoSideEffects(file: string): boolean {
  // oxlint-disable-next-line no-restricted-syntax -- climbs from folder to folder, and stops at the package
  for (let dir = dirname(file); dirname(dir) !== dir; dir = dirname(dir)) {
    const known = pure.get(dir);
    if (known !== undefined) return known;
    const manifest = join(dir, 'package.json');
    if (!existsSync(manifest)) continue;
    const text = readFileSync(manifest, 'utf8');
    // folders inside a package can have a package.json of their own, without a name
    if (!/"name"\s*:/u.test(text)) continue;
    const answer = /"sideEffects"\s*:\s*false\b/u.test(text);
    pure.set(dir, answer);
    return answer;
  }
  return false;
}

/** `import { … } from` the index `file`, with each name taken from its own file. */
function direct(list: string, file: string): string | undefined {
  if (indexOf(file) === undefined || !hasNoSideEffects(file)) return undefined;
  const named = parts(list);
  const out = named?.map(({ name, as }) => {
    const [origin, ...others] = origins(file, name);
    if (
      origin === undefined ||
      others.some((o) => o.file !== origin.file || o.name !== origin.name)
    )
      return undefined;
    const from = JSON.stringify(origin.file);
    return origin.name === '*'
      ? `import * as ${as} from ${from};`
      : `import { ${origin.name} as ${as} } from ${from};`;
  });
  return out === undefined || out.length === 0 || out.includes(undefined)
    ? undefined
    : out.join(' ');
}

/** `code` with its imports from index files made direct; `resolve` gives a package import's file. */
export function directImports(code: string, resolve: (spec: string) => string | undefined): string {
  let head = '';
  let end = 0;
  IMPORT.lastIndex = 0;
  // oxlint-disable-next-line no-restricted-syntax -- a sticky pattern goes on from where the one before ended, and stops behind the imports
  for (let m = IMPORT.exec(code); m !== null; m = IMPORT.exec(code)) {
    const { list, spec = '' } = m.groups ?? {};
    const file = list === undefined || spec.startsWith('.') ? undefined : resolve(spec);
    const made = file === undefined ? undefined : direct(list ?? '', file);
    head += made === undefined ? m[0] : `\n${made}`;
    end = IMPORT.lastIndex;
  }
  return head + code.slice(end);
}

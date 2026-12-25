/**
 * Fewer files in the package. Bun writes a source file that others import twice: its code in a
 * `chunk-….js`, and a file with its name that only exports from there. `fold` puts the code in the file with
 * the name. It also drops the chunks with nothing in them, which are left of files that only have types.
 */

/** File name → text, for the scripts of one framework. */
type Files = ReadonlyMap<string, string>;

export const isChunk = (name: string): boolean => name.startsWith('chunk-');

const FROM = /(?<=\bfrom\s*|\bimport\s*\(?\s*)(?<quote>["'])\.\/(?<file>[^"']+)\k<quote>/gu;
/** What a script needs to run: the files beside it that it imports. */
const importsOf = (js: string): string[] =>
  [...js.matchAll(FROM)].map(({ groups }) => groups?.['file'] ?? '');

/** `a, b as c` → `[['a', 'a'], ['b', 'c']]` */
const pairs = (names: string): [from: string, to: string][] =>
  names
    .split(',')
    .map((name) => name.trim().split(/\s+as\s+/u))
    .filter(([name]) => name !== '')
    .map(([from = '', to = from]) => [from, to]);

/**
 * A file that has no code, only names from one chunk: which chunk, and its names for them. `undefined` for
 * anything else, which stays as it is.
 */
function facade(js: string): { chunk: string; names: [from: string, to: string][] } | undefined {
  const rest = js.replaceAll(/import\s*"\.\/chunk-\w+\.js";?/gu, '').trim();
  const { groups } =
    /^import\s*\{(?<taken>[^}]*)\}\s*from\s*"\.\/(?<chunk>chunk-\w+\.js)";\s*export\s*\{(?<given>[^}]*)\};?$/u.exec(
      rest,
    ) ?? {};
  if (groups === undefined) return undefined;
  const local = new Map(pairs(groups['taken'] ?? '').map(([from, to]) => [to, from]));
  const names = pairs(groups['given'] ?? '').map(([from, to]): [string, string] => [
    local.get(from) ?? from,
    to,
  ]);
  return { chunk: groups['chunk'] ?? '', names };
}

/** All files that these ones load. */
function reach(files: Files, from: readonly string[]): Set<string> {
  const seen = new Set(from);
  seen.forEach((name) => {
    importsOf(files.get(name) ?? '').forEach((next) => {
      seen.add(next);
    });
  });
  return seen;
}

/**
 * The same scripts in fewer files. `shown` are the files that index.js names, and `isClient` says which
 * of them get `'use client'`. That line then stands on the code itself, so a chunk that a plain function
 * loads too keeps its own file: a server component could not call the function any more.
 */
export function fold(
  files: Files,
  shown: readonly string[],
  isClient: (name: string) => boolean,
): Map<string, string> {
  const plain = reach(
    files,
    shown.filter((name) => !isClient(name)),
  );
  const moved = new Map<string, string>();
  const aliases = new Map<string, string>();
  shown.forEach((name) => {
    const found = facade(files.get(name) ?? '');
    if (found === undefined || moved.has(found.chunk)) return;
    if (isClient(name) && plain.has(found.chunk)) return;
    moved.set(found.chunk, name);
    // The code already exports its own names; a second time would be an error
    const given = found.names.filter(([from, to]) => from !== to);
    aliases.set(
      name,
      given.length > 0 ? `export{${given.map((pair) => pair.join(' as ')).join(',')}};\n` : '',
    );
  });
  const renamed = (js: string): string =>
    js
      .replaceAll(/import\s*"\.\/(?<file>chunk-\w+\.js)";?/gu, (all, file: string) =>
        files.get(file)?.trim() === '' ? '' : all,
      )
      .replaceAll(FROM, (all, _quote, file: string) => all.replace(file, moved.get(file) ?? file));
  const used = reach(files, shown);
  const folded = new Map<string, string>();
  files.forEach((js, name) => {
    if (!used.has(name) || js.trim() === '' || aliases.has(name)) return;
    const to = moved.get(name);
    folded.set(to ?? name, renamed(js) + (to === undefined ? '' : (aliases.get(to) ?? '')));
  });
  return folded;
}

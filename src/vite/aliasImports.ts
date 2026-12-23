/** Imports through an alias of the Vite config, pointed at their file. */
import { dirname, isAbsolute } from 'node:path';

import type { Container } from './container';

const slashes = (path: string): string => path.replaceAll('\\', '/');

const SPECIFIER = /(?<head>\bfrom\s*|\bimport\s*\(?\s*)(?<quote>["'])(?<spec>[^"'\n]+)\k<quote>/gu;
const QUOTE = /(?<!\\)["']/gu;
const TICK = /(?<!\\)`/gu;

const count = (text: string, mark: RegExp): number => text.match(mark)?.length ?? 0;

/**
 * Tells whether a place in `code` is text: after a quote opened on its line, or in a template
 * literal opened above. Asked in the order of the file. A guess without a parser, and wrong only
 * towards "text" (an apostrophe in JSX): such an import stays as written, and the resolver finds it.
 */
function textFinder(code: string): (at: number) => boolean {
  let seen = 0;
  let ticks = 0;
  return (at) => {
    ticks += count(code.slice(seen, at), TICK);
    seen = at;
    const line = code.slice(code.lastIndexOf('\n', at - 1) + 1, at);
    return ticks % 2 === 1 || count(line, QUOTE) % 2 === 1;
  };
}

/**
 * Imports through an alias of the Vite config name their file. A resolver would find it too, but a
 * file that a plugin resolved loses the settings of its tsconfig.json in Bun 1.5, and the dev server
 * sends it again with every hot update of its importer. What Bun finds by itself (the same alias
 * in tsconfig `paths`) stays as written, and so does an import that is only text: a code sample in
 * a string, as a compiled MDX page has them.
 */
export function directAliases(
  code: string,
  id: string,
  container: Container,
  native: (spec: string, dir: string) => string | undefined,
): string {
  if (container.project.aliases.length === 0) return code;
  const dir = isAbsolute(id) ? dirname(id) : container.project.root;
  const isText = textFinder(code);
  return code.replaceAll(SPECIFIER, (whole: string, ...found: unknown[]) => {
    const [head, , spec, at] = found;
    if (typeof head !== 'string' || typeof spec !== 'string' || typeof at !== 'number')
      return whole;
    if (container.alias(spec) === undefined || isText(at)) return whole;
    const file = container.file(spec, dir);
    return file === undefined || file === native(spec, dir)
      ? whole
      : head + JSON.stringify(slashes(file));
  });
}

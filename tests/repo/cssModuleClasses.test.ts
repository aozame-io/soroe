/**
 * The classes of Soroe's own CSS Modules. A misspelled or deleted one is `undefined` in the code:
 * no error, just an element without its style. So each class the code reads has to exist, and each
 * class in a stylesheet has to be read.
 */
import { expect, test } from 'bun:test';
import { basename, join } from 'node:path';

import { classNames } from '../cssModules';

const ROOT = join(import.meta.dir, '../..');

async function read(glob: string): Promise<Map<string, string>> {
  const scans = ['src', 'packages/ui/src', 'packages/ui/jsx'].map((dir) =>
    Array.fromAsync(new Bun.Glob(`${dir}/${glob}`).scan({ cwd: ROOT })),
  );
  const found = await Promise.all(scans);
  const files = found.flat();
  const texts = await Promise.all(files.map((f) => Bun.file(join(ROOT, f)).text()));
  return new Map(files.toSorted().map((f) => [f, texts[files.indexOf(f)] ?? '']));
}
const styles = await read('**/*.module.css');
const code = await read('**/*.{ts,tsx}');

/** The names `text` reads from the stylesheet: whole ones, and the starts of `s[`is-${tone}`]`. */
function used(text: string, file: string): { names: string[]; heads: string[] } {
  const imported = new RegExp(
    `(?:import (?<name>\\w+)|default as (?<alias>\\w+) \\}) from '[^']*/${RegExp.escape(basename(file))}'`,
    'u',
  ).exec(text)?.groups;
  const name = imported?.['name'] ?? imported?.['alias'];
  if (name === undefined) return { names: [], heads: [] };
  // Re-exported under another name (src/compat/uiClasses.ts): read wherever that name is
  const all = imported?.['alias'] === undefined ? text : [...code.values()].join('\n');
  const of = (pattern: string): string[] =>
    [...all.matchAll(new RegExp(`\\b${name}${pattern}`, 'gu'))].map((m) => m[1] ?? '');
  return { names: of(String.raw`\['([^']+)'\]`), heads: of('\\[`([^$`]+)\\$\\{') };
}

test.each([...styles])('%s: every class is used, and every used class exists', (file, css) => {
  const uses = [...code.values()].map((text) => used(text, file));
  const names = new Set(uses.flatMap((u) => u.names));
  const heads = uses.flatMap((u) => u.heads);
  const defined = classNames(css);
  expect([...names].filter((n) => !defined.has(n))).toEqual([]);
  expect([...defined].filter((n) => !names.has(n) && !heads.some((h) => n.startsWith(h)))).toEqual(
    [],
  );
});

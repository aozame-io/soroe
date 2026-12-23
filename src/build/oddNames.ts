/**
 * Bun names a chunk or an asset after its source file and writes that name as it is into the
 * `import("./…")` that loads it. In a URL `#` starts the fragment, `?` the query and `%` an escape,
 * so a story file called `Button #1.stories.tsx` was asked for as `Button `. The files keep their
 * names; what points at them is written the way a URL spells them.
 */
import { basename } from 'node:path';

const ODD = /[#?%]/u;
const ESCAPES: Record<string, string> = { '%': '%25', '#': '%23', '?': '%3F' };

const spelled = (name: string): string => name.replaceAll(/[#?%]/gu, (c) => ESCAPES[c] ?? c);

/** A function that respells, in a text, the names among `paths` that a URL would cut short. */
export function oddNames(paths: Iterable<string>): ((text: string) => string) | undefined {
  const names = [...new Set([...paths].map((p) => basename(p)).filter((n) => ODD.test(n)))];
  if (names.length === 0) return undefined;
  // Longest first: `a#.js.map` before `a#.js`
  names.sort((a, b) => b.length - a.length);
  return (text) => {
    let out = text;
    for (const name of names) {
      const safe = spelled(name);
      // What is already respelled (a longer name that holds this one) is left alone
      out = out
        .split(safe)
        .map((part) => part.replaceAll(name, safe))
        .join(safe);
    }
    return out;
  };
}

/** The scripts, styles and pages among `files`, pointing at the odd names by their URL. */
export async function withOddNames(files: Map<string, Blob>): Promise<(text: string) => string> {
  const respell = oddNames(files.keys());
  if (respell === undefined) return (text) => text;
  await Promise.all(
    [...files]
      .filter(([path]) => /\.(?:js|css|html)$/u.test(path))
      .map(async ([path, blob]) => {
        const text = await blob.text();
        const next = respell(text);
        if (next !== text) files.set(path, new Blob([next], { type: blob.type }));
      }),
  );
  return respell;
}

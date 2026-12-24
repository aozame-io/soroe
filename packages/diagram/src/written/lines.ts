/** A text that is read line by line, as most kinds of Mermaid text are. */
import { DiagramError } from '../file/error';

/** The text without comments and what is written before the diagram, with every line where it was. */
export function bare(text: string): string {
  const lines = text
    .replaceAll('\r', '')
    .replaceAll(/%%\{[\s\S]*?\}%%/gu, blankOf)
    .split('\n');
  const first = lines.findIndex((line) => line.trim() !== '');
  if (lines[first]?.trim() === '---') {
    const end = lines.findIndex((line, i) => i > first && line.trim() === '---');
    for (let i = first; i <= end; i += 1) lines[i] = '';
  }
  return lines.map((line) => (/^\s*%%/u.test(line) ? '' : line)).join('\n');
}
const blankOf = (text: string): string => text.replaceAll(/[^\n]/gu, '');

export const breaksIn = (text: string): number => text.match(/\n/gu)?.length ?? 0;
export const lineAt = (text: string, at: number): number => breaksIn(text.slice(0, at)) + 1;

export const cannotRead = (line: number, text: string): DiagramError =>
  new DiagramError(`line ${String(line)} cannot be read: ${text.trim().slice(0, 80)}`, { line });

/**
 * What a line looks like, and what is done with it. `false` says that it is not for this rule after all,
 * and `null` that nothing can read it.
 */
type Rule = readonly [
  pattern: RegExp,
  read: (found: Readonly<Record<string, string | undefined>>) => unknown,
];

/** Goes through the lines after the first with something on it. The first rule that takes a line reads it. */
export function readLines(text: string, rules: readonly Rule[]): void {
  let isFirst = true;
  for (const [i, whole] of text.split('\n').entries()) {
    // One space at a time: the rules have many places for spaces, and would try every way to share out a long run
    const line = whole.replaceAll(/\s+/gu, ' ').trim().replace(/;$/u, '').trim();
    if (line === '') continue;
    if (isFirst) {
      isFirst = false;
      continue;
    }
    const found = rules.some(([pattern, read]) => {
      const match = pattern.exec(line);
      const answer = match === null ? false : read(match.groups ?? {});
      if (answer === null) throw cannotRead(i + 1, line);
      return answer !== false;
    });
    if (!found) throw cannotRead(i + 1, line);
  }
}

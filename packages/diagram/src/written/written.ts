/** A text that tells a diagram, made into one that can be edited. */
import type { Measure } from '../draw/text';
import { DiagramError } from '../file/error';
import { newPage, type Diagram, type Thing } from '../model';
import { readClasses } from './classes';
import { readEntities } from './entities';
import { readFlow } from './flow';
import { bare } from './lines';
import type { Sketch } from './sketch';
import { isSql, readSql } from './sql';
import { readStates } from './states';
import { thingsOf, type Home } from './things';

const MERMAID: readonly (readonly [RegExp, (text: string) => Sketch])[] = [
  [/^(?:flowchart(?:-elk)?|graph)\b/u, readFlow],
  [/^stateDiagram(?:-v2)?\b/u, readStates],
  [/^classDiagram(?:-v2)?\b/u, readClasses],
  [/^erDiagram\b/u, readEntities],
];

/** The text of a code block of a Markdown file, when it is one. */
const unfenced = (text: string): string =>
  /^\s*```[^\n]*\n(?<inner>[\s\S]*?)\n[^\S\n]*```\s*$/u.exec(text)?.groups?.['inner'] ?? text;

function sketchOf(text: string): Sketch {
  const clean = unfenced(text);
  const start = bare(clean).trimStart();
  const reader = MERMAID.find(([header]) => header.test(start))?.[1];
  if (reader !== undefined) return reader(clean);
  if (isSql(clean)) return readSql(clean);
  throw new DiagramError('neither a Mermaid diagram that is known here nor CREATE TABLE of SQL');
}

/** The things that a text tells. */
export function writtenThings(text: string, home: Home): Thing[] {
  const things = thingsOf(sketchOf(text), home);
  if (things.length === 0) throw new DiagramError('the text has nothing to draw in it');
  return things;
}

export type FromTextOptions = {
  /** The name of the page. */
  name?: string | undefined;
  /** How wide a text is. Left out, it is guessed, as on a server. */
  measure?: Measure | undefined;
};
/**
 * A diagram from a text: a flowchart, state, class or entity relationship diagram of Mermaid, or `CREATE TABLE` of SQL.
 * Throws a `DiagramError` with the line that cannot be read.
 */
export function diagramFromText(text: string, options: FromTextOptions = {}): Diagram {
  const page = newPage(options.name ?? 'Page-1');
  const things = writtenThings(text, {
    layer: page.things[0]?.id ?? '',
    route: 'around',
    measure: options.measure,
  });
  return { pages: [{ ...page, things: [...page.things, ...things] }], kept: undefined };
}

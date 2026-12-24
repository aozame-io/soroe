/** A text that tells a diagram, made into one that can be edited. */
import type { Measure } from '../draw/text';
import { DiagramError } from '../file/error';
import { newPage, type Diagram, type Thing } from '../model';
import { readClasses } from './classes';
import { csvThings } from './csv';
import { isCsv, readCsv } from './csvText';
import { readEntities } from './entities';
import { readFlow } from './flow';
import { bare } from './lines';
import { readSequence } from './sequence';
import type { Sketch } from './sketch';
import { isSql, readSql } from './sql';
import { playedThings } from './staged';
import { readStates } from './states';
import { thingsOf, type Home } from './things';

type Drawing = (text: string, home: Home) => Thing[];
const sketched =
  (read: (text: string) => Sketch): Drawing =>
  (text, home) =>
    thingsOf(read(text), home);
const MERMAID: readonly (readonly [RegExp, Drawing])[] = [
  [/^(?:flowchart(?:-elk)?|graph)\b/u, sketched(readFlow)],
  [/^stateDiagram(?:-v2)?\b/u, sketched(readStates)],
  [/^classDiagram(?:-v2)?\b/u, sketched(readClasses)],
  [/^erDiagram\b/u, sketched(readEntities)],
  [/^sequenceDiagram\b/u, (text, home) => playedThings(readSequence(text), home)],
];

/** The text of a code block of a Markdown file, when it is one. */
const unfenced = (text: string): string =>
  /^\s*```[^\n]*\n(?<inner>[\s\S]*?)\n[^\S\n]*```\s*$/u.exec(text)?.groups?.['inner'] ?? text;

function drawn(text: string, home: Home): Thing[] {
  const clean = unfenced(text);
  const start = bare(clean).trimStart();
  const reader = MERMAID.find(([header]) => header.test(start))?.[1];
  if (reader !== undefined) return reader(clean, home);
  if (isSql(clean)) return thingsOf(readSql(clean), home);
  if (isCsv(clean)) return csvThings(readCsv(clean), home);
  throw new DiagramError(
    'none of the Mermaid diagrams that are known here, no CREATE TABLE of SQL and no table',
  );
}

/** The things that a text tells. */
export function writtenThings(text: string, home: Home): Thing[] {
  const things = drawn(text, home);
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
 * A diagram from a text: a flowchart, state, class, entity relationship or sequence diagram of Mermaid, `CREATE TABLE` of SQL, or a table with commas (CSV).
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

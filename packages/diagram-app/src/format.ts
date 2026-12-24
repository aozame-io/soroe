/** The files the app opens and saves. The end of the name says which form is written. */
import {
  DIAGRAM_FILES,
  formatOf,
  writeDiagram,
  type Diagram,
  type DiagramFormat,
} from '@soroe/diagram/preact';

const { json, drawio } = DIAGRAM_FILES;

/** What a computer opens with the app: only what is a drawing for certain. */
export const HANDLED = {
  [json.type]: [json.extension],
  [drawio.type]: [drawio.extension],
} as const;

/** What can be chosen in the app. A picture is opened when it carries its drawing. */
export const OPENS = {
  ...HANDLED,
  'application/xml': ['.xml'],
  'image/svg+xml': ['.svg'],
  'image/png': ['.png'],
} as const;

/** The form of a file of this name. Missing for one that a drawing must not be written into, such as a picture. */
export function formOf(name: string): DiagramFormat | undefined {
  const lower = name.toLowerCase();
  if (lower.endsWith(json.extension)) return 'json';
  return lower.endsWith(drawio.extension) || lower.endsWith('.xml') ? 'drawio' : undefined;
}

/** The name to save under: `plan.drawio.svg` becomes `plan.drawio`. */
export const savedName = (name: string, diagram: Diagram): string =>
  formOf(name) === undefined
    ? `${name.replace(/(?:\.drawio)?\.[a-z\d]+$/iu, '')}${DIAGRAM_FILES[formatOf(diagram)].extension}`
    : name;

/** The text of a file of this name. */
export const textFor = (name: string, diagram: Diagram): string =>
  writeDiagram(diagram, formOf(name) ?? formatOf(diagram));

/** The kinds of file to save as, that of this name first: the window offers the first one. */
export function kindsFor(
  name: string,
  description: string,
): { description: string; accept: Record<string, readonly string[]> }[] {
  const kinds = [json, drawio].map(({ type, extension }) => ({
    description: `${description} (${extension})`,
    accept: { [type]: [extension] },
  }));
  return formOf(name) === 'drawio' ? kinds.toReversed() : kinds;
}

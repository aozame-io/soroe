/** Opens and saves a drawing in any of the forms. */
import type { Diagram, DiagramFormat } from '../model';
import { DiagramError } from './error';
import { isOwn, readOwn } from './ownRead';
import { writeOwn } from './ownWrite';
import { isPng, textInPng } from './pngText';
import { readDrawio } from './read';
import { writeDrawio } from './write';

/** The end of the name and the type of the files in each form. */
export const DIAGRAM_FILES = {
  json: { extension: '.soroe', type: 'application/vnd.soroe+json' },
  drawio: { extension: '.drawio', type: 'application/vnd.jgraph.mxfile' },
} as const satisfies Record<DiagramFormat, { extension: string; type: string }>;

/** The name of the text in a PNG file that holds the drawing, in the way of `encodeURIComponent`. */
export const PNG_NAME = 'mxfile';

async function textOf(file: Blob): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!isPng(bytes)) return new TextDecoder().decode(bytes);
  const inside = await textInPng(bytes, PNG_NAME);
  if (inside === undefined) throw new DiagramError('a picture without a drawing in it');
  try {
    return decodeURIComponent(inside);
  } catch (error) {
    throw new DiagramError('the drawing in the picture is damaged', { cause: error });
  }
}

/**
 * Reads a drawing in the form of our own or in that of `.drawio`: from a text, or from a file, which can also be a
 * picture that carries its drawing (`.drawio.svg`, `.drawio.png`). Throws a `DiagramError` when it is something else.
 */
export async function readDiagram(source: string | Blob): Promise<Diagram> {
  const text = typeof source === 'string' ? source : await textOf(source);
  return isOwn(text) ? readOwn(text) : readDrawio(text);
}

/** The drawing as the text of a file: in the form it was opened from, and one that began here in our own. */
export const writeDiagram = (
  diagram: Diagram,
  format: DiagramFormat = formatOf(diagram),
): string => (format === 'json' ? writeOwn(diagram) : writeDrawio(diagram));
/** The form that a drawing is saved in when nothing else is asked for. */
export const formatOf = (diagram: Diagram): DiagramFormat => diagram.format ?? 'json';

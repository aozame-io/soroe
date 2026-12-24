/** What the File menu makes of the drawing, and what it opens. */
import type { Formulas } from './draw/formulas';
import { drawPng } from './draw/png';
import { drawSvg } from './draw/svg';
import { DiagramError } from './file/error';
import { DIAGRAM_FILES, readDiagram, writeDiagram } from './file/open';
import type { Diagram, DiagramFormat } from './model';
import { saveBlob, saveText } from './save';

/** The last two are pictures that carry the drawing, so that they can be opened again. */
export type DownloadKind = DiagramFormat | 'svg' | 'png' | 'drawio.svg' | 'drawio.png';
/** What went wrong with a file, by the name of the words that say so. */
export type Failure = 'notOpened' | 'tooNew' | 'noPicture' | 'notMade' | 'noFormulas';

/** What the field for a file takes. */
export const OPENED = '.soroe,.drawio,.xml,.svg,.png';

export async function openedFile(file: Blob): Promise<Diagram | Failure> {
  try {
    return await readDiagram(file);
  } catch (error) {
    return error instanceof DiagramError && error.isNewer ? 'tooNew' : 'notOpened';
  }
}

/** Hands the drawing, or the picture of a page, to the reader. Says what went wrong, or nothing. */
export async function download(
  kind: DownloadKind,
  diagram: Diagram,
  { page, name, formulas }: { page: number; name: string; formulas: Formulas | undefined },
): Promise<Failure | undefined> {
  const embed = kind.startsWith('drawio.');
  if (kind === 'json' || kind === 'drawio') {
    const { extension, type } = DIAGRAM_FILES[kind];
    saveText(writeDiagram(diagram, kind), `${name}${extension}`, type);
  } else if (kind.endsWith('svg'))
    saveText(drawSvg(diagram, { page, embed, formulas }), `${name}.${kind}`, 'image/svg+xml');
  else {
    try {
      saveBlob(await drawPng(diagram, { page, embed, formulas }), `${name}.${kind}`);
    } catch {
      return 'notMade';
    }
  }
  return undefined;
}

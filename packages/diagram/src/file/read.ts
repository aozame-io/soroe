/** Opens a `.drawio` file. Everything in it that we do not know is kept, and is written back. */
import { newDiagram, newId, type Diagram, type Page, type Thing } from '../model';
import { colorOf } from './color';
import { inflated } from './deflate';
import { DiagramError } from './error';
import { numberOf } from './find';
import { keptOf, readCell } from './readCell';
import { rulesIn } from './rules';
import { soundThings } from './sound';
import { elementsOf, parseXml, textIn, XmlError, type XmlElement } from './xml';

const thingsOf = (root: XmlElement | undefined): Thing[] =>
  soundThings(
    (root === undefined ? [] : elementsOf(root)).flatMap((element) => {
      const kept = keptOf(element);
      return kept === undefined ? [] : [readCell(kept)];
    }),
  );

async function pageOf(page: XmlElement, at: number): Promise<Page> {
  const [inside] = elementsOf(page, 'mxGraphModel');
  const packed = textIn(page).trim();
  const model =
    inside ??
    (packed === ''
      ? { name: 'mxGraphModel', attrs: {}, children: [] }
      : parseXml(packed.startsWith('<') ? packed : await inflated(packed)));
  const [root] = elementsOf(model, 'root');
  const things = thingsOf(root);
  return {
    id: page.attrs['id'] ?? newId(),
    name: page.attrs['name'] ?? `Page-${String(at + 1)}`,
    things,
    grid: model.attrs['grid'] !== '0',
    gridSize: Math.max(1, numberOf(model.attrs['gridSize'], 10)),
    background: colorOf(model.attrs['background']),
    math: model.attrs['math'] === '1' ? true : undefined,
    rules: rulesIn(things[0]?.kept?.around),
    kept: { page, model, root },
  };
}

async function read(text: string): Promise<Diagram> {
  const file = parseXml(text);
  if (file.name === 'mxfile') {
    const pages = await Promise.all(elementsOf(file, 'diagram').map(pageOf));
    return pages.length === 0 ? newDiagram() : { pages, kept: file };
  }
  if (file.name === 'mxGraphModel')
    return {
      pages: [await pageOf({ name: 'diagram', attrs: {}, children: [file] }, 0)],
      kept: undefined,
    };
  // A picture saved with its drawing in it (`.drawio.svg`)
  const content = file.name === 'svg' ? file.attrs['content'] : undefined;
  if (content !== undefined) return read(content);
  throw new DiagramError(`not a drawing: <${file.name}>`);
}

/**
 * Reads the text of a `.drawio` file, short or plain, or of a `.drawio.svg`. Throws a `DiagramError` when it is
 * something else. An empty text is an empty drawing.
 */
export async function readDrawio(text: string): Promise<Diagram> {
  try {
    const diagram = text.trim() === '' ? newDiagram() : await read(text);
    return { ...diagram, format: 'drawio' };
  } catch (error) {
    if (error instanceof DiagramError) throw error;
    throw new DiagramError(error instanceof XmlError ? error.message : 'the drawing is damaged', {
      cause: error,
    });
  }
}

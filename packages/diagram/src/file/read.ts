/** Opens a `.drawio` file. Everything in it that we do not know is kept, and is written back. */
import { newDiagram, newId, newLayer, type Diagram, type Page, type Thing } from '../model';
import { colorOf } from './color';
import { inflated } from './deflate';
import { numberOf, readCell } from './readCell';
import { elementsOf, parseXml, textIn, XmlError, type XmlElement } from './xml';

/** The text is no drawing: no XML, or XML of something else. */
export class DiagramError extends Error {
  override name = 'DiagramError';
}

const CARRIERS = new Set(['object', 'UserObject']);

function thingOf(element: XmlElement): Thing | undefined {
  if (element.name === 'mxCell') return readCell({ cell: element, around: undefined });
  if (!CARRIERS.has(element.name)) return undefined;
  const [cell] = elementsOf(element, 'mxCell');
  return cell === undefined ? undefined : readCell({ cell, around: element });
}

function thingsOf(root: XmlElement | undefined): Thing[] {
  const ids = new Set<string>();
  const things: Thing[] = [];
  for (const element of root === undefined ? [] : elementsOf(root)) {
    const thing = thingOf(element);
    if (thing === undefined) continue;
    // Two of one id cannot be told apart: the first keeps it
    const id = thing.id === '' || ids.has(thing.id) ? newId() : thing.id;
    ids.add(id);
    things.push(id === thing.id ? thing : { ...thing, id });
  }
  return things;
}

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
    things: things.some((thing) => thing.kind === 'layer') ? things : [newLayer(), ...things],
    grid: model.attrs['grid'] !== '0',
    gridSize: Math.max(1, numberOf(model.attrs['gridSize'], 10)),
    background: colorOf(model.attrs['background']),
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
  if (text.trim() === '') return newDiagram();
  try {
    return await read(text);
  } catch (error) {
    if (error instanceof DiagramError) throw error;
    throw new DiagramError(error instanceof XmlError ? error.message : 'the drawing is damaged', {
      cause: error,
    });
  }
}

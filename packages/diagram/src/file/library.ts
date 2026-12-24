/** Shapes of one's own, and the library files (`.xml` with `<mxlibrary>`) that they are passed on in. */
import { boundsOfAll, sceneOf } from '../draw/scene';
import { guessed } from '../draw/text';
import { newDiagram } from '../model';
import { inflated } from './deflate';
import { newShape } from './fresh';
import { DiagramError, readDrawio } from './read';
import { numberOf } from './readCell';
import { writeDrawio } from './write';
import { el, elementsOf, parseXml, textIn, writeXml } from './xml';

export type OwnShape = {
  readonly name: string;
  /** What it is made of, as the text of a `.drawio` file. */
  readonly drawing: string;
};

type Entry = Readonly<Record<string, unknown>>;
const isEntry = (value: unknown): value is Entry => typeof value === 'object' && value !== null;
const textOf = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() !== '' ? value : undefined;

/** A picture alone, which a library keeps without a drawing around it. */
function pictureDrawing(image: string, entry: Entry): string {
  const [width, height] = [entry['w'], entry['h']].map((side) => numberOf(String(side), 80));
  const diagram = newDiagram();
  const [page] = diagram.pages;
  const layer = page?.things[0]?.id;
  if (page === undefined || layer === undefined) return '';
  const box = { x: 0, y: 0, width: width ?? 80, height: height ?? 80 };
  const shape = { ...newShape('image', layer, box), image };
  return writeDrawio({ ...diagram, pages: [{ ...page, things: [...page.things, shape] }] });
}

async function shapeOf(entry: unknown, at: number): Promise<OwnShape | undefined> {
  if (!isEntry(entry)) return undefined;
  const name = textOf(entry['title']) ?? String(at + 1);
  const [xml, data] = [textOf(entry['xml']), textOf(entry['data'])];
  if (xml === undefined)
    return data?.startsWith('data:image/') === true
      ? { name, drawing: pictureDrawing(data, entry) }
      : undefined;
  try {
    const drawing = xml.trim().startsWith('<') ? xml : await inflated(xml);
    // Only to know that it can be opened
    await readDrawio(drawing);
    return { name, drawing };
  } catch {
    return undefined;
  }
}

/** Reads a library. An entry that is no drawing is left out; a text that is no library throws a `DiagramError`. */
export async function readLibrary(text: string): Promise<OwnShape[]> {
  let entries: unknown;
  try {
    const file = parseXml(text);
    if (file.name === 'mxlibrary') entries = JSON.parse(textIn(file));
  } catch (error) {
    throw new DiagramError('not a library of shapes', { cause: error });
  }
  if (!Array.isArray(entries)) throw new DiagramError('not a library of shapes');
  const shapes = await Promise.all(entries.map(shapeOf));
  return shapes.filter((shape) => shape !== undefined);
}

async function entryOf({ name, drawing }: OwnShape): Promise<Entry> {
  const diagram = await readDrawio(drawing);
  const [page] = diagram.pages;
  const bounds =
    page === undefined ? undefined : boundsOfAll(sceneOf(page, { measure: guessed, live: false }));
  const [sheet] = elementsOf(parseXml(writeDrawio(diagram)), 'diagram');
  const [model] = sheet === undefined ? [] : elementsOf(sheet, 'mxGraphModel');
  return {
    xml: model === undefined ? drawing : writeXml(model),
    w: Math.round(bounds?.width ?? 0),
    h: Math.round(bounds?.height ?? 0),
    title: name,
  };
}

/** Writes shapes as a library file, which diagrams.net opens too. */
export async function writeLibrary(shapes: readonly OwnShape[]): Promise<string> {
  const entries = await Promise.all(shapes.map(entryOf));
  return writeXml(el('mxlibrary', {}, [JSON.stringify(entries)]));
}

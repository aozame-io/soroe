/** Shapes of one's own, and the library files (`.xml` with `<mxlibrary>`) that they are passed on in. */
import { boxAround } from '../canvas/geometry';
import type { Size } from '../canvas/view';
import { boundsOfAll, sceneOf } from '../draw/scene';
import { guessed } from '../draw/text';
import { moved } from '../editor/edits';
import { newDiagram, type Diagram, type Page } from '../model';
import { cornersOn } from '../shapes/place';
import { inflated } from './deflate';
import { DiagramError } from './error';
import { newShape } from './fresh';
import { readDrawio } from './read';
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

async function opened(drawing: string): Promise<Diagram | undefined> {
  try {
    return await readDrawio(drawing);
  } catch {
    return undefined;
  }
}
/** The text of an entry as it is, or unpacked. */
async function unpacked(xml: string): Promise<string | undefined> {
  if (xml.trim().startsWith('<')) return xml;
  try {
    return await inflated(xml);
  } catch {
    return undefined;
  }
}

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
  const drawing = await unpacked(xml);
  return drawing === undefined || (await opened(drawing)) === undefined
    ? undefined
    : { name, drawing };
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

/** The page with everything moved into its corner, and how large that is together. */
function inCorner(page: Page): { page: Page; size: Size } {
  const scene = sceneOf(page, { measure: guessed, live: false });
  const bounds = boundsOfAll(scene) ?? { x: 0, y: 0, width: 0, height: 0 };
  const corner = boxAround([...scene.placed.values()].flatMap(cornersOn)) ?? bounds;
  const ids = page.things.filter((thing) => thing.kind !== 'layer').map((thing) => thing.id);
  return { page: moved(page, ids, { x: -corner.x, y: -corner.y }), size: bounds };
}

async function entryOf({ name, drawing }: OwnShape): Promise<Entry | undefined> {
  const diagram = await opened(drawing);
  const [first] = diagram?.pages ?? [];
  if (diagram === undefined || first === undefined) return undefined;
  const { page, size } = inCorner(first);
  const [sheet] = elementsOf(parseXml(writeDrawio({ ...diagram, pages: [page] })), 'diagram');
  const [model] = sheet === undefined ? [] : elementsOf(sheet, 'mxGraphModel');
  return {
    xml: model === undefined ? drawing : writeXml(model),
    w: Math.round(size.width),
    h: Math.round(size.height),
    title: name,
  };
}

/** Writes shapes as a library file, which diagrams.net opens too. One whose drawing cannot be read is left out. */
export async function writeLibrary(shapes: readonly OwnShape[]): Promise<string> {
  const entries = await Promise.all(shapes.map(entryOf));
  const known = entries.filter((entry) => entry !== undefined);
  return writeXml(el('mxlibrary', {}, [JSON.stringify(known)]));
}

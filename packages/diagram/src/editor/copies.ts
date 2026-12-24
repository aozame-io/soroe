/** Copies of things: in the page, and through the clipboard as a `.drawio` text, which other programs read too. */
import type { Box, Point } from '../canvas/geometry';
import { sceneOf } from '../draw/scene';
import { guessed } from '../draw/text';
import { readDrawio } from '../file/read';
import { writeDrawio } from '../file/write';
import type { End, Line, Page, Shape, Thing } from '../model';
import { around, familyOf, placeOf } from '../shapes/place';
import { copied, inserted, moved, renamed } from './edits';
import { wholeTables } from './tableEdits';

/** The things that were chosen themselves, and not something they lie in. For a cell that is its table. */
export function topmost(page: Page, ids: readonly string[]): string[] {
  const family = familyOf(page.things);
  const whole = wholeTables(family, ids);
  const chosen = new Set(whole);
  return whole.filter((id) => {
    const thing = family.byId.get(id);
    return thing !== undefined && !around(family, thing).some((outer) => chosen.has(outer.id));
  });
}

const standing = (shape: Shape, box: Box, rotation: number): Shape => ({
  ...shape,
  box,
  rotation,
  placed: undefined,
});
/** A line with its ends where they are on the sheet, for those whose shapes do not come along. */
function untied(line: Line, points: readonly Point[], comes: (id: string) => boolean): Line {
  const free = (end: End, point: Point | undefined): End =>
    end.thing === undefined || point === undefined || comes(end.thing)
      ? end
      : { thing: undefined, at: undefined, point };
  return { ...line, from: free(line.from, points[0]), to: free(line.to, points.at(-1)) };
}
const within = (thing: Thing, parent: string): Thing => ({ ...thing, parent });

/** What is copied, with the chosen ones where they stand on the sheet and not in what they lay in. */
function loose(page: Page, ids: readonly string[]): Thing[] {
  const family = familyOf(page.things);
  const top = new Set(topmost(page, ids));
  const things = copied(page, [...top]);
  const coming = new Set(things.map((thing) => thing.id));
  const { lines, placed } = sceneOf(page, { measure: guessed, live: false });
  return things.map((thing) => {
    if (thing.kind === 'line')
      return untied(thing, lines.get(thing.id)?.points ?? [], (id) => coming.has(id));
    if (thing.kind !== 'shape' || !top.has(thing.id)) return thing;
    const outer = around(family, thing);
    if (outer.every((one) => one.kind === 'layer')) return thing;
    // Hidden things are not in the scene. Where a text on a line is, only the scene knows
    const { box, rotation } = placed.get(thing.id) ?? placeOf(family, thing);
    return standing(thing, box, rotation);
  });
}

/** The page with a second one of each chosen thing in front, moved by `by`. */
export function copyOf(
  page: Page,
  ids: readonly string[],
  by: Point,
  layer: string,
): { page: Page; ids: string[] } {
  return copiedInto(page, loose(page, ids), by, layer);
}

/** The page with copies of things from this page or another. */
export function copiedInto(
  page: Page,
  things: readonly Thing[],
  by: Point,
  layer: string,
): { page: Page; ids: string[] } {
  const inside = new Set(things.map((thing) => thing.id));
  const fresh = renamed(things, layer);
  const tops = fresh
    .filter((_, i) => !inside.has(things[i]?.parent ?? ''))
    .map((thing) => thing.id);
  return { page: moved(inserted(page, fresh), tops, by), ids: tops };
}

/** The chosen things as a file of their own. */
export function toClipboard(page: Page, ids: readonly string[], layer: string): string {
  const layers = page.things.filter((thing) => thing.kind === 'layer');
  const inside = loose(page, ids);
  const known = new Set(inside.map((thing) => thing.id));
  const things = inside.map((thing) =>
    known.has(thing.parent ?? '') ? thing : within(thing, layer),
  );
  return writeDrawio({
    pages: [{ ...page, kept: undefined, things: [...layers, ...things] }],
    kept: undefined,
  });
}

const isDrawing = (text: string): boolean => /^\s*<(?:mxGraphModel|mxfile)[\s>]/u.test(text);
/** Some programs copy their drawings percent-encoded. */
function plainOf(text: string): string {
  if (!/^\s*%3C(?:mxGraphModel|mxfile)/iu.test(text)) return text;
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

/** The things in a copied text, or nothing when it is some other text. */
export async function fromClipboard(text: string): Promise<Thing[] | undefined> {
  const file = plainOf(text);
  if (!isDrawing(file)) return undefined;
  const { pages } = await readDrawio(file);
  return (pages[0]?.things ?? []).filter((thing) => thing.kind !== 'layer');
}

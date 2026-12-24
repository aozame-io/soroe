/** The layers of a page: which there are, and what is done with them. */
import { newLayer, richOf, type Layer, type Page, type Thing } from '../model';
import { familyOf, isOnLine } from '../shapes/place';
import { topmost } from './copies';
import { inserted } from './edits';
import { onSheet } from './groups';

/** The layers that hold things, from the back to the front, without the one that only holds the others. */
export function layersOf(page: Page): Layer[] {
  const { within } = familyOf(page.things);
  return page.things.filter(
    (thing): thing is Layer =>
      thing.kind === 'layer' && (within.get(thing.id) ?? []).every((one) => one.kind !== 'layer'),
  );
}
const isOpen = ({ hidden, locked }: Layer): boolean => !hidden && !locked;

/** The layer that new things go into: the wanted one, or the front one that can be seen and changed. */
export function layerOf(page: Page, wanted?: string): string {
  const layers = layersOf(page);
  const open = layers.filter(isOpen);
  return (open.find(({ id }) => id === wanted) ?? open.at(-1) ?? layers.at(-1))?.id ?? '';
}

export function withLayer(page: Page, name: string): { page: Page; id: string } {
  const parent = layersOf(page)[0]?.parent;
  const layer: Layer = { ...newLayer(), parent, text: richOf(name) };
  return { page: inserted(page, [layer]), id: layer.id };
}

const within = (thing: Thing, parent: string): Thing => ({ ...thing, parent });

/**
 * Puts things on another layer, in front of what is there. They stay where they are on the sheet, and a text on a line
 * stays on its line.
 */
export function movedToLayer(page: Page, ids: readonly string[], layer: string): Page {
  const family = familyOf(page.things);
  const going = new Set(
    topmost(page, ids).filter((id) => {
      const thing = family.byId.get(id);
      return (
        thing !== undefined &&
        thing.kind !== 'layer' &&
        thing.parent !== layer &&
        !isOnLine(family, thing)
      );
    }),
  );
  if (going.size === 0) return page;
  const things = page.things.filter((thing) => going.has(thing.id));
  return {
    ...page,
    things: [
      ...page.things.filter((thing) => !going.has(thing.id)),
      ...things.map((thing) => within(onSheet(family, thing), layer)),
    ],
  };
}

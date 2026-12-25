/** What is seen of a drag: the item that follows the pointer, and the room that the others make. */
import { comeFrom, restingBox, seenBox, type Box, type Gap, type Point } from './boxes';
import { ITEM } from './names';
import { allIn, boxOf } from './page';

const OWN = 'data-drag-own';
/** What a drag puts in the page itself, which no app has drawn. */
const isOwn = (node: Node): boolean => node instanceof Element && node.hasAttribute(OWN);

/** Whether the app has changed what is on the page, and not only the drag. */
export const isByApp = (changes: readonly MutationRecord[]): boolean =>
  changes.some(({ addedNodes, removedNodes }) =>
    [...addedNodes, ...removedNodes].some((node) => !isOwn(node)),
  );

/** A copy that only shows: no ids, no part of the area, nothing to press or to read. */
function copyOf(item: HTMLElement): HTMLElement {
  const copy = document.importNode(item, true);
  [copy, ...copy.querySelectorAll<HTMLElement>('*')].forEach((el) => {
    el.getAttributeNames().forEach((name) => {
      if (name === 'id' || name === 'name' || /^data-dr(?:ag|op)/u.test(name))
        el.removeAttribute(name);
    });
  });
  // A copied canvas is empty
  const drawn = item.querySelectorAll('canvas');
  [...copy.querySelectorAll('canvas').entries()].forEach(([at, canvas]) => {
    const from = drawn[at];
    if (from !== undefined && from.width > 0 && from.height > 0)
      canvas.getContext('2d')?.drawImage(from, 0, 0);
  });
  copy.inert = true;
  copy.setAttribute('aria-hidden', 'true');
  return copy;
}

export type Preview = {
  to: (point: Point) => void;
  refuse: (isRefused: boolean) => void;
  /** Goes to a box and is gone then. */
  land: (box: Box | undefined, duration: number, landed: () => void) => void;
  remove: () => void;
  /** Where its top left corner is. */
  corner: () => Point;
};

/** The title of an item, beside the pointer: the cells of a row have no widths outside of its table. */
function chipOf(title: string): HTMLElement {
  const chip = document.createElement('div');
  chip.textContent = title;
  chip.dataset['dragChip'] = '';
  chip.setAttribute('aria-hidden', 'true');
  return chip;
}
/** How far a chip is from the pointer, in px. */
const BESIDE = 12;

export type Held = {
  item: HTMLElement;
  /** Where the pointer took it. */
  at: Point;
  /** How many go along. */
  count: number;
  /** Shows this text in place of a copy of the item. */
  chip: string | undefined;
};

/** The item under the pointer, held where it was taken. Over everything else, so no box cuts it off. */
export function showPreview(root: HTMLElement, { item, at, count, chip }: Held): Preview {
  const from =
    chip === undefined
      ? restingBox(item)
      : { left: at.x + BESIDE, right: at.x + BESIDE, top: at.y + BESIDE, bottom: at.y + BESIDE };
  const host = document.createElement('div');
  host.setAttribute(OWN, '');
  host.dataset['dragPreview'] = '';
  if (count > 1) host.dataset['dragCount'] = String(count);
  host.popover = 'manual';
  Object.assign(host.style, {
    position: 'fixed',
    inset: 'auto',
    left: `${from.left}px`,
    top: `${from.top}px`,
    width: chip === undefined ? `${from.right - from.left}px` : 'max-content',
    height: chip === undefined ? `${from.bottom - from.top}px` : 'auto',
    boxSizing: 'border-box',
    margin: '0',
    padding: '0',
    border: '0',
    background: 'none',
    overflow: 'visible',
    pointerEvents: 'none',
  });
  const copy = chip === undefined ? copyOf(item) : chipOf(chip);
  Object.assign(copy.style, {
    position: 'static',
    width: '100%',
    height: '100%',
    margin: '0',
    boxSizing: 'border-box',
    listStyle: 'none',
  });
  host.append(copy);
  root.append(host);
  // Not in every DOM, whatever the types say
  if ('showPopover' in host) host.showPopover();
  let by = { x: 0, y: 0 };
  const remove = (): void => host.remove();
  return {
    to: ({ x, y }) => {
      by = { x: x - at.x, y: y - at.y };
      host.style.translate = `${by.x}px ${by.y}px`;
    },
    refuse: (isRefused) => {
      host.toggleAttribute('data-drag-refused', isRefused);
    },
    corner: () => ({ x: from.left + by.x, y: from.top + by.y }),
    remove,
    land: (box, duration, landed) => {
      const end = (): void => {
        remove();
        landed();
      };
      if (duration <= 0 || !('animate' in host)) {
        end();
        return;
      }
      host.dataset['dragLanding'] = '';
      const last: Keyframe =
        box === undefined || chip !== undefined
          ? { opacity: 0, scale: 0.8 }
          : {
              translate: `${box.left - from.left}px ${box.top - from.top}px`,
              // As wide as it is there: a card may land in a wider column
              width: `${box.right - box.left}px`,
              height: `${box.bottom - box.top}px`,
            };
      host.animate([last], { duration, easing: 'ease-out', fill: 'forwards' });
      // Not `finished`: in a tab that is not seen the clock of animations may stand still
      setTimeout(end, duration);
    },
  };
}

/** More than this do not glide: nobody could follow them, and it would take too long. */
export const MOST = 200;

export type Places = ReadonlyMap<string, Box>;
const idOf = (item: HTMLElement): string => item.dataset['dragItem'] ?? '';
export const placesOf = (items: readonly HTMLElement[]): Places => {
  if (items.length > MOST) return new Map();
  const drawn = items.filter((item) => item.style.display !== 'none');
  return new Map(drawn.map((item) => [idOf(item), seenBox(item)]));
};

/** Lets items come from where they were seen. */
export function glideFrom(items: readonly HTMLElement[], before: Places, duration: number): void {
  const known = items.flatMap((item) => {
    const from = before.get(idOf(item));
    return from === undefined ? [] : [[item, from] as const];
  });
  comeFrom(new Map(known), duration);
}

/** The room that a list makes: a faint copy of the item, so it is as large as the item will be there. */
export type Room = {
  /** Takes the place of the item, while `hide` takes that and all that go along out of the way. */
  open: (hide: () => void) => void;
  /** Before the item at `gap` of those that stay in the list. */
  put: (list: HTMLElement, staying: readonly HTMLElement[], gap: number) => void;
  /** Where the item came from. */
  back: () => void;
  remove: () => void;
};

export function makeRoom(root: HTMLElement, item: HTMLElement, duration: () => number): Room {
  const room = copyOf(item);
  room.setAttribute(OWN, '');
  room.dataset['dragRoom'] = '';
  Object.assign(room.style, { opacity: '0.35', pointerEvents: 'none' });
  /** Of a long list, only those around the room are seen to make way. */
  const near = (): HTMLElement[] => {
    const all = allIn(root, ITEM);
    if (all.length <= MOST) return all;
    const around = room.isConnected
      ? [room.previousElementSibling, room.nextElementSibling]
      : [item];
    const at = around
      .map((el) => (el instanceof HTMLElement ? all.indexOf(el) : -1))
      .find((found) => found !== -1);
    return at === undefined ? [] : all.slice(Math.max(0, at - MOST / 4), at + MOST / 4);
  };
  const change = (how: () => void): void => {
    const before = near().map((one) => [one, seenBox(one)] as const);
    how();
    comeFrom(new Map(before.filter(([one]) => one.dataset['dragging'] === undefined)), duration());
  };
  const place = (box: Element, next: ChildNode | null): void => {
    if (room.parentNode === box && (room.nextSibling === next || next === room)) return;
    change(() => {
      if (next === null) box.append(room);
      else next.before(room);
    });
  };
  return {
    open: (hide) =>
      change(() => {
        item.before(room);
        hide();
      }),
    put: (list, staying, gap) => {
      const next = staying[gap] ?? staying.at(-1)?.nextSibling ?? null;
      place(staying[0]?.parentElement ?? boxOf(list, []), next);
    },
    back: () => {
      if (item.parentElement !== null) place(item.parentElement, item);
    },
    remove: () => room.remove(),
  };
}

/** A line where the item would go, for lists that make no room. */
export function markLine(list: HTMLElement, gap: Gap): void {
  if (gap.beside === undefined) list.dataset['dragLine'] = 'into';
  else if (gap.beside instanceof HTMLElement) gap.beside.dataset['dragLine'] = gap.side;
}

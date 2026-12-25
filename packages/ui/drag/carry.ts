/** One drag, from the press until what was dragged is in its place. */
import { farFrom, gapAt, restingBox, type Box, type Gap, type Point } from './boxes';
import { whenDrawn } from './changes';
import { edgeScroll } from './edges';
import { dress, hold, skipClick } from './elements';
import { follow, type Press } from './follow';
import {
  attribute,
  isInItem,
  isInMiddle,
  isInRows,
  isInTable,
  isList,
  isPlace,
  isRtl,
  itemsOf,
  itemsWith,
  itemWith,
  listOf,
  nearestOf,
  scopeOf,
  titleOf,
} from './page';
import { isByApp, makeRoom, markLine, MOST, showPreview, type Preview, type Room } from './show';
import type { Shared, Target } from './types';

/** How long an app has to draw what was dropped, before it goes back, in ms. */
const DRAWN_WITHIN = 120;

/** What the pointer is over. `refused`: something is there, and does not take it. */
type Found = {
  target: Target | undefined;
  gap?: Gap;
  /** The items that stay in the list, where it makes room. */
  shown?: HTMLElement[];
  refused: boolean;
};

const isBefore = (one: Element, other: Element | null): boolean =>
  other !== null && (one.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

export function carry(
  shared: Shared,
  item: HTMLElement,
  press: Press,
  isLifted: boolean,
  ended: () => void,
): () => void {
  const { root, options, listsFor, allows, duration } = shared;
  const isLine = options().look === 'line';
  const own = listOf(item);
  const isTable = own !== null && isInTable(own);
  const ids = shared.idsWith(item);
  let taken = new Set<HTMLElement>();
  const undo: (() => void)[] = [];
  let preview: Preview | undefined;
  let room: Room | undefined;
  let marked: HTMLElement[] = [];
  let found: Found = { target: undefined, refused: false };
  let point: Point = press;
  let isUp = false;

  const unmark = (): void => {
    marked.forEach((el) => {
      delete el.dataset['dragLine'];
      delete el.dataset['dragOver'];
      delete el.dataset['dragRefused'];
    });
    marked = [];
  };
  const mark = (el: HTMLElement, name: 'dragOver' | 'dragRefused'): void => {
    el.dataset[name] = '';
    marked.push(el);
  };

  /** The items of each list the drag has been over: to read ten thousand on each move takes too long. */
  const known = new Map<HTMLElement, HTMLElement[]>();
  const itemsNow = (list: HTMLElement): HTMLElement[] => {
    const items = known.get(list) ?? itemsOf(list);
    known.set(list, items);
    return items;
  };
  const changes = new MutationObserver((records) => {
    if (isByApp(records)) known.clear();
  });

  /** What goes along leaves its place. */
  const hide = (): void => {
    // Something from a palette stays where it is: a new one goes from there
    const isFromPalette = own === null && item.parentElement?.closest('[data-drop-place]') === null;
    const active = scopeOf(root).activeElement;
    const lists = new Map([...taken].map((el) => [el, listOf(el)]));
    // Read before anything changes: else the browser would lay the page out again for each
    const tables = new Set(
      [...new Set(lists.values())].filter((list) => list !== null && isInTable(list)),
    );
    lists.forEach((list, el) => {
      el.dataset['dragging'] = '';
      undo.push(() => {
        delete el.dataset['dragging'];
      });
      // A row of a table only fades: out of the table, its cells would lose their widths
      if (isLine || isFromPalette || tables.has(list)) return;
      // Out of the way, but there: it still has the finger, or the focus, and glides from there. Of
      // so many that none glides, the others go: thousands above each other take the browser long
      const isNeeded = lists.size <= MOST || el === item || list === null || el.contains(active);
      const unseen = list === null ? { opacity: '0' } : { opacity: '0', position: 'absolute' };
      undo.push(dress(el, isNeeded ? unseen : { display: 'none' }));
    });
  };
  const lift = (): void => {
    isUp = true;
    changes.observe(root, { childList: true, subtree: true });
    document.getSelection()?.removeAllRanges();
    taken = new Set(itemsWith(root, ids));
    if (!isLine) {
      const chip = isTable ? titleOf(item) : undefined;
      preview = showPreview(root, { item, at: press, count: ids.length, chip });
      if (own !== null && !isTable) room = makeRoom(root, item, duration);
    }
    if (room === undefined) hide();
    else room.open(hide);
    root.dataset['dragActive'] = '';
    undo.push(() => {
      delete root.dataset['dragActive'];
    });
  };

  const inList = (list: HTMLElement): Found => {
    const items = itemsNow(list);
    const isOut = room !== undefined;
    const shown = isOut ? items.filter((one) => !taken.has(one)) : items;
    const roomNow = isOut ? list.querySelector<HTMLElement>('[data-drag-room]') : null;
    const inRows = isInRows(list, items);
    // Over the room it has already: it goes there
    const roomBox = roomNow === null ? undefined : restingBox(roomNow);
    if (roomBox !== undefined && inRows && farFrom(roomBox, point) === 0) return found;
    const making =
      roomBox && inRows
        ? {
            index: shown.filter((one) => isBefore(one, roomNow)).length,
            width: roomBox.right - roomBox.left,
          }
        : undefined;
    const gap = gapAt(shown, point, { inRows, rtl: isRtl(list), room: making });
    const index = isOut
      ? gap.index
      : shown.slice(0, gap.index).filter((one) => !taken.has(one)).length;
    return { target: { list, index }, gap, shown, refused: false };
  };
  const onPlace = (place: HTMLElement): Found => {
    const box = place.getBoundingClientRect();
    const corner = preview?.corner() ?? point;
    const at = {
      x: Math.round(corner.x - box.left - place.clientLeft + place.scrollLeft),
      y: Math.round(corner.y - box.top - place.clientTop + place.scrollTop),
    };
    return { target: { place, at }, refused: false };
  };
  const find = (hit: Element | null): Found => {
    const lists = listsFor(item, ids);
    const group = attribute(own ?? item, 'drag-group');
    let refusing: HTMLElement | undefined;
    // oxlint-disable-next-line no-restricted-syntax -- walks outward, and stops at the first place or list that takes it
    for (let el = hit; el !== null && root.contains(el); el = el.parentElement) {
      if (!(el instanceof HTMLElement)) continue;
      if (
        isPlace(el) &&
        options().onDrop !== undefined &&
        (!isInItem(el) || isInMiddle(el, point))
      ) {
        if (allows(ids, el)) return onPlace(el);
        // In a list, one that takes nothing is an item like any other
        if (!isInItem(el)) refusing ??= el;
      }
      if (!isList(el) || attribute(el, 'drag-group') !== group) continue;
      if (lists.includes(el)) return refusing ? { target: undefined, refused: true } : inList(el);
      if (![...taken].some((one) => one.contains(el))) refusing ??= el;
    }
    if (refusing !== undefined) {
      mark(refusing, 'dragRefused');
      return { target: undefined, refused: true };
    }
    // Beside all of them, the nearest one takes it: nobody drags along a line
    if (own === null) return { target: undefined, refused: false };
    const nearest = nearestOf(lists, point, itemsNow);
    return nearest === undefined ? { target: undefined, refused: false } : inList(nearest);
  };
  /** Whether something scrolled since the marks were set. */
  let isScrolled = false;
  const scrolled = (): void => {
    isScrolled = true;
  };
  const update = (): void => {
    isScrolled = false;
    preview?.to(point);
    const scope = scopeOf(root);
    // Not in every DOM, whatever the types say
    const hit = 'elementFromPoint' in scope ? scope.elementFromPoint(point.x, point.y) : null;
    unmark();
    found = find(hit);
    const { target, gap, shown = [], refused } = found;
    preview?.refuse(refused);
    if (target !== undefined && 'list' in target) {
      mark(target.list, 'dragOver');
      if (room !== undefined) room.put(target.list, shown, target.index);
      else if (gap !== undefined) {
        markLine(target.list, gap);
        if (gap.beside instanceof HTMLElement) marked.push(gap.beside);
      }
    } else {
      if (target !== undefined) mark(target.place, 'dragOver');
      room?.back();
    }
    scroll.at(point, target === undefined ? hit : 'list' in target ? target.list : target.place);
  };
  const scroll = edgeScroll(update);

  /** Takes the drag off the page. The item stays unseen until its picture has landed on it. */
  const clear = (): void => {
    room?.remove();
    undo.splice(0).forEach((back) => {
      back();
    });
  };
  const land = (): void => {
    const now = itemWith(root, ids[0] ?? '') ?? (item.isConnected ? item : undefined);
    const lead = itemWith(root, attribute(item, 'drag-item')) ?? now;
    const box: Box | undefined = lead && restingBox(lead);
    // Only a picture of it lands on it: the title of a row fades where it is
    const isPictured = lead !== undefined && preview !== undefined && !isTable;
    const show = isPictured && duration() > 0 ? dress(lead, { opacity: '0' }) : undefined;
    preview?.land(box, duration(), () => show?.());
  };
  const done = (): boolean => {
    clear();
    land();
    return true;
  };
  const finish = (isDropped: boolean): void => {
    scroll.stop();
    removeEventListener('dragstart', hold, true);
    removeEventListener('selectstart', hold, true);
    removeEventListener('scroll', scrolled, true);
    if (!isUp) {
      ended();
      return;
    }
    changes.disconnect();
    skipClick();
    unmark();
    delete root.dataset['dragActive'];
    const { target } = found;
    preview?.refuse(false);
    if (!isDropped || target === undefined) room?.back();
    let isWaiting = false;
    if (isDropped && target !== undefined) {
      // The room stays until the app has drawn the item there, else the list would jump
      const stop = whenDrawn(root, DRAWN_WITHIN, done);
      isWaiting = shared.commit(item, ids, target);
      if (!isWaiting) stop();
    }
    if (!isWaiting) done();
    ended();
  };
  addEventListener('dragstart', hold, true);
  addEventListener('selectstart', hold, true);
  addEventListener('scroll', scrolled, true);

  let isDropped = false;
  if (isLifted) {
    lift();
    update();
  }
  return follow(
    press,
    {
      move: (at) => {
        point = at;
        if (!isUp) lift();
        update();
      },
      drop: (at) => {
        const isSame = isUp && !isScrolled && at.x === point.x && at.y === point.y;
        point = at;
        if (!isUp) lift();
        // It goes where the marks say: the others may have glided under a pointer that rests
        if (!isSame) update();
        isDropped = true;
      },
      stop: () => finish(isDropped),
    },
    isLifted,
  );
}

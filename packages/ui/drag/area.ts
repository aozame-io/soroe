/** Makes an element a drag area: what is marked in it (names.ts) can be moved, in every way. */
import { restingBox } from './boxes';
import { carry } from './carry';
import { whenDrawn } from './changes';
import { afterHold } from './follow';
import type { DragPlace } from './move';
import { ITEM, PLACE } from './names';
import {
  allIn,
  attribute,
  handleOf,
  isInRows,
  isRtl,
  itemsOf,
  itemWith,
  labelOf,
  listOf,
  listsIn,
  placeOf,
  scopeOf,
  selectedIn,
  takenAt,
  titleOf,
} from './page';
import { english, sayOnPage, type DragWords } from './say';
import { glideFrom, placesOf, type Places } from './show';
import type { DragArea, DragChoices, DragOptions, DragStep, Shared } from './types';

/** How long an app has to draw a move, in ms. After that it has refused it. */
const TAKEN_WITHIN = 400;
/** How far a key takes an item on a canvas, in px, and with Shift. */
const [STEP, SMALL_STEP] = [10, 1];

const prefersStill = (): boolean =>
  'matchMedia' in globalThis && matchMedia('(prefers-reduced-motion: reduce)').matches;
const idOf = (el: Element): string => attribute(el, 'drag-list') || attribute(el, 'drop-place');

/** Whether an element is one of these items, or in one of them. */
const isInTaken = (el: Element, ids: readonly string[]): boolean => {
  for (let item = el.closest(ITEM); item !== null; item = item.parentElement?.closest(ITEM) ?? null)
    if (ids.includes(attribute(item, 'drag-item'))) return true;
  return false;
};
const groupFor = (item: HTMLElement): string => attribute(listOf(item) ?? item, 'drag-group');

/** The item that comes after one in its list, or before it at the end: its id. */
function neighborOf(item: HTMLElement, ids: readonly string[]): string | undefined {
  const taken = new Set(ids);
  const list = listOf(item);
  if (list === null) return undefined;
  const all = itemsOf(list);
  const at = all.indexOf(item);
  return [...all.slice(at), ...all.slice(0, at).toReversed()]
    .map((one) => attribute(one, 'drag-item'))
    .find((id) => !taken.has(id));
}

/** `options` is asked each time, so that it may change between two drags. */
export function dragArea(root: HTMLElement, options: () => DragOptions): DragArea {
  root.dataset['dragArea'] = '';
  const words = (): DragWords => options().words ?? english;
  const duration = (): number => options().duration?.() ?? (prefersStill() ? 0 : 180);
  const say = (text: string): void => (options().say ?? sayOnPage(root))(text);

  const allows: Shared['allows'] = (ids, to) =>
    !isInTaken(to, ids) && options().canDrop?.([...ids], idOf(to)) !== false;
  const listsFor: Shared['listsFor'] = (item, ids) =>
    listsIn(root).filter(
      (list) =>
        attribute(list, 'drag-group') === groupFor(item) &&
        (list === listOf(item) || allows(ids, list)),
    );
  const placesFor = (ids: readonly string[]): HTMLElement[] =>
    options().onDrop === undefined ? [] : allIn(root, PLACE).filter((place) => allows(ids, place));
  const idsWith: Shared['idsWith'] = (item) => {
    const id = attribute(item, 'drag-item');
    const selected = new Set(options().selected);
    return selected.has(id) ? selectedIn(root, selected) : [id];
  };
  /** The item that goes when this one is taken: a selected one that it is in takes it along. */
  const leadOf = (item: HTMLElement): HTMLElement => {
    const ids = idsWith(item);
    for (
      let one: Element | null = item;
      one !== null && root.contains(one);
      one = one.parentElement
    )
      if (
        one instanceof HTMLElement &&
        one.matches(ITEM) &&
        ids.includes(attribute(one, 'drag-item'))
      )
        return one;
    return item;
  };

  let forget: (() => void) | undefined;
  /** The last move, until the app has drawn it: a key that comes sooner goes on from there. */
  let asked: { id: string; to: DragPlace } | undefined;
  const placeNow = (item: HTMLElement, ids: readonly string[]): DragPlace | undefined =>
    asked?.id === attribute(item, 'drag-item') ? asked.to : placeOf(item, ids);

  /** The focus stays with the item, and the others glide to their places. */
  const settle = (item: HTMLElement, before: Places): void => {
    const id = attribute(item, 'drag-item');
    const activeNow = (): Element | null => scopeOf(root).activeElement;
    const held = activeNow();
    const isHeld = held instanceof HTMLElement && item.contains(held);
    const beside = neighborOf(item, idsWith(item));
    forget?.();
    forget = whenDrawn(root, TAKEN_WITHIN, (isLast) => {
      forget = undefined;
      asked = undefined;
      if (isLast) return true;
      const now = itemWith(root, id);
      if (before.size > 0) glideFrom(allIn(root, ITEM), before, duration());
      const active = activeNow();
      // Unless the user has already gone on
      if (!isHeld || (active !== null && active !== document.body)) return true;
      held.focus();
      // One that is gone leaves the focus to the one beside it
      const next = now ?? (beside === undefined ? undefined : itemWith(root, beside));
      if (activeNow() !== held && next !== undefined) (handleOf(next) ?? next).focus();
      return true;
    });
  };

  const commit: Shared['commit'] = (item, ids, target) => {
    const id = attribute(item, 'drag-item');
    const from = placeOf(item, ids);
    const title = ids.length > 1 ? words().several(ids.length) : titleOf(item);
    if ('place' in target) {
      const { place, at } = target;
      settle(item, new Map());
      options().onDrop?.({ ids, from, onto: idOf(place), at });
      say(words().movedOnto(title, labelOf(place)));
      return true;
    }
    const { list, index } = target;
    const own = itemsOf(list).map((one) => attribute(one, 'drag-item'));
    const [known, taken] = [new Set(own), new Set(ids)];
    const rest = own.filter((one) => !taken.has(one));
    const after = [...rest.slice(0, index), ...ids, ...rest.slice(index)];
    if (asked === undefined && after.join('\n') === own.join('\n')) return false;
    const to = { list: attribute(list, 'drag-list'), index };
    const source = listOf(item);
    settle(
      item,
      placesOf([...new Set([list, source])].flatMap((one) => (one ? itemsOf(one) : []))),
    );
    asked = { id, to };
    options().onMove?.({ ids, from, to });
    say(
      ids.every((one) => known.has(one))
        ? words().moved(title, index + 1, after.length)
        : words().movedTo(title, labelOf(list), index + 1, after.length),
    );
    return true;
  };
  const shared: Shared = { root, options, idsWith, listsFor, allows, duration, commit };

  const choices = (id: string): DragChoices => {
    const named = itemWith(root, id);
    if (named === undefined) return { previous: false, next: false, inRows: false, others: [] };
    const item = leadOf(named);
    const own = listOf(item);
    const ids = idsWith(item);
    const index = placeNow(item, ids)?.index ?? 0;
    const rest = own ? itemsOf(own).length - ids.length : 0;
    return {
      previous: own ? index > 0 : false,
      next: own ? index < rest : false,
      inRows: own ? isInRows(own) : false,
      others: [...listsFor(item, ids), ...placesFor(ids)]
        .filter((el) => el !== own)
        .map((el) => ({ id: idOf(el), label: labelOf(el) })),
    };
  };
  const move = (id: string, step: DragStep): boolean => {
    const named = itemWith(root, id);
    if (named === undefined || named.dataset['dragLocked'] !== undefined) return false;
    const item = leadOf(named);
    const ids = idsWith(item);
    const from = placeNow(item, ids);
    const lists = listsFor(item, ids);
    const list = lists.find(
      (one) => idOf(one) === (typeof step === 'string' ? from?.list : step.to),
    );
    const taken = new Set(ids);
    const count = list
      ? itemsOf(list).filter((one) => !taken.has(attribute(one, 'drag-item'))).length
      : 0;
    if (typeof step !== 'string') {
      const place = placesFor(ids).find((one) => idOf(one) === step.to);
      if (list) return commit(item, ids, { list, index: Math.min(from?.index ?? count, count) });
      return place ? commit(item, ids, { place, at: { x: 0, y: 0 } }) : false;
    }
    if (list === undefined || from === undefined) return false;
    const index = { previous: from.index - 1, next: from.index + 1, first: 0, last: count }[step];
    if (index < 0 || index > count || index === from.index) return false;
    return commit(item, ids, { list, index });
  };

  /** The step an arrow takes. Across the items it leads to the list beside. */
  const stepFor = (key: string, item: HTMLElement): DragStep | undefined => {
    const list = listOf(item);
    if (list === null) return undefined;
    if (key === 'Home') return 'first';
    if (key === 'End') return 'last';
    const back = isRtl(root) ? 'ArrowRight' : 'ArrowLeft';
    const by = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: 0, ArrowRight: 0 }[key];
    if (by === undefined) return undefined;
    const isAside = by === 0;
    const direction = isAside ? (key === back ? -1 : 1) : by;
    const ids = idsWith(item);
    const lists = listsFor(item, ids);
    if (isAside === isInRows(list) || (!isAside && lists.length === 1))
      return direction < 0 ? 'previous' : 'next';
    const now = placeNow(item, ids)?.list;
    const next = lists[lists.findIndex((one) => idOf(one) === now) + direction];
    return next === undefined ? undefined : { to: idOf(next) };
  };
  /** On a canvas, where there is no order, the arrows push it. */
  const push = (e: KeyboardEvent, item: HTMLElement): void => {
    const place = item.parentElement?.closest<HTMLElement>(PLACE);
    const ids = idsWith(item);
    if (!place || !allows(ids, place)) return;
    const by = e.shiftKey ? SMALL_STEP : STEP;
    const x = { ArrowLeft: -by, ArrowRight: by }[e.key] ?? 0;
    const y = { ArrowUp: -by, ArrowDown: by }[e.key] ?? 0;
    const [box, around] = [restingBox(item), restingBox(place)];
    const at = {
      x: Math.max(0, Math.round(box.left - around.left + place.scrollLeft - place.clientLeft + x)),
      y: Math.max(0, Math.round(box.top - around.top + place.scrollTop - place.clientTop + y)),
    };
    commit(item, ids, { place, at });
  };
  const onKey = (e: KeyboardEvent): void => {
    if (e.altKey || e.ctrlKey || e.metaKey || !/^(?:Arrow|Home$|End$)/u.test(e.key)) return;
    const taken = takenAt(root, e.target);
    // An item without a handle has the keys only while it has the focus itself
    if (taken === undefined || (!taken.byHandle && e.target !== taken.item)) return;
    const item = leadOf(taken.item);
    e.preventDefault();
    e.stopPropagation();
    const step = stepFor(e.key, item);
    if (step !== undefined) move(attribute(item, 'drag-item'), step);
    else if (listOf(item) === null) push(e, item);
    itemWith(root, attribute(item, 'drag-item'))?.scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
    });
  };

  let end: (() => void) | undefined;
  /** Whether a finger moves an item now, and scrolls nothing. */
  let isHeldByFinger = false;
  const onDown = (e: PointerEvent): void => {
    const taken = e.button === 0 ? takenAt(root, e.target) : undefined;
    if (taken === undefined) return;
    end?.();
    const { byHandle } = taken;
    const item = leadOf(taken.item);
    const press = { x: e.clientX, y: e.clientY, id: e.pointerId };
    const isTouch = e.pointerType === 'touch';
    const start = (lifted: boolean): void => {
      isHeldByFinger = isTouch;
      end = carry(shared, item, press, lifted, () => {
        isHeldByFinger = false;
        end = undefined;
      });
    };
    if (!isTouch || byHandle) start(false);
    else end = afterHold(press, () => start(true));
  };
  const keep = (e: Event): void => {
    if (isHeldByFinger && e.cancelable) e.preventDefault();
  };
  root.addEventListener('pointerdown', onDown);
  root.addEventListener('keydown', onKey, true);
  // Listened to before the finger is down: Safari asks no listener that comes later
  root.addEventListener('touchmove', keep, { passive: false });
  root.addEventListener('contextmenu', keep);
  return {
    choices,
    move,
    stop: () => {
      end?.();
      forget?.();
      delete root.dataset['dragArea'];
      root.removeEventListener('pointerdown', onDown);
      root.removeEventListener('keydown', onKey, true);
      root.removeEventListener('touchmove', keep);
      root.removeEventListener('contextmenu', keep);
    },
  };
}

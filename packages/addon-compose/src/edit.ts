/** Picking, dragging and dropping on the canvas, while the panel is open. Works on the page's DOM only. */
import { type Box, indexAt, lineAt, standSideBySide } from './drop';
import { DRAG_TYPE, type Drag, type Drop } from './shared';
import type { ScreenNode } from './tree';

import css from './edit.module.css';

/** On the wrapper of every node: its id. */
export const NODE = 'data-screen-node';

/** The width of the ring, as in edit.module.css. */
const RING = 2;

type Options = {
  root: () => ScreenNode;
  holds: (id: string) => boolean;
  onSelect: (id: string) => void;
  onDrop: (drop: Drop) => void;
};

export type Editor = { select: (id: string) => void; stop: () => void };

/** The wrappers have no box of their own (`display: contents`): the box of what is in them. */
function boxOf(wrapper: Element): DOMRect {
  const range = document.createRange();
  range.selectNodeContents(wrapper);
  return range.getBoundingClientRect();
}

const wrapperOf = (id: string): Element | null =>
  document.querySelector(`[${NODE}="${CSS.escape(id)}"]`);

const closest = (target: EventTarget | null): Element | null =>
  target instanceof Element ? target.closest(`[${NODE}]`) : null;

const idOf = (wrapper: Element | null): string | undefined =>
  wrapper?.getAttribute(NODE) ?? undefined;

function readDrag(data: DataTransfer | null): Drag | undefined {
  try {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 自分の種類（DRAG_TYPE）のデータは、このアドオンだけが入れる
    return JSON.parse(data?.getData(DRAG_TYPE) ?? '') as Drag;
  } catch {
    return undefined;
  }
}

function put(el: HTMLElement, box: Box | undefined): void {
  el.hidden = box === undefined;
  if (box === undefined) return;
  Object.assign(el.style, {
    left: `${String(box.left)}px`,
    top: `${String(box.top)}px`,
    width: `${String(box.right - box.left)}px`,
    height: `${String(box.bottom - box.top)}px`,
  });
}

/** The ring is drawn around the box, so a box as large as the page would have its ring outside. */
function inView({ left, top, right, bottom }: Box): Box {
  const { clientWidth, clientHeight } = document.documentElement;
  return {
    left: Math.max(left, RING),
    top: Math.max(top, RING),
    right: Math.min(right, clientWidth - RING),
    bottom: Math.min(bottom, clientHeight - RING),
  };
}

function mark(name: string): HTMLElement {
  const el = document.createElement('div');
  el.className = css[name] ?? '';
  el.hidden = true;
  el.setAttribute('aria-hidden', 'true');
  return el;
}

/** One part alone does not show how more would stand: the styles of what holds it do. */
function laidInRow(child: Element | undefined): boolean {
  const holder = child?.parentElement;
  if (child === undefined || holder === null || holder === undefined) return false;
  const { display, flexDirection } = getComputedStyle(holder);
  if (display.includes('flex')) return flexDirection.startsWith('row');
  if (display.includes('grid')) return true;
  const inner = child.firstElementChild;
  return inner !== null && getComputedStyle(inner).display.startsWith('inline');
}

const isOurs = (event: DragEvent): boolean =>
  event.dataTransfer?.types.includes(DRAG_TYPE) === true;

export function startEditing({ root, holds, onSelect, onDrop }: Options): Editor {
  const ring = mark('ring');
  const line = mark('line');
  document.body.append(ring, line);
  const controller = new AbortController();
  let selected = root().id;

  /** The holder under the pointer, and the place in it. */
  function target(event: DragEvent) {
    let wrapper = closest(event.target);
    // oxlint-disable-next-line no-restricted-syntax -- walks from parent to parent until one can hold parts
    while (wrapper !== null && !holds(idOf(wrapper) ?? ''))
      wrapper = closest(wrapper.parentElement);
    wrapper ??= wrapperOf(root().id);
    const parent = idOf(wrapper);
    if (wrapper === null || parent === undefined) return undefined;
    const children = [...wrapper.querySelectorAll(`[${NODE}]`)].filter(
      (child) => closest(child.parentElement) === wrapper,
    );
    const boxes = children.map((child) => boxOf(child));
    const flow = {
      sideBySide: standSideBySide(boxes) ?? laidInRow(children[0]),
      rtl: getComputedStyle(wrapper).direction === 'rtl',
    };
    const index = indexAt(boxes, { x: event.clientX, y: event.clientY }, flow);
    return { place: { parent, index }, line: lineAt(boxes, index, boxOf(wrapper), flow) };
  }

  function listen<K extends keyof DocumentEventMap>(
    type: K,
    listener: (event: DocumentEventMap[K]) => void,
  ): void {
    // Before the components' own listeners
    document.addEventListener(type, listener, { capture: true, signal: controller.signal });
  }
  listen('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    onSelect(idOf(closest(event.target)) ?? root().id);
  });
  listen('submit', (event) => {
    event.preventDefault();
  });
  listen('dragstart', (event) => {
    const node = idOf(closest(event.target));
    if (node === undefined || node === root().id) return;
    event.stopPropagation();
    event.dataTransfer?.setData(DRAG_TYPE, JSON.stringify({ node } satisfies Drag));
  });
  listen('dragover', (event) => {
    if (!isOurs(event)) return;
    event.preventDefault();
    put(line, target(event)?.line);
  });
  listen('dragleave', (event) => {
    if (event.relatedTarget === null) put(line, undefined);
  });
  listen('dragend', () => {
    put(line, undefined);
  });
  listen('drop', (event) => {
    if (!isOurs(event)) return;
    event.preventDefault();
    put(line, undefined);
    const drag = readDrag(event.dataTransfer);
    const place = target(event)?.place;
    if (drag !== undefined && place !== undefined) onDrop({ drag, place });
  });

  // The parts move while images load or a story changes itself, which no single event tells
  let frame = 0;
  const follow = (): void => {
    const wrapper = wrapperOf(selected);
    const box = wrapper === null ? undefined : boxOf(wrapper);
    put(ring, box !== undefined && box.width + box.height > 0 ? inView(box) : undefined);
    document.querySelectorAll<HTMLElement>(`[${NODE}] > :not([${NODE}])`).forEach((el) => {
      if (el.parentElement !== wrapperOf(root().id)) el.setAttribute('draggable', 'true');
    });
    frame = requestAnimationFrame(follow);
  };
  follow();

  return {
    select(id) {
      selected = id;
    },
    stop() {
      cancelAnimationFrame(frame);
      controller.abort();
      ring.remove();
      line.remove();
      document.querySelectorAll(`[${NODE}] > [draggable]`).forEach((el) => {
        el.removeAttribute('draggable');
      });
    },
  };
}

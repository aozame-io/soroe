import { isRecord } from '../../guards';
/**
 * Storybook's highlight feature inside the canvas: outlines the elements that `HIGHLIGHT` events
 * select, with hover / focus styles, a click menu (`HIGHLIGHT_MENU_CLICK`) and `SCROLL_INTO_VIEW`.
 * Highlights are cleared when another story is shown. `parameters.highlight.disable` ignores them.
 */
import {
  HIGHLIGHT,
  HIGHLIGHT_MENU_CLICK,
  REMOVE_HIGHLIGHT,
  RESET_HIGHLIGHT,
  SCROLL_INTO_VIEW,
} from '../../highlightApi';
import { emit, on, onStory, renderedContext } from '../../story/hub';
import { scrollMotion } from '../jump';
import {
  type Box,
  cssName,
  eventDetails,
  type Highlight,
  isTargeted,
  mapBoxes,
  mapElements,
  MAX_Z_INDEX,
  normalizeOptions,
  pagePoint,
  type Point,
} from './highlightBoxes';
import { markBox, pointUnder } from './highlightKeys';
import { MENU_ID, renderMenu, showPopover } from './highlightMenu';

const ROOT_ID = 'storybook-highlights-root';
const SCROLL_ID = 'scrollIntoView-highlight';

type Open = { point: Point; targets: Box[]; selected: Box | undefined };

function disabled(): boolean {
  const parameters: Record<string, unknown> = renderedContext()?.parameters ?? {};
  const { highlight } = parameters;
  return isRecord(highlight) && highlight['disable'] === true;
}

function setStyles(el: HTMLElement, styles: Record<string, string>): void {
  for (const [k, v] of Object.entries(styles)) el.style.setProperty(cssName(k), v);
}

/** Starts listening on the channel. Returns a function that removes everything again. */
export function installHighlights(doc: Document = document): () => void {
  const highlights = new Map<string, Highlight>();
  const boxEls = new Map<Element, HTMLElement>();
  const keyframes = new Map<string, HTMLStyleElement>();
  let boxes: Box[] = [];
  let open: Open | undefined;
  let focused: Box | undefined;
  let hover: Point | undefined;
  let frame = 0;
  let root: HTMLElement | undefined;

  const rootEl = (): HTMLElement => {
    if (root === undefined || !root.isConnected) {
      root = doc.createElement('div');
      root.id = ROOT_ID;
      doc.body.append(root);
    }
    return root;
  };

  function syncKeyframes(): void {
    const wanted = new Set([...highlights.values()].flatMap((x) => x.keyframes ?? []));
    for (const [css, style] of keyframes)
      if (!wanted.has(css)) {
        style.remove();
        keyframes.delete(css);
      }
    for (const css of wanted)
      if (!keyframes.has(css)) {
        const style = doc.createElement('style');
        style.dataset['highlight'] = 'keyframes';
        style.textContent = css;
        doc.head.append(style);
        keyframes.set(css, style);
      }
  }

  function styleBoxes(): void {
    const list = open?.selected === undefined ? (open?.targets ?? []) : [open.selected];
    const focus = list.length === 1 ? list[0] : focused;
    for (const box of boxes) {
      const el = boxEls.get(box.element);
      if (el === undefined) continue;
      const isFocused = focus?.element === box.element;
      const isHovered =
        open === undefined
          ? hover !== undefined && isTargeted(box, hover)
          : focus === undefined
            ? list.some((b) => b.element === box.element)
            : isFocused;
      el.removeAttribute('style');
      // Reset what the popover's UA styles add before the highlight's own styles.
      setStyles(el, {
        animation: 'none',
        background: 'transparent',
        border: 'none',
        outline: 'none',
        'outline-offset': '0px',
        overflow: 'visible',
        inset: 'auto',
      });
      setStyles(el, { ...box.styles, ...(isHovered ? box.hoverStyles : {}) });
      if (isFocused) setStyles(el, box.focusStyles);
      setStyles(el, {
        'box-sizing': 'border-box',
        position: box.fixed ? 'fixed' : 'absolute',
        'z-index': String(MAX_Z_INDEX - 10),
        top: `${String(box.top)}px`,
        left: `${String(box.left)}px`,
        width: `${String(box.width)}px`,
        height: `${String(box.height)}px`,
        margin: '0',
        padding: '0',
        cursor: box.menu !== undefined && isHovered ? 'pointer' : 'default',
        'pointer-events': box.menu === undefined ? 'none' : 'auto',
      });
      markBox(el, box);
      showPopover(el);
    }
  }

  const actions = {
    select: (box: Box | undefined): void => {
      if (open !== undefined) open = { ...open, selected: box };
      draw();
    },
    focus: (box: Box | undefined): void => {
      focused = box;
      styleBoxes();
    },
    click: (box: Box, item: { id: string }): void => {
      emit(HIGHLIGHT_MENU_CLICK, box.id, item.id, eventDetails(box));
    },
  };

  function draw(): void {
    styleBoxes();
    if (root !== undefined) renderMenu(root, open, actions);
  }

  const show = (next: Open | undefined): void => {
    open = next?.targets.length === 0 ? undefined : next;
    focused = undefined;
    draw();
  };

  /** Enter or Space on an outline opens its menu; Escape closes it and gives the focus back. */
  const onKey = (e: KeyboardEvent): void => {
    const menu = doc.querySelector<HTMLElement>(`#${MENU_ID}`);
    const active = doc.activeElement;
    if (e.key === 'Escape' && open !== undefined) {
      const [target] = open.targets;
      const inside = menu?.contains(active) === true;
      show(undefined);
      if (inside && target !== undefined) boxEls.get(target.element)?.focus();
    } else if (e.key === 'Enter' || e.key === ' ') {
      const box = boxes.find((b) => b.menu !== undefined && boxEls.get(b.element) === active);
      if (box === undefined) return;
      show({ point: pointUnder(box), targets: [box], selected: undefined });
      (menu?.querySelector('button') ?? menu)?.focus();
    } else return;
    e.preventDefault();
    e.stopPropagation();
  };

  function update(): void {
    frame = 0;
    syncKeyframes();
    boxes = highlights.size === 0 ? [] : mapBoxes(mapElements(highlights.values(), doc));
    const live = new Set(boxes.map((b) => b.element));
    for (const [element, el] of boxEls)
      if (!live.has(element)) {
        el.remove();
        boxEls.delete(element);
      }
    for (const box of boxes)
      if (!boxEls.has(box.element)) {
        const el = doc.createElement('div');
        el.setAttribute('popover', 'manual');
        el.dataset['highlightId'] = box.id;
        rootEl().append(el);
        boxEls.set(box.element, el);
      }
    const prev = open;
    if (prev !== undefined) {
      const targets = boxes.filter((b) => prev.targets.some((t) => t.element === b.element));
      const selected = boxes.find((b) => b.element === prev.selected?.element);
      open = targets.length === 0 ? undefined : { ...prev, targets, selected };
    }
    draw();
  }

  const schedule = (): void => {
    if (frame === 0) frame = requestAnimationFrame(update);
  };

  const reset = (): void => {
    highlights.clear();
    open = undefined;
    focused = undefined;
    update();
  };
  const remove = (id: unknown): void => {
    if (typeof id === 'string' && highlights.delete(id)) update();
  };
  let scrollTimer: ReturnType<typeof setTimeout> | undefined;

  const offs = [
    on(HIGHLIGHT, (options: unknown) => {
      const highlight = normalizeOptions(options);
      if (highlight === undefined) {
        console.warn('[soroe] Ignoring highlight without an id', options);
        return;
      }
      if (disabled()) return;
      highlights.delete(highlight.id);
      if (highlight.selectors.length > 0) highlights.set(highlight.id, highlight);
      update();
    }),
    on(REMOVE_HIGHLIGHT, remove),
    on(RESET_HIGHLIGHT, reset),
    on(SCROLL_INTO_VIEW, (selector: unknown, options: unknown) => {
      if (typeof selector !== 'string') return;
      clearTimeout(scrollTimer);
      highlights.delete(SCROLL_ID);
      const element = doc.querySelector(selector);
      if (element === null) {
        console.warn(`[soroe] Cannot scroll into view: ${selector} not found`);
        update();
        return;
      }
      element.scrollIntoView({
        behavior: scrollMotion(),
        block: 'center',
        ...(isRecord(options) ? options : {}),
      });
      const name = `kf-${crypto.randomUUID().slice(0, 8)}`;
      const shown = 'outline: 2px solid #1EA7FD;';
      const hidden = 'outline: 2px solid #1EA7FD00;';
      const blink = normalizeOptions({
        id: SCROLL_ID,
        selectors: [selector],
        priority: 1000,
        styles: {
          outline: '2px solid #1EA7FD',
          outlineOffset: '-1px',
          animation: `${name} 3s linear forwards`,
        },
        keyframes: `@keyframes ${name} { 0%,40%,80% { ${shown} } 20%,60%,100% { ${hidden} } }`,
      });
      if (blink !== undefined) highlights.set(SCROLL_ID, blink);
      update();
      scrollTimer = setTimeout(() => remove(SCROLL_ID), 3500);
    }),
    onStory('cleanup', reset),
  ];

  const onClick = (e: MouseEvent): void => {
    const menu = doc.querySelector(`#${MENU_ID}`);
    if (menu !== null && e.target instanceof Node && menu.contains(e.target)) return;
    const point = pagePoint(e);
    const targets = boxes.filter((b) => b.menu !== undefined && isTargeted(b, point));
    show({ point, targets, selected: undefined });
  };
  const onMove = (e: MouseEvent): void => {
    hover = pagePoint(e);
    if (boxes.length > 0 && open === undefined) styleBoxes();
  };
  doc.addEventListener('click', onClick);
  doc.addEventListener('keydown', onKey, true);
  doc.addEventListener('mousemove', onMove);
  doc.addEventListener('scroll', schedule, true);
  const storyRoot = doc.querySelector('#storybook-root') ?? doc.body;
  const mutations = new MutationObserver(schedule);
  mutations.observe(storyRoot, { subtree: true, childList: true });
  const resizes = new ResizeObserver(schedule);
  resizes.observe(doc.body);

  return () => {
    for (const off of offs) off();
    clearTimeout(scrollTimer);
    if (frame !== 0) cancelAnimationFrame(frame);
    doc.removeEventListener('click', onClick);
    doc.removeEventListener('keydown', onKey, true);
    doc.removeEventListener('mousemove', onMove);
    doc.removeEventListener('scroll', schedule, true);
    mutations.disconnect();
    resizes.disconnect();
    for (const style of keyframes.values()) style.remove();
    root?.remove();
  };
}

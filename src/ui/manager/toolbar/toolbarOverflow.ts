/**
 * The toolbar never scrolls sideways. Tools that do not fit go into the box of the "…" button, the
 * less often used ones first. `Toolbar` draws them where this file says; the widths are measured here,
 * after each drawing and whenever the size of the window or a tool changes.
 */
import type { App } from '../app';
import { toolbar } from '../ui';
import { kindOf } from './toolbarGroups';

/** Which tools stay in the row longest. Those of the project and of addons not named here come at `null`. */
const STAY = [
  // Says that the story is not as the source has it
  'soroe/devtools/edits',
  'storybook/viewport',
  'global:theme',
  'storybook/themes/tool',
  'storybook/dark-mode',
  'global:locale',
  'soroe/i18n/tool',
  'fullscreen',
  'remount',
  'renderTime',
  'storybook/background',
  'zoom',
  'storybook/a11y/vision',
  null,
  'storybook/measure-addon/tool',
  'soroe/color-picker/tool',
  'storybook/outline',
  'eject',
  'copy',
  'copy-markdown',
  'compare',
  'open-in-editor',
] as const;

const places = new Map<string | null, number>(STAY.map((id, i) => [id, i]));
const placeOf = (id: string): number => places.get(id) ?? places.get(null) ?? 0;

type Fit = { id: string; width: number };

/**
 * The tools that do not fit into `room`. With any in the box, its button takes `more` of the room;
 * `always` says that it is there anyway.
 */
export function toolsForBox(
  tools: readonly Fit[],
  gap: number,
  room: number,
  { more, always }: { more: number; always: boolean },
): Set<string> {
  const total = tools.reduce((sum, { width }) => sum + width + gap, 0);
  if (total + (always ? more + gap : 0) <= room) return new Set();
  const byPlace = tools.toSorted((a, b) => placeOf(a.id) - placeOf(b.id));
  let left = room - more - gap;
  const first = byPlace.findIndex(({ width }) => (left -= width + gap) < 0);
  return new Set(first === -1 ? [] : byPlace.slice(first).map(({ id }) => id));
}

/** What `Toolbar` draws from. */
export const overflow = {
  /** The ids of the tools in the box because there is no room. */
  boxed: new Set<string>(),
  open: false,
  /** Something in the box is on. The button says so, because the box is mostly closed. */
  on: false,
};

/** The last width of each tool in the row, for those in the box, which look different there. */
const widths = new Map<string, number>();
/** Wide enough for the button on a touch screen, before it was ever drawn. */
const MORE_WIDTH = 40;

const slots = (): HTMLElement[] => [...toolbar.querySelectorAll<HTMLElement>('[data-slot]')];
const moreButton = (): HTMLElement | null => toolbar.querySelector('[data-more-tools]');
const box = (): HTMLElement | null => toolbar.querySelector('[data-tool-box]');
const widthOf = (el: Element): number => el.getBoundingClientRect().width;

/** A tool that is on. */
const ON = '[aria-pressed="true"], [data-on]';

const px = (value: string): number => Number.parseFloat(value) || 0;

/** The room a line between two kinds of tools takes, as it was last seen: before that, a guess. */
let lineRoom = 15;

/** The width of the tool in `el` alone: a line before it comes and goes with the tools around it. */
function toolWidth(el: HTMLElement): number {
  const line = 'line' in el.dataset ? el.firstElementChild : null;
  if (line === null) return widthOf(el);
  const { marginInlineStart, marginInlineEnd } = getComputedStyle(line);
  lineRoom =
    widthOf(line) +
    px(marginInlineStart) +
    px(marginInlineEnd) +
    px(getComputedStyle(el).columnGap);
  return widthOf(el) - lineRoom;
}

function measure(): Set<string> {
  const style = getComputedStyle(toolbar);
  const gap = px(style.columnGap);
  const inBox = box();
  const tools: Fit[] = [];
  let always = false;
  slots().forEach((el) => {
    const id = el.dataset['slot'] ?? '';
    if (inBox?.contains(el) !== true) widths.set(id, toolWidth(el));
    else if (!overflow.boxed.has(id)) {
      always = true; // it lives in the box
      return;
    }
    tools.push({ id, width: widths.get(id) ?? 0 });
  });
  const more = moreButton();
  const fixed = [...toolbar.querySelectorAll('[data-fixed]')]
    .map((el) => widthOf(el) + gap)
    .reduce((a, b) => a + b, 0);
  // Room for every line there can be, so that a tool coming back from the box does not push another one in
  const kinds = new Set(tools.map(({ id }) => kindOf(id)));
  const room =
    toolbar.clientWidth -
    px(style.paddingLeft) -
    px(style.paddingRight) -
    fixed -
    Math.max(0, kinds.size - 1) * lineRoom;
  return toolsForBox(tools, gap, room, {
    more: more === null ? MORE_WIDTH : widthOf(more),
    always,
  });
}

/** Draws the toolbar again when other tools fit than before. */
function fit(app: App): void {
  if (toolbar.clientWidth === 0) return; // not shown
  const boxed = measure();
  const on = toolbar.querySelector(`[data-tool-box] :is(${ON})`) !== null;
  if (boxed.symmetricDifference(overflow.boxed).size === 0 && on === overflow.on) return;
  overflow.boxed = boxed;
  overflow.on = on;
  app.renderToolbar();
}

/** Opens or closes the box. The focus goes to the button when it was in the box. */
export function openToolBox(app: App, open: boolean): void {
  if (overflow.open === open) return;
  const hadFocus = box()?.contains(document.activeElement) === true;
  overflow.open = open;
  app.renderToolbar();
  if (!open && hadFocus) moreButton()?.focus({ preventScroll: true });
}

/** The box, its button, and a list that one of its tools has opened, which hangs on <body>. */
const belongs = (target: EventTarget | null): boolean =>
  target instanceof Element &&
  (box()?.contains(target) === true ||
    moreButton()?.contains(target) === true ||
    target.closest('[role="listbox"]') !== null);

/** A press that does its work at once; one for the zoom is often followed by another. */
const isDone = (target: EventTarget | null): boolean =>
  target instanceof Element &&
  (target.closest('[role="option"]') !== null ||
    (target.closest('[data-tool-box] button:not([aria-haspopup])') !== null &&
      target.closest('[data-slot="zoom"], details, [role="dialog"]') === null));

function closeWhenDone(app: App): void {
  const close = (): void => openToolBox(app, false);
  document.addEventListener('pointerdown', (e) => {
    if (!belongs(e.target)) close();
  });
  document.addEventListener('focusin', (e) => {
    if (!belongs(e.target)) close();
  });
  document.addEventListener('click', (e) => {
    if (isDone(e.target)) close();
  });
  toolbar.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !overflow.open) return;
    // Not the shortcut that leaves full screen
    e.preventDefault();
    e.stopPropagation();
    openToolBox(app, false);
  });
  // The canvas takes the clicks there
  globalThis.addEventListener('blur', close);
}

/** Fits the tools now, and again whenever they or the width of the toolbar change. */
export function keepToolsInRow(app: App): void {
  const again = (): void => fit(app);
  new MutationObserver(again).observe(toolbar, {
    subtree: true,
    childList: true,
    characterData: true,
    attributeFilter: ['aria-pressed', 'data-on'],
  });
  new ResizeObserver(again).observe(toolbar);
  // The widths of the texts change with the font
  document.fonts.addEventListener('loadingdone', again);
  closeWhenDone(app);
}

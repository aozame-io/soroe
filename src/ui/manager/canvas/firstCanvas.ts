/**
 * Where the canvas lay and which color each entry had, kept for the first paint of the next visit
 * (src/server/build/managerHtml.ts). Without it the whole window starts in the color of the sidebar, and a page
 * with a background of its own is waited for on another one: both show as a flash of blue gray.
 */
import { lightShade, uiTheme } from '../settings/uiMode';
import { isShowingRef } from '../sidebar/refs';
import { state, store } from '../state';
import { canvas, iframe, isCanvasBlank } from '../ui';
import { suits } from './groundColor';

/** More entries than one opens in a day; the ones seen last stay. */
const KEPT = 50;
/** After it was drawn, colors may still move to where they stay. */
const SETTLED_MS = 500;

/** Opened without an entry in the address: what is shown first is what such an address shows. */
let bare = !new URLSearchParams(location.search).has('path');
let drawn: string | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;

const isOpaque = (color: string): boolean => color.startsWith('rgb(');

/** The color behind an element: its own, or that of the first one around it which has one. */
function colorBehind(el: Element | null): string | undefined {
  if (el === null) return undefined;
  const { backgroundColor } = getComputedStyle(el);
  return isOpaque(backgroundColor) ? backgroundColor : colorBehind(el.parentElement);
}

/** What is seen along the edges, where a story in the middle does not reach. */
function groundOf(page: Document): string | undefined {
  const { clientWidth: w, clientHeight: h } = page.documentElement;
  const [first, ...others] = [
    [2, h / 2],
    [w - 3, h / 2],
    [2, h - 3],
    [w - 3, h - 3],
  ].map(([x = 0, y = 0]) => colorBehind(page.elementFromPoint(x, y)));
  return others.every((color) => color === first) ? first : undefined;
}

function keep(): void {
  const { selectedId, viewMode, page } = state;
  if (drawn === undefined || drawn !== selectedId || page !== undefined) return;
  if (isCanvasBlank() || isShowingRef() || iframe.contentDocument === null) return;
  const box = canvas.getBoundingClientRect();
  if (box.width === 0 || box.height === 0) return;
  const { mode } = uiTheme();
  const look = `${mode} ${lightShade()}` as const;
  // Where the story has no background, the canvas behind it is seen
  const ground = groundOf(iframe.contentDocument) ?? getComputedStyle(iframe).backgroundColor;
  const before = store.get('firstCanvas');
  const paths = [`/${viewMode}/${selectedId}`, ...(bare ? ['/'] : [])];
  bare = false;
  const others = Object.entries(before?.look === look ? before.colors : {}).filter(
    ([path]) => !paths.includes(path),
  );
  const own = suits(ground, mode) ? paths.map((path) => [path, ground]) : [];
  store.set('firstCanvas', {
    look,
    inset: {
      top: Math.max(0, box.top),
      right: Math.max(0, innerWidth - box.right),
      bottom: Math.max(0, innerHeight - box.bottom),
      left: Math.max(0, box.left),
    },
    colors: Object.fromEntries([...own, ...others].slice(0, KEPT)),
  });
}

/** The canvas has drawn this entry. */
export function keepFirstCanvas(id: string): void {
  drawn = id;
  clearTimeout(timer);
  timer = setTimeout(keep, SETTLED_MS);
}

// The reader may have moved the panel or changed the colors since
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') keep();
});

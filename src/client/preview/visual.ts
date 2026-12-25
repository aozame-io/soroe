/**
 * Page side of the visual tests: settle the canvas so two runs paint the same pixels,
 * and tell the runner which area to capture.
 */
import { mustFind } from './dom';

const STYLE_ID = 'soroe-visual-test';

/** Finish animations and transitions at once and hide the text caret: they are timing, not design. */
const FREEZE = `*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;animation-iteration-count:1!important;transition-duration:0s!important;transition-delay:0s!important;caret-color:transparent!important}`;

type CaptureArea = { x: number; y: number; width: number; height: number };

export type CaptureOptions = {
  /** Painted over (`parameters.visual.mask`). */
  mask?: string[] | undefined;
  /** Left out of the comparison (`ignoreSelectors`): their boxes are returned, relative to the area. */
  ignore?: string[] | undefined;
  /** Capture the viewport, not the content's box. */
  cropToViewport?: boolean | undefined;
};

export type Capture = CaptureArea & {
  ignore: CaptureArea[];
  /** Something on the page says that it is still loading (`aria-busy`). */
  busy: boolean;
};

function validSelectors(selectors: string[]): string[] {
  return selectors.filter((s) => {
    try {
      document.querySelector(s);
      return true;
    } catch {
      console.warn(`soroe: ignoring invalid visual selector ${JSON.stringify(s)}`);
      return false;
    }
  });
}

function maskCss(selectors: string[]): string {
  const valid = validSelectors(selectors);
  if (valid.length === 0) return '';
  const list = valid.join(',');
  const children = valid.map((s) => `${s} *`).join(',');
  return `${list}{background:#ff00ff!important;color:transparent!important;border-color:transparent!important;box-shadow:none!important}${children}{visibility:hidden!important}`;
}

const nextFrame = async (): Promise<void> => {
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });
};

const isBusy = (): boolean =>
  [...document.querySelectorAll('[aria-busy="true"]')].some((el) => el.checkVisibility());

/** Waits until nothing visible is `aria-busy` any more, for at most `ms`. */
export async function untilLoaded(ms: number): Promise<void> {
  const end = performance.now() + ms;
  // oxlint-disable-next-line no-restricted-syntax, no-await-in-loop -- 1 フレームずつ待つ
  while (isBusy() && performance.now() < end) await nextFrame();
}

/** Apply the freeze / mask styles, wait for fonts and images, and return the area to capture. */
export async function prepareCapture(o: CaptureOptions = {}): Promise<Capture> {
  const { mask = [], ignore = [], cropToViewport = false } = o;
  let style = document.querySelector<HTMLStyleElement>(`#${STYLE_ID}`);
  if (style === null) {
    style = document.createElement('style');
    style.id = STYLE_ID;
    document.head.append(style);
  }
  style.textContent = FREEZE + maskCss(mask);
  await document.fonts.ready;
  const root = mustFind('#storybook-root');
  await Promise.all(
    [...document.images].map(async (img) => {
      try {
        await img.decode();
      } catch {
        // A broken image paints as broken in every run, so it is still a stable screenshot.
      }
    }),
  );
  // One frame for code that waits for the next frame (measuring, portals). Layout is read below
  // synchronously, and the screenshot itself paints a fresh frame.
  await nextFrame();
  const area = cropToViewport ? viewportArea() : captureArea(root);
  return { ...area, ignore: ignoredAreas(ignore, area), busy: isBusy() };
}

function viewportArea(): CaptureArea {
  return {
    x: Math.floor(globalThis.scrollX),
    y: Math.floor(globalThis.scrollY),
    width: Math.max(1, document.documentElement.clientWidth),
    height: Math.max(1, document.documentElement.clientHeight),
  };
}

/** Boxes of the ignored elements, relative to the captured area. */
function ignoredAreas(selectors: string[], area: CaptureArea): CaptureArea[] {
  const valid = validSelectors(selectors);
  if (valid.length === 0) return [];
  return [...document.querySelectorAll(valid.join(','))]
    .map((el) => el.getBoundingClientRect())
    .filter((r) => r.width > 0 && r.height > 0)
    .map((r) => ({
      x: r.left + globalThis.scrollX - area.x,
      y: r.top + globalThis.scrollY - area.y,
      width: r.width,
      height: r.height,
    }));
}

/** Room left around the content, like the padding of the `padded` / `centered` layouts. */
const MARGIN = 16;

/** Soroe's own elements in <body>: a docs page, the error display, highlights. */
const OWN = new Set(['docs-root', 'error-display', 'storybook-highlights-root']);

/** What the story put next to its root: dialogs, menus and toasts rendered into <body> (portals). */
const besideRoot = (root: Element): Element[] =>
  [...document.body.children].filter((el) => el !== root && !OWN.has(el.id));

/** Boxes of `el` and what is in it. Text only for screen readers (cut to 1px) takes no room. */
function boxesIn(el: Element): DOMRect[] {
  const box = el.getBoundingClientRect();
  if (box.width === 1 && box.height === 1) return [];
  return [box, ...[...el.children].flatMap((child) => boxesIn(child))];
}

/** Whether a box can be seen by scrolling: not one moved out over the left or top edge. */
const reachable = (r: DOMRect): boolean =>
  r.width > 0 &&
  r.height > 0 &&
  r.right + globalThis.scrollX > 0 &&
  r.bottom + globalThis.scrollY > 0;

/**
 * The story's own pixels: everything it rendered plus a margin, so a centred button is not a dot in
 * a 1024×768 frame. `fullscreen` stories are captured whole.
 */
function captureArea(root: HTMLElement): CaptureArea {
  const outer = root.getBoundingClientRect();
  const beside = besideRoot(root).flatMap((el) => boxesIn(el));
  let box = { left: outer.left, top: outer.top, right: outer.right, bottom: outer.bottom };
  if (document.body.dataset['layout'] === 'fullscreen') {
    const { clientWidth, clientHeight } = document.documentElement;
    beside.push(new DOMRect(-globalThis.scrollX, -globalThis.scrollY, clientWidth, clientHeight));
    box = around([outer, ...beside.filter((r) => reachable(r))]);
  } else {
    const rects = [
      ...[...root.querySelectorAll('*')].map((el) => el.getBoundingClientRect()),
      ...beside,
    ].filter((r) => reachable(r));
    if (rects.length > 0) {
      const { left, top, right, bottom } = around(rects);
      // Content may be outside the root (popovers, menus): keep all of it, only the margin is clamped.
      box = {
        left: Math.min(left, Math.max(outer.left, left - MARGIN)),
        top: Math.min(top, Math.max(outer.top, top - MARGIN)),
        right: Math.max(right, Math.min(right + MARGIN, outer.right)),
        bottom: Math.max(bottom, Math.min(bottom + MARGIN, outer.bottom)),
      };
    }
  }
  const left = Math.max(0, Math.floor(box.left + globalThis.scrollX));
  const top = Math.max(0, Math.floor(box.top + globalThis.scrollY));
  return {
    x: left,
    y: top,
    width: Math.max(1, Math.ceil(box.right + globalThis.scrollX) - left),
    height: Math.max(1, Math.ceil(box.bottom + globalThis.scrollY) - top),
  };
}

const around = (rects: DOMRect[]) => ({
  left: Math.min(...rects.map((r) => r.left)),
  top: Math.min(...rects.map((r) => r.top)),
  right: Math.max(...rects.map((r) => r.right)),
  bottom: Math.max(...rects.map((r) => r.bottom)),
});

export function endCapture(): void {
  document.querySelector(`#${STYLE_ID}`)?.remove();
}

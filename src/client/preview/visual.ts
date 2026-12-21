/**
 * Page side of the visual tests: settle the canvas so two runs paint the same pixels,
 * and tell the runner which area to capture.
 */
import { mustFind } from './dom';

const STYLE_ID = 'wc-visual-test';

/** Finish animations and transitions at once and hide the text caret: they are timing, not design. */
const FREEZE = `*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;animation-iteration-count:1!important;transition-duration:0s!important;transition-delay:0s!important;caret-color:transparent!important}`;

export type CaptureArea = { x: number; y: number; width: number; height: number };

export type CaptureOptions = {
  /** Painted over (`parameters.visual.mask`). */
  mask?: string[] | undefined;
  /** Left out of the comparison (`ignoreSelectors`): their boxes are returned, relative to the area. */
  ignore?: string[] | undefined;
  /** Capture the viewport, not the content's box. */
  cropToViewport?: boolean | undefined;
};

export type Capture = CaptureArea & { ignore: CaptureArea[] };

function validSelectors(selectors: string[]): string[] {
  return selectors.filter((s) => {
    try {
      document.querySelector(s);
      return true;
    } catch {
      console.warn(`web-catalog: ignoring invalid visual selector ${JSON.stringify(s)}`);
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
    [...root.querySelectorAll('img')].map(async (img) => {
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
  return { ...area, ignore: ignoredAreas(ignore, area) };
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

/**
 * The story's own pixels: everything rendered inside the root plus a margin, so a centred button
 * is not a dot in a 1024×768 frame. `fullscreen` stories are captured whole.
 */
function captureArea(root: HTMLElement): CaptureArea {
  const outer = root.getBoundingClientRect();
  let box = { left: outer.left, top: outer.top, right: outer.right, bottom: outer.bottom };
  if (document.body.dataset['layout'] !== 'fullscreen') {
    const rects = [...root.querySelectorAll('*')]
      .map((el) => el.getBoundingClientRect())
      .filter((r) => r.width > 0 && r.height > 0);
    if (rects.length > 0) {
      const right = Math.max(...rects.map((r) => r.right));
      const bottom = Math.max(...rects.map((r) => r.bottom));
      box = {
        left: Math.max(outer.left, Math.min(...rects.map((r) => r.left)) - MARGIN),
        top: Math.max(outer.top, Math.min(...rects.map((r) => r.top)) - MARGIN),
        // Content may overflow the root (popovers, menus): keep all of it, only the margin is clamped.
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

export function endCapture(): void {
  document.querySelector(`#${STYLE_ID}`)?.remove();
}

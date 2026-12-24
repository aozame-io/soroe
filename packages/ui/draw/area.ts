/**
 * Drawing over one element of an app: a photo, a page of a PDF, a plan. The places are in thousandths
 * of its width, down as across, so a drawing can be kept, and fits the element at any size.
 */
import { type Board, createBoard, type Surface, type Told } from './board';
import { drawShape, LOOK } from './look';
import type { Point, Shape } from './shapes';

/** How wide an area is in the numbers of its drawing. */
export const WIDE = 1000;

/** The sheet has the size of the drawing's numbers, and is scaled to that of the area. */
const STYLES = `
:host { all: initial; position: absolute; inset: 0; display: block; pointer-events: none; forced-color-adjust: none; }
${LOOK}
.glass { position: absolute; }
.glass:focus-visible { outline: 2px solid #1a73e8; outline-offset: -2px; box-shadow: inset 0 0 0 4px #fff; }
.sheet { position: absolute; left: 0; top: 0; width: ${String(WIDE)}px; height: 0; transform-origin: 0 0; }
`;

/** Tenths are finer than what anyone can see, and a drawing that is kept stays small. */
const tenth = (n: number): number => Math.round(n * 10) / 10;

function createArea(area: HTMLElement, name: () => string): Surface & { stop: () => void } {
  const host = document.createElement('div');
  host.dataset['soroeDraw'] = '';
  const root = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = STYLES;
  const glass = document.createElement('div');
  glass.className = 'glass';
  glass.hidden = true;
  glass.tabIndex = 0;
  // The arrow keys are for drawing here, not for reading
  glass.role = 'application';
  const sheet = document.createElement('div');
  sheet.className = 'sheet';
  const board = document.createElement('div');
  board.className = 'board';
  sheet.append(board);
  root.append(style, glass, sheet);
  const drawn = new Map<Shape, HTMLElement | SVGElement>();

  /** Pixels of the screen in one of the drawing's. The box on the screen: an app may scale it too. */
  const scale = (): number => area.getBoundingClientRect().width / WIDE || 1;
  const sized = (n: number): number => tenth(n / scale());
  /** The transform is inside the area, which may be scaled itself. */
  const fit = (): void => {
    sheet.style.transform = `scale(${String(area.clientWidth / WIDE || 1)})`;
  };
  const sizes = new ResizeObserver(fit);

  return {
    glass,
    root: sheet,
    hands: 'area',
    sized,
    at({ x, y }: Point) {
      const { left, top, right, bottom } = area.getBoundingClientRect();
      return {
        x: tenth((Math.max(left, Math.min(right, x)) - left) / scale()),
        y: tenth((Math.max(top, Math.min(bottom, y)) - top) / scale()),
      };
    },
    raise: () => undefined,
    show() {
      glass.ariaLabel = name();
      if (host.isConnected) return;
      area.append(host);
      sizes.observe(area);
      fit();
    },
    hide() {
      host.remove();
    },
    draw(shapes, draft) {
      const wanted = new Set(draft === undefined ? shapes : [...shapes, draft]);
      for (const [shape, picture] of drawn) {
        if (wanted.has(shape)) continue;
        picture.remove();
        drawn.delete(shape);
      }
      for (const shape of wanted) {
        if (drawn.has(shape)) continue;
        // Relative to the line, not to the screen: the same drawing looks the same everywhere
        const picture = drawShape(shape, HALO);
        drawn.set(shape, picture);
        board.append(picture);
      }
    },
    offsetOf: () => ({ x: 0, y: 0 }),
    stop() {
      sizes.disconnect();
      host.remove();
    },
  };
}
/** The line around a color, in the numbers of the drawing. */
export const HALO = 2;

export type AreaTold = Told & {
  /** What a screen reader calls the area while someone draws. */
  name: () => string;
};

export type AreaBoard = Pick<Board, 'act' | 'load' | 'take'> & {
  /** Takes the drawing off the element. */
  stop: () => void;
};

/**
 * Drawing over `area`, which has to be positioned (`position: relative`). `take` gives the user a tool
 * (with `none`, the drawing only shows), `load` shows a drawing that was kept, and `changed` tells of
 * each change, with the shapes to keep: plain data, for JSON.
 */
export function drawOnArea(area: HTMLElement, told: AreaTold): AreaBoard {
  const surface = createArea(area, told.name);
  const board = createBoard(told, surface);
  return {
    ...board,
    stop() {
      board.take();
      surface.stop();
    },
  };
}

/** The whole page as a small picture, with a frame around the part that is in sight. */
import { boxAround, grow, type Box, type Point } from '../canvas/geometry';
import { mark, paint } from '../canvas/marks';
import type { Size, View } from '../canvas/view';
import { boundsOfAll, type Scene } from '../draw/scene';
import type { Editor } from './editor';

const cornersOf = ({ x, y, width, height }: Box): Point[] => [
  { x, y },
  { x: x + width, y: y + height },
];
const sightOf = ({ x, y, scale }: View, { width, height }: Size): Box => ({
  x,
  y,
  width: width / scale,
  height: height / scale,
});
const GAP = 10;

/** What the picture shows: everything that is drawn, and the part in sight also where nothing is. */
function areaOf(scene: Scene, sight: Box): Box {
  const all = boundsOfAll(scene);
  return grow(
    boxAround([sight, ...(all === undefined ? [] : [all])].flatMap(cornersOf)) ?? sight,
    GAP,
  );
}

const viewBoxOf = ({ x, y, width, height }: Box): string =>
  [x, y, width, height].map((value) => value.toFixed(1)).join(' ');

export type Minimap = { draw: () => void; destroy: () => void };

/** So long nothing has to change before the picture is drawn again, in milliseconds. */
const REST = 150;
const SVG = 'http://www.w3.org/2000/svg';

/**
 * Two pictures over each other: the things, and the frame. The frame follows at once. The things are drawn again only
 * when nothing moves any more: with thousands of them that would take as long as the drawing itself.
 */
export function createMinimap(host: HTMLElement, editor: Editor, screen: () => Size): Minimap {
  const stop = new AbortController();
  const { signal } = stop;
  const layer = (): SVGSVGElement => {
    const svg = host.ownerDocument.createElementNS(SVG, 'svg');
    host.append(svg);
    return svg;
  };
  const [things, frame] = [layer(), layer()];
  let area: Box | undefined;
  let page: string | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** The view follows the pointer. The picture stays as it was when it was taken, or it would slip away under it. */
  let isHeld = false;

  const sight = (): Box => sightOf(editor.state().view, screen());
  const drawFrame = (viewBox: string): void => {
    paint(frame, mark('svg', { viewBox }, [mark('rect', { ...sight(), 'data-part': 'sight' })]));
  };
  const drawAll = (): void => {
    const scene = editor.scene();
    area = areaOf(scene, sight());
    page = editor.page().id;
    const viewBox = viewBoxOf(area);
    paint(things, mark('svg', { viewBox }, scene.marks));
    drawFrame(viewBox);
  };
  const draw = (): void => {
    clearTimeout(timer);
    if (area === undefined || page !== editor.page().id) {
      drawAll();
      return;
    }
    drawFrame(viewBoxOf(area));
    if (!isHeld) timer = setTimeout(drawAll, REST);
  };

  const look = (event: PointerEvent): void => {
    if (!isHeld || area === undefined) return;
    const box = host.getBoundingClientRect();
    const scale = Math.max(area.width / box.width, area.height / box.height);
    const { view } = editor.state();
    const { width, height } = sight();
    editor.set({
      view: {
        ...view,
        x: area.x + (area.width - width) / 2 + (event.clientX - box.left - box.width / 2) * scale,
        y: area.y + (area.height - height) / 2 + (event.clientY - box.top - box.height / 2) * scale,
      },
    });
  };
  host.addEventListener(
    'pointerdown',
    (event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      host.setPointerCapture(event.pointerId);
      isHeld = true;
      look(event);
    },
    { signal },
  );
  const release = (): void => {
    isHeld = false;
    draw();
  };
  host.addEventListener('pointermove', look, { signal });
  host.addEventListener('pointerup', release, { signal });
  host.addEventListener('pointercancel', release, { signal });
  return {
    draw,
    destroy() {
      stop.abort();
      clearTimeout(timer);
      things.remove();
      frame.remove();
    },
  };
}

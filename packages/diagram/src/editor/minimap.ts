/** The whole page as a small picture, with a frame around the part that is in sight. */
import { boxAround, grow, type Box, type Point } from '../canvas/geometry';
import { mark, paint, type Mark } from '../canvas/marks';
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

/** The marks are those of the drawing itself, so what does not change there costs nothing here. */
function mapOf(scene: Scene, view: View, screen: Size): Mark {
  const sight = sightOf(view, screen);
  const { x, y, width, height } = areaOf(scene, sight);
  return mark(
    'svg',
    { viewBox: [x, y, width, height].map((value) => value.toFixed(1)).join(' ') },
    [
      mark('g', {}, scene.marks, 'things'),
      mark('rect', { ...sight, 'data-part': 'sight' }, [], 'sight'),
    ],
  );
}

export type Minimap = { draw: () => void; destroy: () => void };

export function createMinimap(svg: SVGSVGElement, editor: Editor, screen: () => Size): Minimap {
  const stop = new AbortController();
  const { signal } = stop;
  /** From a point of the picture to the sheet. While it is held the picture stays as it was when it was taken. */
  let held: ((at: { clientX: number; clientY: number }) => Point) | undefined;
  const taken = (): typeof held => {
    const area = areaOf(editor.scene(), sightOf(editor.state().view, screen()));
    const box = svg.getBoundingClientRect();
    const scale = Math.max(area.width / box.width, area.height / box.height);
    return ({ clientX, clientY }) => ({
      x: area.x + area.width / 2 + (clientX - box.left - box.width / 2) * scale,
      y: area.y + area.height / 2 + (clientY - box.top - box.height / 2) * scale,
    });
  };
  const look = (event: PointerEvent): void => {
    if (held === undefined) return;
    const { view } = editor.state();
    const { width, height } = sightOf(view, screen());
    const { x, y } = held(event);
    editor.set({ view: { ...view, x: x - width / 2, y: y - height / 2 } });
  };
  svg.addEventListener(
    'pointerdown',
    (event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      svg.setPointerCapture(event.pointerId);
      held = taken();
      look(event);
    },
    { signal },
  );
  const release = (): void => {
    held = undefined;
  };
  svg.addEventListener('pointermove', look, { signal });
  svg.addEventListener('pointerup', release, { signal });
  svg.addEventListener('pointercancel', release, { signal });
  return {
    draw() {
      paint(svg, mapOf(editor.scene(), editor.state().view, screen()));
    },
    destroy() {
      stop.abort();
      svg.replaceChildren();
    },
  };
}

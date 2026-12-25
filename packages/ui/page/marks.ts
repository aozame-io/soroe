/** What the rulers draw over the story: dragged distances and the gaps between elements. */
import { gapsBetween, lengthOf, type Box, type Line, type Point } from './geometry';
import { px } from './overlay';
import { THICKNESS } from './rulerSize';
import { rulerElement as el } from './scales';

function lineNode({ from, to, dashed }: Line, k: number): HTMLElement {
  const down = from.x === to.x;
  const node = el('div', `line ${down ? 'down' : 'across'}${dashed === true ? ' dashed' : ''}`);
  const length = `${String(lengthOf({ from, to }))}px`;
  // On whole pixels across, where a thin line stays sharp
  const left = down ? Math.round(from.x) : Math.min(from.x, to.x);
  const top = down ? Math.min(from.y, to.y) : Math.round(from.y);
  Object.assign(node.style, {
    left: `${String(left)}px`,
    top: `${String(top)}px`,
    width: down ? `${String(k)}px` : length,
    height: down ? length : `${String(k)}px`,
  });
  return node;
}

function areaNode({ left, top, right, bottom }: Box): HTMLElement {
  const node = el('div', 'area');
  Object.assign(node.style, {
    left: `${String(left)}px`,
    top: `${String(top)}px`,
    width: `${String(right - left)}px`,
    height: `${String(bottom - top)}px`,
  });
  return node;
}

/** A label at a point, moved as far as it takes to be in the window. */
function addLabel(marks: HTMLElement, scale: number, text: string, { x, y }: Point): void {
  const label = el('div', 'label', document.createTextNode(text));
  marks.append(label);
  const edge = THICKNESS / scale + 2;
  const left = Math.max(edge, Math.min(x, innerWidth - label.offsetWidth - 2));
  const top = Math.max(edge, Math.min(y, innerHeight - label.offsetHeight - 2));
  Object.assign(label.style, { left: `${String(left)}px`, top: `${String(top)}px` });
}

/** A dragged distance, or an area with its diagonal. */
export function drawMeasured(marks: HTMLElement, scale: number, from: Point, to: Point): void {
  const width = Math.abs(to.x - from.x);
  const height = Math.abs(to.y - from.y);
  const k = 1 / scale;
  if (width === 0 || height === 0) marks.append(lineNode({ from, to }, k));
  else {
    marks.append(
      areaNode({
        left: Math.min(from.x, to.x),
        top: Math.min(from.y, to.y),
        right: Math.max(from.x, to.x),
        bottom: Math.max(from.y, to.y),
      }),
    );
  }
  const diagonal = `  ⤡ ${px(Math.hypot(width, height))}`;
  addLabel(
    marks,
    scale,
    width === 0 || height === 0 ? px(width + height) : `${px(width)} × ${px(height)}${diagonal}`,
    { x: to.x + 8 * k, y: to.y + 8 * k },
  );
}

/** Frames two elements and draws the distances between them. */
export function drawGaps(marks: HTMLElement, scale: number, from: Element, to: Element): void {
  const lines = gapsBetween(from.getBoundingClientRect(), to.getBoundingClientRect());
  const k = 1 / scale;
  marks.append(
    areaNode(from.getBoundingClientRect()),
    areaNode(to.getBoundingClientRect()),
    ...lines.map((line) => lineNode(line, k)),
  );
  lines
    .filter(({ dashed }) => dashed !== true)
    .forEach((line) => {
      const down = line.from.x === line.to.x;
      const x = (line.from.x + line.to.x) / 2;
      const y = (line.from.y + line.to.y) / 2;
      addLabel(marks, scale, px(lengthOf(line)), {
        x: x + (down ? 4 * k : -8 * k),
        y: y + (down ? -8 * k : 4 * k),
      });
    });
}

/** How a drawing looks: the same over a whole page as over a part of it. */
import { pathOf, type Point, type Shape, textSize } from './shapes';

const SVG = 'http://www.w3.org/2000/svg';

/** For the shadow root a drawing is in, which the styles of the page do not reach. */
export const LOOK = `
.glass {
  position: fixed; inset: 0; pointer-events: auto; touch-action: none; cursor: crosshair;
  user-select: none; -webkit-user-select: none; -webkit-touch-callout: none;
}
.glass[hidden] { display: none; }
.glass[data-tool='text'] { cursor: text; }
.glass:is([data-tool='laser'], [data-tool='eraser']) { cursor: none; }
svg { position: absolute; left: 0; top: 0; width: 1px; height: 1px; overflow: visible; }
path { fill: none; stroke-linecap: round; stroke-linejoin: round; }
.text {
  position: absolute; margin: 0; padding: 0; border: 0; outline: 0; background: none;
  font-family: system-ui, sans-serif; font-weight: 600; line-height: 1.3; letter-spacing: normal;
  white-space: pre; paint-order: stroke fill; -webkit-text-stroke-width: 0.15em;
}
textarea.text {
  box-sizing: content-box; overflow: hidden; resize: none; pointer-events: auto;
  user-select: text; -webkit-user-select: text; border-radius: 2px;
}
`;

/** A line around the color, so that it can be seen on a page of the same color. */
export const haloOf = (color: string): string =>
  color === '#ffffff' ? 'rgb(0 0 0 / 55%)' : 'rgb(255 255 255 / 80%)';

export function svgElement(tag: string, attributes: Record<string, string | number>): SVGElement {
  const el = document.createElementNS(SVG, tag);
  Object.entries(attributes).forEach(([name, value]) => {
    el.setAttribute(name, String(value));
  });
  return el;
}

/** The look of a text, of one that is written as of one that is done. */
export function styleText(el: HTMLElement, { x, y }: Point, color: string, width: number): void {
  Object.assign(el.style, {
    left: `${String(x)}px`,
    top: `${String(y)}px`,
    fontSize: `${String(textSize(width))}px`,
    color,
    webkitTextStrokeColor: haloOf(color),
  });
}

/** `line` is how wide the line around the color is, both sides together. */
export function drawShape(shape: Shape, line: number): HTMLElement | SVGElement {
  if (shape.kind === 'text') {
    const el = document.createElement('div');
    el.className = 'text';
    el.textContent = shape.text;
    styleText(el, shape.points[0], shape.color, shape.width);
    return el;
  }
  const { color, width } = shape;
  const d = pathOf(shape);
  const svg = svgElement('svg', {});
  svg.append(
    svgElement('path', { d, stroke: haloOf(color), 'stroke-width': width + line }),
    svgElement('path', { d, stroke: color, 'stroke-width': width }),
  );
  return svg;
}

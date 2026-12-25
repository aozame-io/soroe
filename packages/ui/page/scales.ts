/** The two rulers along the top and the left of the canvas, with the numbers of the page's pixels. */
import { ticksOf, type Box, type Point } from './geometry';
import { THICKNESS } from './rulerSize';

const SVG = 'http://www.w3.org/2000/svg';

export type Axis = 'x' | 'y';

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  ...children: Node[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  node.append(...children);
  return node;
}
export { el as rulerElement };

const TICK = { number: THICKNESS, half: 8, small: 5 } as const;

/** Ticks and numbers as an `<svg>`; the numbers of the left ruler read upwards. */
function drawScale(axis: Axis, scale: number): SVGSVGElement {
  const k = 1 / scale;
  const [scrolled, length] = axis === 'x' ? [scrollX, innerWidth] : [scrollY, innerHeight];
  const ticks = ticksOf(scrolled, length, scale);
  const edge = THICKNESS * k;
  const path = document.createElementNS(SVG, 'path');
  path.setAttribute(
    'd',
    ticks
      .map(({ at, size }) => {
        const p = String(at - scrolled);
        const from = String(edge - TICK[size] * k);
        const to = String(edge);
        return axis === 'x' ? `M${p} ${from}V${to}` : `M${from} ${p}H${to}`;
      })
      .join(''),
  );
  const numbers = ticks
    .filter(({ size }) => size === 'number')
    .map(({ at }) => {
      const text = document.createElementNS(SVG, 'text');
      const p = at - scrolled;
      const place =
        axis === 'x'
          ? `translate(${String(p + 3 * k)} ${String(11 * k)})`
          : `translate(${String(11 * k)} ${String(p - 3 * k)}) rotate(-90)`;
      text.setAttribute('transform', place);
      text.textContent = String(at);
      return text;
    });
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.append(path, ...numbers);
  return svg;
}

export type Scales = {
  top: HTMLButtonElement;
  left: HTMLButtonElement;
  /** Draws the ticks anew, after scrolling or a change of size. */
  draw: (scale: number) => void;
  /** Marks where the pointer is. */
  point: (at: Point | undefined) => void;
  /** Marks how far an element reaches. */
  shade: (box: Box | undefined) => void;
};

function makeRuler(axis: Axis) {
  const shade = el('div', 'shade');
  const at = el('div', 'at');
  const button = el('button', axis === 'x' ? 'ruler top' : 'ruler left', shade, at);
  button.type = 'button';
  return { axis, shade, at, button };
}

export function createScales(): Scales {
  const x = makeRuler('x');
  const y = makeRuler('y');
  const point = (p: Point | undefined): void => {
    x.at.hidden = p === undefined;
    y.at.hidden = p === undefined;
    if (p === undefined) return;
    x.at.style.left = `${String(p.x)}px`;
    y.at.style.top = `${String(p.y)}px`;
  };
  const shade = (box: Box | undefined): void => {
    x.shade.hidden = box === undefined;
    y.shade.hidden = box === undefined;
    if (box === undefined) return;
    Object.assign(x.shade.style, {
      left: `${String(box.left)}px`,
      width: `${String(box.right - box.left)}px`,
    });
    Object.assign(y.shade.style, {
      top: `${String(box.top)}px`,
      height: `${String(box.bottom - box.top)}px`,
    });
  };
  point(undefined);
  shade(undefined);
  return {
    top: x.button,
    left: y.button,
    point,
    shade,
    draw(scale) {
      [x, y].forEach(({ axis, button }) => {
        button.querySelector('svg')?.remove();
        button.prepend(drawScale(axis, scale));
      });
    },
  };
}

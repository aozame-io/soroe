/** The laser pointer: a dot that is easy to follow on a shared screen, with a tail that fades. */
import { svgElement } from './layer';
import { distance, type Point } from './shapes';

const TAIL_MS = 450;

export type Laser = { move: (p: Point) => void; stop: () => void };

/** `color` and `size` (the radius) belong to the pen at that time. */
export function createLaser(into: ShadowRoot, color: string, size: number): Laser {
  const svg = svgElement('svg', { 'aria-hidden': 'true', 'data-laser': '' });
  const tail = svgElement('g', { stroke: color });
  const dot = svgElement('circle', { r: size, fill: color, stroke: '#fff', 'stroke-width': 1.5 });
  dot.style.filter = `drop-shadow(0 0 ${String(size)}px ${color})`;
  svg.append(tail, dot);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let trail: (Point & { time: number })[] = [];
  let frame = 0;

  const draw = (): void => {
    const now = performance.now();
    trail = trail.filter(({ time }) => now - time < TAIL_MS);
    tail.replaceChildren(
      ...trail.slice(1).map((to, i) => {
        const from = trail[i] ?? to;
        const left = 1 - (now - to.time) / TAIL_MS;
        return svgElement('line', {
          x1: from.x,
          y1: from.y,
          x2: to.x,
          y2: to.y,
          'stroke-width': size * 2 * left,
          'stroke-opacity': 0.6 * left,
        });
      }),
    );
    frame = trail.length > 1 ? requestAnimationFrame(draw) : 0;
  };
  return {
    move(p) {
      if (!svg.isConnected) into.append(svg);
      dot.setAttribute('transform', `translate(${String(p.x)} ${String(p.y)})`);
      const last = trail.at(-1);
      if (still || (last !== undefined && distance(last, p) < 1)) return;
      trail.push({ ...p, time: performance.now() });
      if (frame === 0) frame = requestAnimationFrame(draw);
    },
    stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      trail = [];
      svg.remove();
    },
  };
}

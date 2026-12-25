/**
 * Helps to draw a solid icon: `bun packages/icons/cut.ts 'M5.5 8.2l1.8 1.8 3.2-3.5' [width]` prints
 * the closed outline around a line of straight parts. Put it into a filled shape as a gap: the shape
 * is also drawn with a line (1.6 in solid icons), which takes 0.8 from each side of the gap, so that
 * the default width of 2.6 leaves 1 open. The ends reach half the width beyond the line.
 */
type Point = readonly [number, number];

/** The corners of `M`, `L`, `H`, `V` and their small letters. */
export function corners(d: string): Point[] {
  const points: Point[] = [];
  let [x, y] = [0, 0];
  [...d.matchAll(/(?<letter>[a-z])(?<rest>[^a-z]*)/giu)].forEach(([, letter = '', rest = '']) => {
    const numbers = (rest.match(/-?\d*\.?\d+/gu) ?? []).map(Number);
    const isRelative = letter === letter.toLowerCase();
    const step = /[hv]/iu.test(letter) ? 1 : 2;
    if (!/[mlhv]/iu.test(letter)) throw new Error(`only straight lines: ${letter}`);
    const pairs = Array.from({ length: Math.ceil(numbers.length / step) }, (_, i) =>
      numbers.slice(i * step, (i + 1) * step),
    );
    pairs.forEach(([a = 0, b = 0]) => {
      if (/h/iu.test(letter)) x = isRelative ? x + a : a;
      else if (/v/iu.test(letter)) y = isRelative ? y + a : a;
      else [x, y] = isRelative ? [x + a, y + b] : [a, b];
      points.push([x, y]);
    });
  });
  return points;
}

const short = (value: number): string =>
  String(Math.round(value * 100) / 100).replace(/^(-?)0\./u, '$1.');

/** The direction from one point to the next, one long. */
function unit(from: Point, to: Point): Point {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  return [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
}

/** `beyond` is how far the ends reach past the line: left out, half the width. */
export function outline(d: string, width = 2.6, beyond = width / 2): string {
  const points = corners(d);
  const half = width / 2;
  const side = (sign: number): Point[] =>
    points.map((point, at) => {
      const before = points[at - 1];
      const after = points[at + 1];
      const into = before === undefined ? undefined : unit(before, point);
      const out = after === undefined ? undefined : unit(point, after);
      const [ux, uy] = into ?? out ?? [1, 0];
      if (into === undefined || out === undefined) {
        // An end: half the width to the side, and as much beyond
        const far = into === undefined ? -beyond : beyond;
        return [point[0] + ux * far - uy * half * sign, point[1] + uy * far + ux * half * sign];
      }
      // A corner: where the two sides meet
      const [mx, my] = [into[0] + out[0], into[1] + out[1]];
      const scale = (half * sign) / (1 + into[0] * out[0] + into[1] * out[1]);
      return [point[0] - my * scale, point[1] + mx * scale];
    });
  const around = [...side(1), ...side(-1).toReversed()];
  return `M${around.map(([x, y]) => `${short(x)} ${short(y)}`).join('L')}Z`
    .replaceAll(' -', '-')
    .replaceAll('L-', 'L-');
}

/** What the command prints for its arguments: the line, and the width and the reach if they are given. */
export function printed([d, width, beyond]: readonly string[]): string {
  if (d === undefined) throw new Error("usage: bun packages/icons/cut.ts '<d>' [width] [beyond]");
  return outline(
    d,
    width === undefined ? undefined : Number(width),
    beyond === undefined ? undefined : Number(beyond),
  );
}

if (import.meta.main) process.stdout.write(`${printed(process.argv.slice(2))}\n`);

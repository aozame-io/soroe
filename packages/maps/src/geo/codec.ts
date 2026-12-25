/**
 * How the outlines are written in a map's data: the corners of each ring as whole numbers (degrees
 * times ten to the `precision`), each as the step from the one before, in the letters of the "encoded
 * polyline" format, except that `!` stands for the backslash, which a string in a script would have
 * to escape. Rings are divided by a space. A ring is closed without repeating its first corner.
 */

/** A place on the globe: longitude, then latitude, in degrees. */
export type Point = readonly [lon: number, lat: number];

const OFFSET = 63;
/** The backslash, and the letter that is written in its place. */
const [ESCAPED, PLAIN] = [92, 33];

const letter = (code: number): string =>
  String.fromCodePoint(code + OFFSET === ESCAPED ? PLAIN : code + OFFSET);

function write(value: number): string {
  // Divided and not shifted: a shift keeps 32 bits, and 180 degrees with 7 decimals need more
  let rest = value < 0 ? -2 * value - 1 : 2 * value;
  let text = '';
  // oxlint-disable-next-line no-restricted-syntax -- five bits at a time: how many there are is known when nothing is left
  while (rest >= 0x20) {
    text += letter(0x20 + (rest % 0x20));
    rest = Math.floor(rest / 0x20);
  }
  return text + letter(rest);
}

/** One ring as text. Corners that fall on the same number are written once. */
function encodeRing(ring: readonly Point[], precision: number): string {
  const unit = 10 ** precision;
  let [x, y] = [0, 0];
  let text = '';
  let first: readonly [number, number] | null = null;
  const whole = ring.map(([lon, lat]) => [Math.round(lon * unit), Math.round(lat * unit)] as const);
  whole.forEach(([nextX, nextY], at) => {
    const isSame = first !== null && nextX === x && nextY === y;
    const isClosing = at === whole.length - 1 && nextX === first?.[0] && nextY === first[1];
    if (isSame || isClosing) return;
    text += write(nextX - x) + write(nextY - y);
    [x, y] = [nextX, nextY];
    first ??= [nextX, nextY];
  });
  return text;
}

/** The rings of a shape as text. */
export const encodeRings = (rings: readonly (readonly Point[])[], precision: number): string =>
  rings
    .map((ring) => encodeRing(ring, precision))
    .filter((text) => text !== '')
    .join(' ');

function decodeRing(text: string, unit: number): Point[] {
  const ring: Point[] = [];
  let [x, y] = [0, 0];
  let at = 0;
  const read = (): number => {
    let [value, scale, part] = [0, 1, 0];
    // oxlint-disable-next-line no-restricted-syntax -- the last part of a number is the one without the sign for more
    do {
      const code = text.codePointAt(at) ?? OFFSET;
      part = (code === PLAIN ? ESCAPED : code) - OFFSET;
      at += 1;
      value += (part & 0x1f) * scale;
      scale *= 0x20;
    } while (part >= 0x20);
    return value % 2 === 1 ? -(value + 1) / 2 : value / 2;
  };
  // oxlint-disable-next-line no-restricted-syntax -- numbers have different lengths: the next one begins where this one ends
  while (at < text.length) {
    x += read();
    y += read();
    ring.push([x / unit, y / unit]);
  }
  return ring;
}

/** The rings that `encodeRings` wrote. */
export const decodeRings = (text: string, precision: number): Point[][] =>
  text === '' ? [] : text.split(' ').map((ring) => decodeRing(ring, 10 ** precision));

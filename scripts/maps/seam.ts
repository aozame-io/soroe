/**
 * Natural Earth cuts what crosses the meridian of 180° into a piece on each side, and closes
 * Antarctica along the edge of the sheet. A map that can be drawn around any meridian needs them
 * whole: the cut would show as a line across Chukotka. This joins the pieces again.
 */
import type { Ring } from './shapefile';

const EDGE = 180;
const isOn = (x: number, side: number): boolean => Math.abs(x - side) < 1e-9;

/** The ring turned so that its corners on the meridian `side` come last, and how many they are. */
function turned(ring: Ring, side: number): Turned | null {
  const closed = ring.at(0)?.[0] === ring.at(-1)?.[0] && ring.at(0)?.[1] === ring.at(-1)?.[1];
  const open = closed ? ring.slice(0, -1) : ring;
  const run = open.filter(([x]) => isOn(x, side)).length;
  if (run < 2) return null;
  // The first corner on the meridian that follows one off it
  const start = open.findIndex(
    ([x], at) => isOn(x, side) && !isOn(open.at(at - 1)?.[0] ?? 0, side),
  );
  const from = (start + run) % open.length;
  const result = [...open.slice(from), ...open.slice(0, from)];
  // The corners on the meridian have to be one stretch
  return result.slice(-run).every(([x]) => isOn(x, side)) ? { ring: result, run } : null;
}

/** Antarctica: the corners along the edge of the sheet go, and the coast is one line around the pole. */
function aroundPole(ring: Ring): Ring {
  const coast = ring.filter(([, y]) => y > -89.99);
  // The coast meets the meridian at the same place from both sides: once is enough
  return coast.filter(([x], at) => !(isOn(x, -EDGE) && isOn(coast.at(at - 1)?.[0] ?? 0, EDGE)));
}

type Turned = { ring: Ring; run: number };

/** The stretch of the meridian that a turned ring lies on: from which latitude to which. */
function stretch({ ring, run }: Turned): [low: number, high: number] {
  const [first, last] = [ring.at(-run)?.[1] ?? 0, ring.at(-1)?.[1] ?? 0];
  return [Math.min(first, last), Math.max(first, last)];
}

/**
 * Whether two pieces are the two sides of one cut: they lie on the same stretch of the meridian. At
 * 1:50m the two sides are simplified apart and end a quarter of a degree from each other, so most of
 * the shorter stretch has to be shared, not all of it.
 */
function meets(a: Turned, b: Turned): boolean {
  const [[lowA, highA], [lowB, highB]] = [stretch(a), stretch(b)];
  const shared = Math.min(highA, highB) - Math.max(lowA, lowB);
  return shared > 0.5 * Math.min(highA - lowA, highB - lowB);
}

/** The rings of one feature, with those that meet at 180° made one. */
export function joinAtSeam(rings: readonly Ring[]): Ring[] {
  const east: Turned[] = [];
  const west: Turned[] = [];
  const rest: Ring[] = [];
  for (const ring of rings) {
    if (ring.some(([, y]) => y <= -89.99)) {
      rest.push(aroundPole(ring));
      continue;
    }
    const [e, w] = [turned(ring, EDGE), turned(ring, -EDGE)];
    if (e !== null) east.push(e);
    else if (w === null) rest.push(ring);
    else west.push(w);
  }
  for (const a of east) {
    const [top, bottom] = [a.ring.at(-a.run), a.ring.at(-1)];
    const at = top === undefined || bottom === undefined ? -1 : west.findIndex((b) => meets(a, b));
    const b = west[at];
    if (b === undefined || top === undefined || bottom === undefined) {
      rest.push(a.ring);
      continue;
    }
    west.splice(at, 1);
    // Along a, across at its first corner on the meridian, along b, and back at the last
    rest.push([...a.ring.slice(0, -a.run), top, ...b.ring.slice(0, -b.run), bottom]);
  }
  return [...rest, ...west.map(({ ring }) => ring)];
}

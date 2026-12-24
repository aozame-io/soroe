/**
 * Where the camera is: on a ball around the model, always looking at a place in it. It knows no size:
 * 1 is half the diagonal of the model, so the numbers mean the same for a ring and for a house.
 */

type Triple = readonly [x: number, y: number, z: number];

export type Camera = {
  /** Around the model, in degrees: 0 is its front, 90 its right side, 180 its back. */
  turn: number;
  /** Over it, in degrees: 90 looks straight down on it, -90 up from below. */
  tilt: number;
  /** How far away: at 1 the whole model fits. */
  distance: number;
  /** What it looks at, from the middle of the model, y up: `[0, 0, 0]` is the middle. */
  target: Triple;
};

export type ModelViewName = 'corner' | 'front' | 'back' | 'left' | 'right' | 'top' | 'bottom';

const MIDDLE: Triple = [0, 0, 0];

/** The named views, in the order of the list. */
export const VIEWS: Readonly<Record<ModelViewName, Camera>> = {
  corner: { turn: 35, tilt: 20, distance: 1, target: MIDDLE },
  front: { turn: 0, tilt: 0, distance: 1, target: MIDDLE },
  back: { turn: 180, tilt: 0, distance: 1, target: MIDDLE },
  left: { turn: -90, tilt: 0, distance: 1, target: MIDDLE },
  right: { turn: 90, tilt: 0, distance: 1, target: MIDDLE },
  top: { turn: 0, tilt: 90, distance: 1, target: MIDDLE },
  bottom: { turn: 0, tilt: -90, distance: 1, target: MIDDLE },
};
export const VIEW_NAMES = [
  'corner',
  'front',
  'back',
  'left',
  'right',
  'top',
  'bottom',
] as const satisfies readonly ModelViewName[];

export const NEAREST = 0.05;
export const FARTHEST = 6;
/** The picture shows this many degrees from its top to its bottom. */
export const FIELD = 35;
/** The target stays this near the middle: the model cannot be lost by moving it away. */
const ROOM = 1;

const clamp = (value: number, low: number, high: number): number =>
  Math.min(high, Math.max(low, value));
/** `fallback` for what is no number, as a saved view may have it. */
const known = (value: number, fallback: number): number =>
  Number.isFinite(value) ? value : fallback;

/** An angle between -180 (left out) and 180. */
export function around(degrees: number): number {
  const rest = degrees % 360;
  if (rest > 180) return rest - 360;
  // No -0, which would be written as such
  return rest <= -180 ? rest + 360 : rest + 0;
}

/** The nearest camera that is possible. */
export function possible(camera: Camera): Camera {
  const [x, y, z] = [
    known(camera.target[0], 0),
    known(camera.target[1], 0),
    known(camera.target[2], 0),
  ] as const;
  const away = Math.hypot(x, y, z);
  const part = away > ROOM ? ROOM / away : 1;
  return {
    turn: around(known(camera.turn, 0)),
    tilt: clamp(known(camera.tilt, 0), -90, 90),
    distance: clamp(known(camera.distance, 1), NEAREST, FARTHEST),
    target: [x * part, y * part, z * part],
  };
}

export const turned = (camera: Camera, turn: number, tilt: number): Camera =>
  possible({ ...camera, turn: camera.turn + turn, tilt: camera.tilt + tilt });

/** Nearer with a factor above 1. */
export const nearer = (camera: Camera, factor: number): Camera =>
  possible({ ...camera, distance: camera.distance / factor });

/** The directions of a camera: towards it, to the right of its picture and to the top of it. */
export function axesOf({ turn, tilt }: Pick<Camera, 'turn' | 'tilt'>): {
  back: Triple;
  right: Triple;
  up: Triple;
} {
  const [t, p] = [(turn * Math.PI) / 180, (tilt * Math.PI) / 180];
  return {
    back: [Math.sin(t) * Math.cos(p), Math.sin(p), Math.cos(t) * Math.cos(p)],
    right: [Math.cos(t), 0, -Math.sin(t)],
    up: [-Math.sin(t) * Math.sin(p), Math.cos(p), -Math.cos(t) * Math.sin(p)],
  };
}

/** How far the camera is from its target, in halves of the diagonal, in a picture of this shape. */
export function reach(distance: number, aspect: number): number {
  const half = (FIELD * Math.PI) / 360;
  // In a narrow picture the sides are what the model has to fit between
  const narrow = aspect < 1 ? Math.atan(Math.tan(half) * aspect) : half;
  return distance / Math.sin(narrow);
}

/** The model goes along with a hand that moves by so many pixels in a picture of this size. */
export function moved(
  camera: Camera,
  by: { x: number; y: number },
  size: { width: number; height: number },
): Camera {
  if (size.width <= 0 || size.height <= 0) return camera;
  const seen =
    2 * reach(camera.distance, size.width / size.height) * Math.tan((FIELD * Math.PI) / 360);
  const [x, y] = [(-by.x * seen) / size.height, (by.y * seen) / size.height];
  const { right, up } = axesOf(camera);
  const at = (i: 0 | 1 | 2): number => camera.target[i] + right[i] * x + up[i] * y;
  return possible({ ...camera, target: [at(0), at(1), at(2)] });
}

/** A part of the way from one camera to another, the shorter way around. */
export function between(from: Camera, to: Camera, part: number): Camera {
  if (part >= 1) return to;
  const mix = (a: number, b: number): number => a + (b - a) * part;
  return possible({
    turn: from.turn + around(to.turn - from.turn) * part,
    tilt: mix(from.tilt, to.tilt),
    distance: mix(from.distance, to.distance),
    target: [
      mix(from.target[0], to.target[0]),
      mix(from.target[1], to.target[1]),
      mix(from.target[2], to.target[2]),
    ],
  });
}

const isNear = (a: number, b: number): boolean => Math.abs(a - b) < 0.01;

export const isSame = (a: Camera, b: Camera): boolean =>
  isNear(around(a.turn - b.turn), 0) &&
  isNear(a.tilt, b.tilt) &&
  isNear(a.distance, b.distance) &&
  a.target.every((value, i) => isNear(value, b.target[i] ?? 0));

/** The named view that looks from there, however near. Nothing for a view between them. */
export const nameOf = (camera: Camera): ModelViewName | undefined =>
  VIEW_NAMES.find((name) => {
    const view = VIEWS[name];
    return isNear(around(camera.turn - view.turn), 0) && isNear(camera.tilt, view.tilt);
  });

/** The eight sides, from the front to the right. */
export type Side =
  | 'front'
  | 'frontRight'
  | 'right'
  | 'backRight'
  | 'back'
  | 'backLeft'
  | 'left'
  | 'frontLeft';
const SIDES: readonly Side[] = [
  'front',
  'frontRight',
  'right',
  'backRight',
  'back',
  'backLeft',
  'left',
  'frontLeft',
];

/** What is seen, for words: the side, and from how high. */
export function sightOf({ turn, tilt }: Camera): {
  side: Side;
  height: 'top' | 'above' | 'level' | 'below' | 'bottom';
} {
  const side = SIDES[(Math.round(around(turn) / 45) + 8) % 8] ?? 'front';
  if (Math.abs(tilt) > 75) return { side, height: tilt > 0 ? 'top' : 'bottom' };
  if (Math.abs(tilt) < 10) return { side, height: 'level' };
  return { side, height: tilt > 0 ? 'above' : 'below' };
}

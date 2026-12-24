/**
 * Where a picture sits behind a frame: the numbers of a crop, and what moving, zooming and turning do
 * to them. Nothing here knows the screen: lengths on it are given in widths of the frame.
 */

export type Crop = {
  /** The point of the picture at the middle of the frame, from 0 to 1 of its width. */
  x: number;
  /** The same from the top, from 0 to 1 of its height. */
  y: number;
  /** 1 shows as much of the picture as the frame can hold. 2 shows a part half as wide. */
  zoom: number;
  /** In degrees, clockwise, from -180 to 180. */
  rotation: number;
  /** Mirrored, left to right. */
  flip: boolean;
};

export type Area = { width: number; height: number };
export type Point = { x: number; y: number };

/** All of the picture that fits, from its middle. */
export const WHOLE: Crop = { x: 0.5, y: 0.5, zoom: 1, rotation: 0, flip: false };

const RIGHT = 90;
const HALF = 180;
const within = (value: number, low: number, high: number): number =>
  Math.min(Math.max(value, low), Math.max(low, high));

/** The same angle between -180 (not included) and 180. */
export function angle(degrees: number): number {
  // As it is where it can stay: the sum below loses the last digit of some
  // `+ 0` makes a -0 a 0: a number format writes the first as `-0`
  if (degrees > -HALF && degrees <= HALF) return degrees + 0;
  const turned = ((degrees % 360) + 360) % 360;
  return turned > HALF ? turned - 360 : turned;
}

/**
 * How far it is turned away from the nearest quarter turn, from -45 to 45. Half way between two of
 * them the number alone does not say which it was turned from: the smaller one is taken.
 */
export function tiltOf(rotation: number): number {
  const quarters = Math.ceil(Math.abs(rotation) / RIGHT - 0.5);
  return rotation - RIGHT * quarters * Math.sign(rotation);
}

/** A quarter of a turn has whole numbers: what a float makes of them would add up over many turns. */
const QUARTERS: readonly (readonly [number, number])[] = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];

function turnOf(rotation: number): { cos: number; sin: number } {
  const quarters = rotation / RIGHT;
  const [cos, sin] = (Number.isInteger(quarters)
    ? QUARTERS[((quarters % 4) + 4) % 4]
    : undefined) ?? [Math.cos((rotation * Math.PI) / HALF), Math.sin((rotation * Math.PI) / HALF)];
  return { cos, sin };
}

/**
 * How much of the picture a frame takes that is `across` of its pixels wide: the box around the
 * frame, along the sides of the picture.
 */
function reach(across: number, ratio: number, rotation: number): Area {
  const { cos, sin } = turnOf(rotation);
  const down = across / ratio;
  return {
    width: across * Math.abs(cos) + down * Math.abs(sin),
    height: across * Math.abs(sin) + down * Math.abs(cos),
  };
}

/** The widest frame, in pixels of the picture, that lies all inside it when turned like this. */
export function widest(picture: Area, ratio: number, rotation: number): number {
  const one = reach(1, ratio, rotation);
  return Math.min(picture.width / one.width, picture.height / one.height);
}

/** How wide the frame is, in pixels of the picture. Its height is that by the ratio. */
export const across = (crop: Crop, picture: Area, ratio: number): number =>
  widest(picture, ratio, crop.rotation) / crop.zoom;

/**
 * The nearest crop that shows nothing but the picture: the zoom between 1 and the most, the middle
 * no nearer to an edge than the frame reaches.
 */
export function fit(crop: Crop, picture: Area, ratio: number, maxZoom: number): Crop {
  const rotation = angle(crop.rotation);
  const zoom = within(crop.zoom, 1, maxZoom);
  const taken = reach(widest(picture, ratio, rotation) / zoom, ratio, rotation);
  const free = {
    x: Math.max(0, (1 - taken.width / picture.width) / 2),
    y: Math.max(0, (1 - taken.height / picture.height) / 2),
  };
  return {
    x: within(crop.x, 0.5 - free.x, 0.5 + free.x),
    y: within(crop.y, 0.5 - free.y, 0.5 + free.y),
    zoom,
    rotation,
    flip: crop.flip,
  };
}

/** A way on the screen, in widths of the frame, as a way on the picture, in parts of its sides. */
function onPicture(way: Point, crop: Crop, picture: Area, ratio: number): Point {
  const { cos, sin } = turnOf(crop.rotation);
  const pixels = across(crop, picture, ratio);
  const x = (way.x * cos + way.y * sin) * pixels;
  const y = (way.y * cos - way.x * sin) * pixels;
  return { x: (crop.flip ? -x : x) / picture.width, y: y / picture.height };
}

/** The picture follows a finger that went `way`, in widths of the frame. */
export function moved(crop: Crop, picture: Area, ratio: number, way: Point, maxZoom: number): Crop {
  const by = onPicture(way, crop, picture, ratio);
  return fit({ ...crop, x: crop.x - by.x, y: crop.y - by.y }, picture, ratio, maxZoom);
}

export type Change = {
  /** Times as large: 2 shows half as wide a part. */
  zoom?: number;
  /** Degrees more, clockwise. */
  turn?: number;
  /** The point of the frame that keeps what it shows, from its middle, in widths of the frame. */
  at?: Point;
};

/**
 * Larger or smaller, and turned, around a point of the frame. A turn keeps the size of what is
 * shown where the picture allows it, and comes nearer where it does not.
 */
export function changed(
  crop: Crop,
  picture: Area,
  ratio: number,
  change: Change,
  maxZoom: number,
): Crop {
  const at = change.at ?? { x: 0, y: 0 };
  const before = onPicture(at, crop, picture, ratio);
  const rotation = angle(crop.rotation + (change.turn ?? 0));
  // The same width of the picture in the frame, times what was asked for
  const room = widest(picture, ratio, rotation) / widest(picture, ratio, crop.rotation);
  const zoom = within(crop.zoom * room * (change.zoom ?? 1), 1, maxZoom);
  const next = { ...crop, rotation, zoom };
  const after = onPicture(at, next, picture, ratio);
  return fit(
    { ...next, x: crop.x + before.x - after.x, y: crop.y + before.y - after.y },
    picture,
    ratio,
    maxZoom,
  );
}

/** Seen in a mirror: what was on the left of the frame is on its right. */
export const mirrored = (crop: Crop): Crop => ({
  ...crop,
  flip: !crop.flip,
  rotation: angle(0 - crop.rotation),
});

/** For another shape of the frame: the same middle, as near to the same size as fits. */
export function reshaped(
  crop: Crop,
  picture: Area,
  from: number,
  to: number,
  maxZoom: number,
): Crop {
  const wide = across(crop, picture, from) * Math.min(1, to / from);
  const zoom = widest(picture, to, crop.rotation) / wide;
  return fit({ ...crop, zoom }, picture, to, maxZoom);
}

/**
 * What a canvas of the size `out` has to be set to (`setTransform`) so that drawing the picture at
 * 0, 0 puts the crop into it.
 */
export function placing(
  crop: Crop,
  picture: Area,
  ratio: number,
  out: Area,
): [number, number, number, number, number, number] {
  const { cos, sin } = turnOf(crop.rotation);
  const scale = out.width / across(crop, picture, ratio);
  const side = crop.flip ? -scale : scale;
  const [a, b, c, d] = [cos * side, sin * side, -sin * scale, cos * scale];
  const [x, y] = [crop.x * picture.width, crop.y * picture.height];
  return [a, b, c, d, out.width / 2 - (a * x + c * y), out.height / 2 - (b * x + d * y)];
}

/** The size of the file to write: as wide as asked, or else every pixel of the picture that is in the frame. */
export function outSize(crop: Crop, picture: Area, ratio: number, width: number | undefined): Area {
  const wide = Math.max(1, Math.round(width ?? across(crop, picture, ratio)));
  return { width: wide, height: Math.max(1, Math.round(wide / ratio)) };
}

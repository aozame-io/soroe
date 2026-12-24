/**
 * The shapes of dice, as flat faces with numbers on them, and how a face looks from where the reader
 * sits. Only sums: ./diceThrow.ts moves them, ./diceTray.tsx draws them.
 *
 * On the table x goes to the right, y towards the reader, and z up.
 */
export type Vec = readonly [number, number, number];
/** Where the three axes of the die are, as the rows of a matrix. */
export type Turned = readonly [Vec, Vec, Vec];
export type SolidSides = 4 | 6 | 8 | 10 | 12 | 20;

export type Label = {
  /** The side that is named here, from 1 on. */
  value: number;
  x: number;
  y: number;
  /** In degrees, how far the number is turned on its face. */
  turn: number;
};
type Face = {
  normal: Vec;
  /** The middle of the face, and which ways its x and its y go. */
  center: Vec;
  right: Vec;
  down: Vec;
  /** Its outline, and the same a little smaller, in its own x and y: `M1 2L3 4Z`. */
  outline: string;
  inner: string;
  labels: readonly Label[];
};
export type Solid = {
  faces: readonly Face[];
  corners: readonly Vec[];
  /** How the die lies when a value is up, that value upright for the reader. The first is for 1. */
  resting: readonly Turned[];
};

const dot = (a: Vec, b: Vec): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const scale = (a: Vec, by: number): Vec => [a[0] * by, a[1] * by, a[2] * by];
const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const minus = (a: Vec, b: Vec): Vec => add(a, scale(b, -1));
const unit = (a: Vec): Vec => scale(a, 1 / Math.hypot(...a));
/** The part of `a` that lies in the plane of a face. */
const along = (a: Vec, normal: Vec): Vec => unit(minus(a, scale(normal, dot(a, normal))));

/** A point of the die, on the table. */
export const turn = (m: Turned, v: Vec): Vec => [dot(m[0], v), dot(m[1], v), dot(m[2], v)];

/** `m`, and then a turn around `axis` (of length 1) by an angle in radians. */
export function turnedBy(m: Turned, axis: Vec, angle: number): Turned {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const spin = (v: Vec): Vec =>
    add(add(scale(v, c), scale(cross(axis, v), s)), scale(axis, dot(axis, v) * (1 - c)));
  // Columns are where the axes of the die go: turn those, and write them as rows again
  const columns = [0, 1, 2].map((i) => spin([m[0][i] ?? 0, m[1][i] ?? 0, m[2][i] ?? 0]));
  const row = (i: 0 | 1 | 2): Vec => [
    columns[0]?.[i] ?? 0,
    columns[1]?.[i] ?? 0,
    columns[2]?.[i] ?? 0,
  ];
  return [row(0), row(1), row(2)];
}

const PHI = (1 + Math.sqrt(5)) / 2;
/** How steep the faces of the ten-sided die are. */
const KITE = (42 * Math.PI) / 180;

/** One of each two faces across from each other: which way it looks. */
const HALVES: Record<Exclude<SolidSides, 4>, readonly Vec[]> = {
  6: [
    [0, 0, 1],
    [0, 1, 0],
    [1, 0, 0],
  ],
  8: [
    [1, 1, 1],
    [-1, 1, 1],
    [-1, -1, 1],
    [1, -1, 1],
  ],
  10: Array.from({ length: 5 }, (_, i): Vec => {
    const around = (i * 2 * Math.PI) / 5;
    return [Math.cos(around) * Math.cos(KITE), Math.sin(around) * Math.cos(KITE), Math.sin(KITE)];
  }),
  12: [
    [0, 1, PHI],
    [1, PHI, 0],
    [-1, PHI, 0],
    [PHI, 0, 1],
    [-PHI, 0, 1],
    [0, -1, PHI],
  ],
  20: [
    [1, 1, 1],
    [-1, 1, 1],
    [1, -1, 1],
    [-1, -1, 1],
    [0, 1 / PHI, PHI],
    [0, -1 / PHI, PHI],
    [1 / PHI, PHI, 0],
    [-1 / PHI, PHI, 0],
    [PHI, 0, 1 / PHI],
    [-PHI, 0, 1 / PHI],
  ],
};

/** From the middle to a face, so that all look about as large as each other. */
const REACH: Record<SolidSides, number> = { 4: 17, 6: 28, 8: 27, 10: 30, 12: 35, 20: 36 };

/** The faces in the order of their values. Those across from each other add up to one more than there are. */
function normalsOf(sides: SolidSides): Vec[] {
  if (sides === 4) {
    const corners: Vec[] = [
      [1, 1, 1],
      [1, -1, -1],
      [-1, 1, -1],
      [-1, -1, 1],
    ];
    // Across from the corner that has its value
    return corners.map((corner) => scale(unit(corner), -1));
  }
  const normals: Vec[] = [];
  for (const [i, half] of HALVES[sides].entries()) {
    const one = unit(half);
    // High and low by turns, so that they do not gather on one half
    const at = i % 2 === 0 ? i : sides - 1 - i;
    normals[at] = one;
    normals[sides - 1 - at] = scale(one, -1);
  }
  return normals;
}

type Point = readonly [number, number];

/** What is left of a flat shape where `a * x + b * y <= c`. */
function cut(shape: readonly Point[], a: number, b: number, c: number): Point[] {
  const over = ([x, y]: Point): number => a * x + b * y - c;
  return shape.flatMap((p, i) => {
    const next = shape[(i + 1) % shape.length] ?? p;
    const [here, there] = [over(p), over(next)];
    const kept: Point[] = here <= 0 ? [p] : [];
    if (here * there < 0) {
      const t = here / (here - there);
      kept.push([p[0] + (next[0] - p[0]) * t, p[1] + (next[1] - p[1]) * t]);
    }
    return kept;
  });
}

/** The corners of a face: its plane, cut by those of all the other faces. */
function cornersOf(normal: Vec, normals: readonly Vec[], reach: number): Vec[] {
  const right = along(Math.abs(normal[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0], normal);
  const down = cross(normal, right);
  const far = reach * 9;
  let shape: Point[] = [
    [-far, -far],
    [far, -far],
    [far, far],
    [-far, far],
  ];
  for (const other of normals) {
    if (other === normal) continue;
    const c = reach * (1 - dot(normal, other));
    shape = cut(shape, dot(right, other), dot(down, other), c);
  }
  const middle = scale(normal, reach);
  const points = shape.map(([x, y]) => add(middle, add(scale(right, x), scale(down, y))));
  // Where three planes meet, a corner comes out twice
  return points.filter((p, i) =>
    points.slice(0, i).every((q) => Math.hypot(...minus(p, q)) > 0.01),
  );
}

/** Two digits after the point: a server and a browser may differ in the last ones. */
const round = (n: number): string => String(Math.round(n * 100) / 100 + 0);

const path = (points: readonly Point[]): string =>
  `M${points.map(([x, y]) => `${round(x)} ${round(y)}`).join('L')}Z`;

function solidOf(sides: SolidSides): Solid {
  const normals = normalsOf(sides);
  const reach = REACH[sides];
  const corners: Vec[] = [];
  const faces = normals.map((normal, side): Face => {
    const own = cornersOf(normal, normals, reach);
    for (const p of own) {
      if (corners.every((q) => Math.hypot(...minus(p, q)) > 0.01)) corners.push(p);
    }
    const center = scale(
      own.reduce((sum, p) => add(sum, p), [0, 0, 0]),
      1 / own.length,
    );
    const farthest = own.reduce((best, p) =>
      Math.hypot(...minus(p, center)) > Math.hypot(...minus(best, center)) + 0.01 ? p : best,
    );
    const [first = center, second = center] = own;
    // The top of a number is towards a point of its face, and on a square towards an edge
    const top = sides === 6 ? minus(second, first) : minus(farthest, center);
    const down = scale(along(top, normal), -1);
    const right = cross(down, normal);
    const flat = (p: Vec): Point => {
      const from = minus(p, center);
      return [dot(from, right), dot(from, down)];
    };
    const outline = own.map(flat);
    return {
      normal,
      center,
      right,
      down,
      outline: path(outline),
      inner: path(outline.map(([x, y]) => [x * 0.9, y * 0.9])),
      labels:
        sides === 4
          ? // At each corner the value that is up when that corner is
            normals.flatMap((other, i) => {
              if (i === side) return [];
              const [x, y] = flat(scale(other, -3 * reach));
              const at = (Math.atan2(x, -y) * 180) / Math.PI;
              return [{ value: i + 1, x: x * 0.5, y: y * 0.5, turn: at }];
            })
          : [{ value: side + 1, x: 0, y: 0, turn: 0 }],
    };
  });
  const resting = faces.map((face, i): Turned => {
    if (sides !== 4) return [face.right, face.down, face.normal];
    // It lies on the face without the value, with another one towards the reader
    const up = scale(face.normal, -1);
    const front = along(normals[(i + 1) % 4] ?? up, up);
    return [cross(front, up), front, up];
  });
  return { faces, corners, resting };
}

const made = new Map<SolidSides, Solid>();
export function diceSolid(sides: SolidSides): Solid {
  const solid = made.get(sides) ?? solidOf(sides);
  made.set(sides, solid);
  return solid;
}

/** Seen from above and a little from the front, so that the sides show too. */
const TIP = (28 * Math.PI) / 180;
const [LOW, HIGH] = [Math.cos(TIP), Math.sin(TIP)];
/** From where the light comes: above, on the left, and from behind the reader. */
const LIGHT = unit([-0.45, 0.3, 1]);

/** Where a point over the table is on the picture. */
export const seenAt = ([x, y, z]: Vec): Point => [x, y * LOW - z * HIGH];

/** Whether a face that looks this way is seen, and how dark it is, in percent. */
const isSeen = (normal: Vec): boolean => normal[1] * HIGH + normal[2] * LOW > 0.001;
const darkness = (normal: Vec): number => Math.max(0, 0.95 - dot(normal, LIGHT)) * 42;

export type SeenFace = {
  /** Puts the face where it is seen. Without perspective, that is all it takes. */
  transform: string;
  display: 'inline' | 'none';
  shade: string;
};

/** How the faces of a die look whose middle is at `at`. */
export function seenFaces(solid: Solid, m: Turned, at: Vec): SeenFace[] {
  return solid.faces.map((face) => {
    const normal = turn(m, face.normal);
    const [a, b] = seenAt(turn(m, face.right));
    const [c, d] = seenAt(turn(m, face.down));
    const [e, f] = seenAt(add(at, turn(m, face.center)));
    const four = [a, b, c, d].map((n) => String(Math.round(n * 1e4) / 1e4 + 0)).join(' ');
    return {
      transform: `matrix(${four} ${round(e)} ${round(f)})`,
      display: isSeen(normal) ? 'inline' : 'none',
      shade: `${round(darkness(normal))}%`,
    };
  });
}

/** How high the middle of a die is when its lowest corner is on the table. */
export const heightOf = (solid: Solid, m: Turned): number =>
  Math.max(...solid.corners.map((corner) => -dot(m[2], corner)));

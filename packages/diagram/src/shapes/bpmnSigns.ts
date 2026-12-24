/** The small signs of BPMN, drawn from what its standard says of them, each in a box of 1 by 1. */
import type { Part } from './form';
import { closed, CLOSE, curve, ellipse, jump, line, open, type Path } from './path';

const hollow = (path: Path): Part => ({ path, as: 'paper' });
const solid = (path: Path): Part => ({ path, as: 'solid' });
const lines = (...paths: Path[]): Part[] => paths.map((path) => ({ path, as: 'ink' }));
type Corner = readonly [number, number];

const ENVELOPE: Part[] = [
  hollow(closed([0, 0.17], [1, 0.17], [1, 0.83], [0, 0.83])),
  ...lines(open([0, 0.17], [0.5, 0.55], [1, 0.17])),
];
/** Its flap lies apart from the rest, as no line can be seen on it. */
const SOLID_ENVELOPE: Part[] = [
  solid(closed([0.06, 0.17], [0.94, 0.17], [0.5, 0.5])),
  solid(closed([0, 0.26], [0.5, 0.64], [1, 0.26], [1, 0.83], [0, 0.83])),
];

/** Around the middle: the corners at the distances, one after the other. */
const around = (count: number, far: (i: number) => number, from = -90): Corner[] =>
  Array.from({ length: count }, (_, i) => {
    const angle = ((from + (360 / count) * i) * Math.PI) / 180;
    return [0.5 + Math.cos(angle) * far(i), 0.5 + Math.sin(angle) * far(i)];
  });

const CLOCK: Part[] = [
  hollow(ellipse(0, 0, 1, 1)),
  ...lines(
    ...around(12, () => 0.5).map(([x, y]) =>
      open([x, y], [0.5 + (x - 0.5) * 0.82, 0.5 + (y - 0.5) * 0.82]),
    ),
    open([0.54, 0.12], [0.5, 0.5], [0.8, 0.52]),
  ),
];
const PAGE: Part[] = [
  hollow(closed([0.18, 0], [0.82, 0], [0.82, 1], [0.18, 1])),
  ...lines(...[0.14, 0.38, 0.62, 0.86].map((y) => open([0.28, y], [0.72, y]))),
];

/** A plus with arms of that half width, turned by so many degrees. */
function plus(half: number, degrees = 0): Path {
  const [a, b] = [0.5 - half, 0.5 + half];
  const angle = (degrees * Math.PI) / 180;
  const corners: Corner[] = [
    [a, 0],
    [b, 0],
    [b, a],
    [1, a],
    [1, b],
    [b, b],
    [b, 1],
    [a, 1],
    [a, b],
    [0, b],
    [0, a],
    [a, a],
  ];
  return closed(
    ...corners.map(([x, y]): Corner => {
      const [dx, dy] = [x - 0.5, y - 0.5];
      return [
        0.5 + dx * Math.cos(angle) - dy * Math.sin(angle),
        0.5 + dx * Math.sin(angle) + dy * Math.cos(angle),
      ];
    }),
  );
}
export const ARROW: Path = closed(
  [0, 0.32],
  [0.58, 0.32],
  [0.58, 0.12],
  [1, 0.5],
  [0.58, 0.88],
  [0.58, 0.68],
  [0, 0.68],
);
const BACK: Path[] = [
  closed([0.5, 0.15], [0.5, 0.85], [0, 0.5]),
  closed([1, 0.15], [1, 0.85], [0.5, 0.5]),
];

/** The signs that are hollow where an event waits for something, and solid where it sends it. */
const EVENTS: Readonly<Record<string, readonly Path[]>> = {
  escalation: [closed([0.5, 0], [0.88, 1], [0.5, 0.62], [0.12, 1])],
  link: [ARROW],
  error: [closed([0, 1], [0.28, 0.12], [0.62, 0.6], [1, 0], [0.72, 0.9], [0.38, 0.42])],
  cancel: [plus(0.1, 45)],
  compensation: BACK,
  signal: [closed([0.5, 0.02], [1, 0.9], [0, 0.9])],
  multiple: [closed(...around(5, () => 0.52))],
  parallelMultiple: [plus(0.12)],
};
/** The sign of an event. The clock and the page are only ever waited for. */
export function eventSign(symbol: string, isSolid: boolean): readonly Part[] {
  if (symbol === 'message') return isSolid ? SOLID_ENVELOPE : ENVELOPE;
  if (symbol === 'timer') return CLOCK;
  if (symbol === 'conditional') return PAGE;
  const paths = Object.hasOwn(EVENTS, symbol) ? (EVENTS[symbol] ?? []) : [];
  return paths.map(isSolid ? solid : hollow);
}

export const GATEWAYS: Readonly<Record<string, readonly Part[]>> = {
  exclusive: [solid(plus(0.09, 45))],
  parallel: [solid(plus(0.09))],
  complex: [solid(plus(0.07)), solid(plus(0.07, 45))],
};

/** With a flat top on each of eight teeth. */
const gear = around(32, (i) => (i % 4 < 2 ? 0.5 : 0.36), -95);
const fingers = [0.34, 0.5, 0.66, 0.82];
/** What does the work of a task. */
export const TASKS: Readonly<Record<string, readonly Part[]>> = {
  user: [
    hollow([
      jump(0.02, 1),
      curve(0.02, 0.68, 0.2, 0.54, 0.5, 0.54),
      curve(0.8, 0.54, 0.98, 0.68, 0.98, 1),
      CLOSE,
    ]),
    hollow(ellipse(0.27, 0, 0.46, 0.56)),
  ],
  service: [hollow(closed(...gear)), hollow(ellipse(0.34, 0.34, 0.32, 0.32))],
  send: SOLID_ENVELOPE,
  receive: ENVELOPE,
  manual: [
    hollow([
      jump(0, 0.36),
      curve(0.12, 0.18, 0.3, 0.1, 0.5, 0.1),
      curve(0.62, 0.1, 0.62, 0.26, 0.46, 0.26),
      line(0.94, 0.26),
      curve(1.02, 0.26, 1.02, 0.42, 0.94, 0.42),
      curve(1.02, 0.42, 1.02, 0.58, 0.92, 0.58),
      curve(1, 0.58, 1, 0.74, 0.88, 0.74),
      curve(0.94, 0.74, 0.94, 0.9, 0.8, 0.9),
      line(0.24, 0.9),
      curve(0.1, 0.9, 0, 0.82, 0, 0.7),
      CLOSE,
    ]),
    ...lines(...fingers.slice(1).map((y) => open([0.5, y - 0.08], [0.92, y - 0.08]))),
  ],
  businessRule: [
    hollow(closed([0, 0.12], [1, 0.12], [1, 0.88], [0, 0.88])),
    { path: closed([0, 0.12], [1, 0.12], [1, 0.36], [0, 0.36]), as: 'shade' },
    ...lines(open([0, 0.62], [1, 0.62]), open([0.3, 0.36], [0.3, 0.88])),
  ],
  script: [
    hollow([
      jump(0.3, 0),
      line(1, 0),
      curve(0.62, 0.3, 1.08, 0.66, 0.72, 1),
      line(0.02, 1),
      curve(0.38, 0.66, -0.08, 0.3, 0.3, 0),
      CLOSE,
    ]),
    ...lines(
      open([0.32, 0.2], [0.72, 0.2]),
      open([0.28, 0.4], [0.7, 0.4]),
      open([0.32, 0.6], [0.76, 0.6]),
      open([0.3, 0.8], [0.72, 0.8]),
    ),
  ],
};

export const COLLECTION: readonly Part[] = lines(
  ...[0.2, 0.5, 0.8].map((x) => open([x, 0.05], [x, 0.95])),
);
/** What is said at the foot of a task, from left to right, under the names of the files. */
export const FOOT: readonly (readonly [string, readonly Part[]])[] = [
  [
    'isLoopStandard',
    lines(
      [
        jump(0.3, 0.92),
        curve(-0.12, 0.66, 0.06, 0.04, 0.5, 0.04),
        curve(1.08, 0.04, 1.1, 0.86, 0.6, 0.96),
      ],
      open([0.08, 0.96], [0.32, 0.94], [0.34, 0.68]),
    ),
  ],
  ['isLoopMultiParallel', COLLECTION],
  ['isLoopMultiSeq', lines(...[0.2, 0.5, 0.8].map((y) => open([0.05, y], [0.95, y])))],
  ['isLoopComp', BACK.map(hollow)],
  [
    'isLoopSub',
    [
      hollow(closed([0, 0], [1, 0], [1, 1], [0, 1])),
      ...lines(open([0.5, 0.2], [0.5, 0.8]), open([0.2, 0.5], [0.8, 0.5])),
    ],
  ],
  [
    'isAdHoc',
    [
      solid([
        jump(0, 0.62),
        curve(0.2, 0.2, 0.36, 0.3, 0.55, 0.46),
        curve(0.72, 0.58, 0.84, 0.5, 1, 0.3),
        line(1, 0.5),
        curve(0.8, 0.86, 0.64, 0.8, 0.45, 0.64),
        curve(0.28, 0.52, 0.16, 0.6, 0, 0.8),
        CLOSE,
      ]),
    ],
  ],
];

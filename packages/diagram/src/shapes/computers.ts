/** The computers of a network and what stands beside them, each drawn in a box of its own size. */
import {
  arrow,
  box,
  ink,
  paper,
  ring,
  row,
  screen,
  shade,
  size,
  solid,
  type Device,
} from './deviceTools';
import type { Part } from './form';
import { closed, CLOSE, curve, ellipse, jump, line, mapped, open, type Path } from './path';

/** A case with one drive over the other. */
const units = (x: number, width: number, tops: readonly number[], height: number): Part[] => [
  ...tops.flatMap((y) => shade(box(x, y, width, height, 2))),
  ...tops.flatMap((y) => ink(open([x + 7, y + height / 2], [x + width - 20, y + height / 2]))),
  ...tops.flatMap((y) => solid(ring(x + width - 9, y + height / 2, 2))),
];
const SERVER: Device = {
  size: size(70, 100),
  body: box(0, 0, 70, 100),
  on: units(8, 54, [10, 32, 54], 16),
};
/** A server with a sign at its corner, on a ground of its own. */
const serverWith = (...sign: readonly Part[]): Device => ({
  size: size(100, 100),
  body: box(0, 0, 70, 100),
  on: [...units(8, 54, [10, 32, 54], 16), ...paper(ring(74, 74, 26)), ...sign],
});
const drum = (top: number, width: number, height: number): Path => [
  jump(0, top + 10),
  curve(0, top - 3, width, top - 3, width, top + 10),
  line(width, top + height - 10),
  curve(width, top + height + 3, 0, top + height + 3, 0, top + height - 10),
  CLOSE,
];
const rim = (y: number, width: number): Path => [
  jump(0, y),
  curve(0, y + 13, width, y + 13, width, y),
];

export const COMPUTERS = {
  netServer: SERVER,
  netWebServer: serverWith(...ink(ellipse(63, 48, 22, 52), open([48, 74], [100, 74]))),
  netMailServer: serverWith(
    ...shade(box(59, 64, 30, 20, 1)),
    ...ink(open([59, 65], [74, 76], [89, 65])),
  ),
  netProxyServer: serverWith(...ink(...arrow(60, 69, 28), ...arrow(88, 80, -28))),
  netDatabaseServer: serverWith(
    ...shade(mapped(drum(0, 24, 30), ({ x, y }) => ({ x: x + 62, y: y + 59 }))),
    ...ink(mapped(rim(10, 24), ({ x, y }) => ({ x: x + 62, y: y + 59 }))),
  ),
  netRack: {
    size: size(60, 110),
    body: box(0, 0, 60, 110, 2),
    on: [...units(6, 48, [8, 24, 40, 56], 12), ...shade(box(6, 74, 48, 28, 1))],
  },
  netMainframe: {
    size: size(100, 100),
    body: box(0, 0, 100, 100, 2),
    on: [
      ...ink(open([50, 0], [50, 100])),
      ...units(7, 36, [10, 26], 12),
      ...ink(...row(5, 50, 9).map((y) => open([10, y], [40, y]))),
      ...screen(60, 12, 30, 22),
      ...solid(ring(64, 46, 2), ring(72, 46, 2), ring(80, 46, 2)),
      ...ink(...row(3, 68, 9).map((y) => open([60, y], [90, y]))),
    ],
  },
  netStorage: {
    size: size(80, 90),
    body: drum(0, 80, 90),
    on: [
      ...ink(rim(10, 80), rim(35, 80), rim(60, 80)),
      ...solid(ring(66, 32, 2.5), ring(66, 57, 2.5), ring(66, 80, 2.5)),
    ],
  },
  netNas: {
    size: size(100, 60),
    body: box(0, 0, 100, 60),
    on: [
      ...shade(...row(4, 8, 18).map((x) => box(x, 9, 14, 42, 2))),
      ...ink(...row(4, 15, 18).map((x) => open([x, 15], [x, 26]))),
      ...solid(ring(88, 16, 2.5), ring(88, 26, 2.5)),
    ],
  },
  netPc: {
    size: size(100, 80),
    body: box(0, 0, 68, 50),
    on: [
      ...screen(6, 6, 56, 38),
      ...paper(closed([27, 50], [41, 50], [44, 62], [24, 62]), box(6, 68, 56, 12, 3)),
      ...ink(open([14, 74], [54, 74])),
      ...paper(box(74, 0, 26, 80)),
      ...ink(open([79, 12], [95, 12]), open([79, 20], [95, 20])),
      ...solid(ring(87, 66, 3)),
    ],
  },
  netMonitor: {
    size: size(100, 85),
    body: box(0, 0, 100, 65),
    on: [
      ...screen(7, 7, 86, 51),
      ...paper(closed([42, 65], [58, 65], [62, 80], [38, 80])),
      ...ink(open([26, 82], [74, 82])),
    ],
  },
  netTerminal: {
    size: size(100, 85),
    body: box(0, 0, 100, 65),
    on: [
      ...screen(7, 7, 86, 51),
      ...ink(open([16, 18], [26, 26], [16, 34]), open([32, 36], [48, 36])),
      ...paper(closed([42, 65], [58, 65], [62, 80], [38, 80])),
      ...ink(open([26, 82], [74, 82])),
    ],
  },
  netLaptop: {
    size: size(100, 66),
    body: box(14, 0, 72, 50),
    on: [
      ...screen(20, 6, 60, 38),
      ...paper(closed([12, 50], [88, 50], [100, 62], [98, 66], [2, 66], [0, 62])),
      ...ink(open([42, 58], [58, 58])),
    ],
  },
  netTablet: {
    size: size(100, 72),
    body: box(0, 0, 100, 72, 7),
    on: [...screen(9, 7, 82, 58), ...solid(ring(95.5, 36, 1.8))],
  },
  netMobile: {
    size: size(50, 96),
    body: box(0, 0, 50, 96, 8),
    on: [...screen(5, 12, 40, 68), ...ink(open([20, 6], [30, 6])), ...solid(ring(25, 88, 3))],
  },
  netPhone: {
    size: size(100, 72),
    body: closed([18, 24], [82, 24], [94, 72], [6, 72]),
    on: [
      ...paper([
        jump(0, 24),
        curve(0, -7, 100, -7, 100, 24),
        line(78, 26),
        curve(76, 13, 24, 13, 22, 26),
        CLOSE,
      ]),
      ...solid(...[36, 48, 60].flatMap((y) => [36, 50, 64].map((x) => ring(x, y, 3)))),
    ],
  },
  netPrinter: {
    size: size(100, 88),
    body: box(0, 30, 100, 40),
    on: [
      ...paper(
        closed([22, 0], [78, 0], [78, 30], [22, 30]),
        closed([22, 56], [78, 56], [78, 88], [22, 88]),
      ),
      ...ink(open([32, 68], [68, 68]), open([32, 78], [58, 78]), open([14, 56], [86, 56])),
      ...solid(ring(88, 41, 3)),
    ],
  },
  netScanner: {
    size: size(100, 60),
    body: box(0, 34, 100, 26),
    on: [
      ...paper(closed([4, 34], [96, 34], [90, 0], [10, 0])),
      ...ink(open([12, 47], [60, 47])),
      ...solid(ring(78, 47, 3), ring(88, 47, 3)),
    ],
  },
} as const satisfies Readonly<Record<string, Device>>;

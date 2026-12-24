/** What joins the computers of a network, and who uses and guards them. */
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
  wave,
  type Device,
} from './deviceTools';
import type { Part } from './form';
import { closed, CLOSE, curve, jump, line, open, type Path } from './path';

/** A flat case, as the devices of a rack are. */
const flat = (...on: readonly Part[]): Device => ({
  size: size(100, 32),
  body: box(0, 0, 100, 32),
  on,
});
const lamps = (count: number): Part[] => solid(...row(count, 10, 9).map((x) => ring(x, 24, 1.8)));

const head = (x: number, y: number, by = 1): Path => ring(x, y, 14 * by);
const shoulders = (x: number, y: number, by = 1): Path => [
  jump(x - 25 * by, y),
  curve(x - 25 * by, y - 48 * by, x + 25 * by, y - 48 * by, x + 25 * by, y),
  CLOSE,
];
const lock = (isOpen: boolean): Device => ({
  size: size(70, 90),
  body: box(0, 38, 70, 52, 6),
  on: [
    ...ink([
      jump(14, 38),
      line(14, 24),
      curve(14, -7, 56, -7, 56, 24),
      ...(isOpen ? [] : [line(56, 38)]),
    ]),
    ...solid(ring(35, 58, 6), closed([32, 60], [38, 60], [38, 76], [32, 76])),
  ],
});

const mast = (x: number, top: number, bottom: number, half: number): Path[] => [
  open([x - half, bottom], [x, top], [x + half, bottom]),
  ...[0.4, 0.65].map((at) => {
    const [y, wide] = [top + (bottom - top) * at, half * at];
    return open([x - wide, y], [x + wide, y]);
  }),
];
const PORTS = [8, 21, 34, 47, 60, 73, 86] as const;
const BRICKS: Path[] = [
  ...row(4, 20, 20).map((y) => open([0, y], [100, y])),
  ...row(5, 0, 20).flatMap((y, i) =>
    (i % 2 === 0 ? [25, 50, 75] : [12.5, 37.5, 62.5, 87.5]).map((x) => open([x, y], [x, y + 20])),
  ),
];

export const CONNECTIONS = {
  netRouter: {
    size: size(100, 60),
    body: [
      jump(0, 16),
      curve(0, -5, 100, -5, 100, 16),
      line(100, 44),
      curve(100, 65, 0, 65, 0, 44),
      CLOSE,
    ],
    on: ink(
      [jump(0, 16), curve(0, 37, 100, 37, 100, 16)],
      ...arrow(44, 12, -22),
      ...arrow(56, 20, 22),
      ...arrow(44, 21, -16),
      ...arrow(56, 11, 16),
    ),
  },
  netSwitch: flat(...ink(...arrow(20, 10, 60), ...arrow(80, 22, -60)), ...lamps(1)),
  netHub: flat(...shade(...PORTS.map((x) => box(x - 4, 6, 10, 9, 1))), ...lamps(4)),
  netPatchPanel: flat(
    ...shade(...PORTS.flatMap((x) => [box(x - 4, 5, 9, 8, 1), box(x - 4, 19, 9, 8, 1)])),
  ),
  netModem: flat(...ink(open([60, 12], [90, 12]), open([60, 20], [90, 20])), ...lamps(5)),
  netLoadBalancer: {
    size: size(100, 60),
    body: box(0, 0, 100, 60),
    on: [
      ...ink(
        ...arrow(28, 30, 52),
        open([44, 30], [56, 14], [80, 14]),
        open([75, 10], [80, 14], [75, 18]),
        open([44, 30], [56, 46], [80, 46]),
        open([75, 42], [80, 46], [75, 50]),
      ),
      ...paper(ring(22, 30, 8)),
    ],
  },
  netWireless: {
    size: size(100, 76),
    body: box(0, 46, 100, 30),
    on: [
      ...solid(...row(4, 12, 10).map((x) => ring(x, 61, 2)), ring(72, 20, 3)),
      ...ink(
        open([72, 46], [72, 20]),
        ...[14, 24].flatMap((far) => [wave(72, 20, far, 1), wave(72, 20, far, -1)]),
      ),
    ],
  },
  netFirewall: { size: size(100, 100), body: box(0, 0, 100, 100, 2), on: ink(...BRICKS) },
  netTower: {
    size: size(80, 100),
    body: ring(40, 22, 5),
    on: ink(
      ...mast(40, 27, 100, 22),
      ...[16, 28].flatMap((far) => [wave(40, 22, far, 1), wave(40, 22, far, -1)]),
    ),
  },
  netDish: {
    size: size(90, 100),
    body: [jump(12, 6), curve(-12, 50, 34, 92, 78, 68), CLOSE],
    on: [
      ...ink(
        open([45, 37], [66, 14]),
        open([34, 72], [26, 98]),
        open([44, 76], [52, 98]),
        open([14, 98], [64, 98]),
      ),
      ...solid(ring(67, 13, 5)),
    ],
  },
  netSatellite: {
    size: size(100, 70),
    body: box(36, 14, 28, 34),
    on: [
      ...shade(box(0, 18, 28, 26, 1), box(72, 18, 28, 26, 1)),
      ...ink(
        ...[9.3, 18.6, 81.3, 90.6].map((x) => open([x, 18], [x, 44])),
        open([0, 31], [28, 31]),
        open([72, 31], [100, 31]),
        open([28, 31], [36, 31]),
        open([64, 31], [72, 31]),
        open([50, 48], [50, 56]),
        [jump(36, 66), curve(40, 52, 60, 52, 64, 66)],
      ),
      ...solid(ring(50, 64, 2.5)),
    ],
  },
  netUser: { size: size(56, 80), body: shoulders(28, 80, 1.1), on: paper(head(28, 20, 1.2)) },
  netUsers: {
    size: size(100, 80),
    body: shoulders(24, 70, 0.9),
    on: paper(
      head(24, 20, 0.9),
      shoulders(76, 70, 0.9),
      head(76, 20, 0.9),
      shoulders(50, 80, 1.1),
      head(50, 24, 1.1),
    ),
  },
  netCamera: {
    size: size(100, 70),
    body: closed([22, 4], [96, 22], [88, 48], [14, 30]),
    on: [
      ...paper(closed([88, 24], [100, 27], [93, 46], [82, 43])),
      ...ink(open([42, 38], [36, 58], [0, 58]), open([0, 46], [0, 70])),
      ...solid(ring(32, 18, 3)),
    ],
  },
  netLock: lock(false),
  netUnlocked: lock(true),
  netFingerprint: {
    size: size(64, 90),
    body: box(0, 0, 64, 90, 8),
    on: ink(
      ...[8, 14, 20].map((by): Path => [
        jump(32 - by, 56),
        line(32 - by, 38),
        curve(32 - by, 38 - by * 1.35, 32 + by, 38 - by * 1.35, 32 + by, 38),
        line(32 + by, 52 + by / 2),
      ]),
      open([32, 38], [32, 64]),
      open([20, 78], [44, 78]),
    ),
  },
  netVirus: {
    size: size(90, 90),
    body: ring(45, 45, 26),
    on: [
      ...ink(
        ...row(8, 0, Math.PI / 4).map((turn) =>
          open(
            [45 + Math.cos(turn) * 26, 45 + Math.sin(turn) * 26],
            [45 + Math.cos(turn) * 39, 45 + Math.sin(turn) * 39],
          ),
        ),
      ),
      ...solid(
        ...row(8, 0, Math.PI / 4).map((turn) =>
          ring(45 + Math.cos(turn) * 41, 45 + Math.sin(turn) * 41, 4),
        ),
        ring(37, 39, 4),
        ring(54, 43, 5),
        ring(42, 55, 3.5),
      ),
    ],
  },
  netUsb: {
    size: size(40, 96),
    body: box(4, 30, 32, 66, 6),
    on: [
      ...paper(box(9, 0, 22, 30, 1)),
      ...solid(box(14, 9, 4, 7, 0), box(22, 9, 4, 7, 0)),
      ...ink(open([13, 84], [27, 84])),
    ],
  },
  netUps: {
    size: size(60, 90),
    body: box(0, 0, 60, 90),
    on: [
      ...screen(10, 10, 40, 16),
      ...solid(closed([34, 36], [18, 60], [28, 60], [24, 80], [42, 53], [31, 53])),
    ],
  },
  netProjector: {
    size: size(100, 46),
    body: box(0, 6, 100, 34),
    on: [
      ...paper(ring(72, 23, 13)),
      ...shade(ring(72, 23, 7)),
      ...ink(
        open([12, 17], [44, 17]),
        open([12, 25], [44, 25]),
        open([14, 40], [14, 46]),
        open([86, 40], [86, 46]),
      ),
    ],
  },
  netGamepad: {
    size: size(100, 64),
    body: [
      jump(26, 6),
      line(74, 6),
      curve(96, 6, 108, 64, 88, 64),
      curve(76, 64, 74, 46, 64, 46),
      line(36, 46),
      curve(26, 46, 24, 64, 12, 64),
      curve(-8, 64, 4, 6, 26, 6),
      CLOSE,
    ],
    on: [
      ...ink(open([28, 18], [28, 34]), open([20, 26], [36, 26])),
      ...solid(ring(72, 20, 3), ring(72, 32, 3), ring(66, 26, 3), ring(78, 26, 3)),
    ],
  },
  netOffice: {
    size: size(80, 100),
    body: box(0, 0, 80, 100, 1),
    on: [
      ...shade(...[12, 32, 52].flatMap((y) => [10, 33, 56].map((x) => box(x, y, 14, 12, 0)))),
      ...paper(box(30, 76, 20, 24, 0)),
    ],
  },
  /** One pipe that others join from both sides. */
  netBus: { size: size(200, 20), body: box(0, 0, 200, 20, 9) },
} as const satisfies Readonly<Record<string, Device>>;

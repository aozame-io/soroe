/**
 * The drawings of the error screens, as data: `ErrorPage` draws them as JSX, and pages without a
 * framework (Soroe's preview, the 404 of its servers) as text, from the same shapes. Blocks that
 * are lined up, with one thing out of line, in the accent color.
 */

export const ERROR_KINDS = [
  'notFound',
  'forbidden',
  'signedOut',
  'serverError',
  'maintenance',
  'offline',
  'busy',
  'loadFailed',
] as const;

/** What went wrong, as far as the drawing and the words go. */
export type ErrorKind = (typeof ERROR_KINDS)[number];

type Paint = 'line' | 'soft' | 'dash' | 'solid' | 'accent' | 'accentLine' | 'onAccent';

/** The colors come from the tokens of the page, so a drawing follows light, dark and a theme. */
export const ART_PAINT: Readonly<Record<Paint, Readonly<Record<string, string>>>> = {
  line: { fill: 'none', stroke: 'currentColor', strokeWidth: '2.5', strokeLinecap: 'round' },
  soft: { fill: 'var(--soroe-surface-hover)', stroke: 'currentColor', strokeWidth: '2.5' },
  dash: {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '2.5',
    strokeLinecap: 'round',
    strokeDasharray: '5 6',
  },
  solid: { fill: 'currentColor' },
  accent: { fill: 'var(--soroe-accent)' },
  accentLine: {
    fill: 'none',
    stroke: 'var(--soroe-accent)',
    strokeWidth: '4.5',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  },
  onAccent: { fill: 'var(--soroe-on-accent)' },
};

export type ArtShape = {
  tag: 'rect' | 'circle' | 'path' | 'line';
  paint: Paint;
  /** The geometry, as SVG attributes. */
  at: Readonly<Record<string, string | number>>;
};

const rect = (
  paint: Paint,
  x: number,
  y: number,
  width: number,
  height: number,
  rx = 6,
  transform?: string,
): ArtShape => ({
  tag: 'rect',
  paint,
  at: { x, y, width, height, rx, ...(transform === undefined ? {} : { transform }) },
});
const circle = (paint: Paint, cx: number, cy: number, r: number): ArtShape => ({
  tag: 'circle',
  paint,
  at: { cx, cy, r },
});
const path = (paint: Paint, d: string): ArtShape => ({ tag: 'path', paint, at: { d } });
const line = (paint: Paint, x1: number, y1: number, x2: number, y2: number): ArtShape => ({
  tag: 'line',
  paint,
  at: { x1, y1, x2, y2 },
});

export const ART_WIDTH = 160;
export const ART_HEIGHT = 120;

export const ERROR_ART: Readonly<Record<ErrorKind, readonly ArtShape[]>> = {
  // A grid with one place empty: the block that belongs there has drifted off
  notFound: [
    rect('soft', 26, 30, 28, 28),
    rect('soft', 62, 30, 28, 28),
    rect('dash', 98, 30, 28, 28),
    rect('soft', 26, 66, 28, 28),
    rect('soft', 62, 66, 28, 28),
    rect('soft', 98, 66, 28, 28),
    rect('accent', 118, 6, 24, 24, 6, 'rotate(18 130 18)'),
  ],
  // A door with a lock on it
  forbidden: [
    rect('soft', 46, 16, 68, 90, 8),
    line('line', 30, 106, 130, 106),
    path('accentLine', 'M70 62v-9a10 10 0 0 1 20 0v9'),
    rect('accent', 63, 60, 34, 27, 6),
    circle('onAccent', 80, 71, 3.5),
    rect('onAccent', 78.5, 71, 3, 8, 1.5),
  ],
  // An open door, and the way out of it
  signedOut: [
    rect('soft', 34, 16, 58, 90, 8),
    line('line', 20, 106, 140, 106),
    circle('solid', 80, 62, 3),
    path('accentLine', 'M104 62h34M126 50l12 12l-12 12'),
  ],
  // Three machines on top of each other, and the one in the middle has slipped
  serverError: [
    rect('soft', 32, 18, 96, 24, 7),
    circle('solid', 46, 30, 2.5),
    circle('solid', 56, 30, 2.5),
    line('line', 96, 30, 114, 30),
    rect('soft', 32, 48, 96, 24, 7, 'rotate(-7 80 60)'),
    path('accent', 'M84 40l-13 21h10l-5 19l17 -25h-10l5 -15z'),
    rect('soft', 32, 78, 96, 24, 7),
    circle('solid', 46, 90, 2.5),
    circle('solid', 56, 90, 2.5),
    line('line', 96, 90, 114, 90),
  ],
  // A cone on the floor, between the blocks that are being moved
  maintenance: [
    rect('soft', 16, 68, 26, 26),
    rect('soft', 120, 52, 26, 26, 6, 'rotate(12 133 65)'),
    path('accent', 'M77 20h6l22 66h-50z'),
    path('onAccent', 'M70.5 44h19l3.5 10h-26zM63.5 66h33l3.5 10h-40z'),
    rect('accent', 46, 84, 68, 12, 4),
    line('line', 10, 104, 150, 104),
  ],
  // The waves of a connection, crossed out
  offline: [
    path('line', 'M40.4 54.4a56 56 0 0 1 79.2 0'),
    path('line', 'M53.1 67.1a38 38 0 0 1 53.8 0'),
    path('line', 'M65.9 79.9a20 20 0 0 1 28.2 0'),
    circle('solid', 80, 95, 5),
    line('accentLine', 46, 100, 114, 28),
  ],
  // Many waiting in a row for one narrow door
  busy: [
    rect('soft', 122, 28, 20, 66, 6),
    line('line', 10, 104, 150, 104),
    circle('soft', 24, 82, 11),
    circle('soft', 52, 82, 11),
    circle('soft', 80, 82, 11),
    circle('accent', 106, 82, 11),
    circle('solid', 46, 50, 2.5),
    circle('solid', 56, 50, 2.5),
    circle('solid', 66, 50, 2.5),
  ],
  // A page that only came half, and the arrow that asks for it again
  loadFailed: [
    rect('soft', 22, 16, 78, 88, 8),
    line('line', 36, 36, 70, 36),
    line('line', 36, 52, 86, 52),
    line('dash', 36, 68, 78, 68),
    path('accentLine', 'M141 88a13 13 0 1 1 -3.8 -9.2M140 69v10h-10'),
  ],
};

const kebab = (name: string): string => name.replaceAll(/[A-Z]/gu, (c) => `-${c.toLowerCase()}`);

/**
 * A drawing as text, for a page that is written as a string. It says nothing by itself
 * (`aria-hidden`): the words beside it do. Nothing in it comes from outside, so it needs no escaping.
 */
export function errorArtSvg(kind: ErrorKind, className?: string): string {
  const shapes = ERROR_ART[kind]
    .map(({ tag, paint, at }) => {
      const attrs = Object.entries(at)
        .map(([name, value]) => `${name}="${String(value)}"`)
        .join(' ');
      const style = Object.entries(ART_PAINT[paint])
        .map(([name, value]) => `${kebab(name)}:${value}`)
        .join(';');
      return `<${tag} ${attrs} style="${style}"/>`;
    })
    .join('');
  const own = className === undefined ? '' : ` class="${className}"`;
  return `<svg${own} viewBox="0 0 ${String(ART_WIDTH)} ${String(ART_HEIGHT)}" width="${String(ART_WIDTH)}" height="${String(ART_HEIGHT)}" aria-hidden="true">${shapes}</svg>`;
}

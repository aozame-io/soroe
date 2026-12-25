/** `drawingSvg` of `@soroe/ui/draw`: the picture of a drawing, also of one that others saved. */
import { expect, test } from 'bun:test';

import type { DrawShape as Shape } from '../../../packages/ui/jsx/index';
import { setupDom } from '../../dom';

setupDom();
const { drawingSvg } = await import('../../../packages/ui/draw/svg');

const LINE: Shape = {
  kind: 'line',
  points: [
    { x: 0, y: 0 },
    { x: 100, y: 100 },
  ],
  color: '#e5232e',
  width: 4,
};
const size = { width: 640, height: 360 };
const read = (svg: string): Document => new DOMParser().parseFromString(svg, 'image/svg+xml');

test('it is as large as the photo, in the numbers of the drawing', () => {
  const svg = drawingSvg([LINE], size);
  expect(svg).toContain('width="640" height="360" viewBox="0 0 1000 562.5"');
  expect(svg).toContain('<path d="M0.0 0.0L100.0 100.0" stroke="#e5232e" stroke-width="4"/>');
});

test('a text keeps its lines, and nothing in it or in its color is read as markup', () => {
  const points = [
    { x: 10, y: 20 },
    { x: 90, y: 60 },
  ] as const;
  const page = read(
    drawingSvg(
      [{ kind: 'text', text: '<b>\n"a" & b', points, color: '"><script>', width: 4 }],
      size,
    ),
  );
  expect([...page.querySelectorAll('tspan')].map((el) => el.textContent)).toEqual([
    '<b>',
    '"a" & b',
  ]);
  expect(page.querySelector('script, b')).toBeNull();
  // No color, so black
  expect(page.querySelector('text')?.getAttribute('fill')).toBe('#000000');
});

test('a saved drawing that was tampered with brings in no markup, whichever value has it', () => {
  const bad = '1"/><script>alert(1)</script><g a="';
  const at = { x: bad, y: bad };
  const points = [at, at, at];
  const color = bad;
  const width = bad;
  const kinds = ['pen', 'line', 'arrow', 'rectangle', 'ellipse', bad];
  // As from JSON: nothing holds it to the types
  const shapes: unknown = [
    { kind: 'text', text: bad, points, color, width },
    { kind: 'text', text: 7, points, color, width },
    ...kinds.map((kind) => ({ kind, points, color, width })),
  ];
  const svg = drawingSvg(shapes as Shape[], { width: bad, height: bad } as unknown as typeof size);
  expect(svg).not.toContain('<script');
  const texts = ['text', 'tspan', 'text', 'tspan'];
  const paths = Array.from({ length: kinds.length * 2 }, () => 'path');
  expect(Array.from(read(svg).querySelectorAll('*'), (el) => el.tagName)).toEqual([
    'svg',
    ...texts,
    ...paths,
  ]);
});

test.each(['red', '#e5232e', 'rgb(0 0 0 / 55%)', 'oklch(0.7 0.1 30)'])('%s is a color', (color) => {
  expect(drawingSvg([{ ...LINE, color }], size)).toContain(`stroke="${color}"`);
});

test.each(['url(https://example.com/a.svg#b)', String.raw`u\72l(https://example.com/a.svg#b)`])(
  '%s would load something, and is black instead',
  (color) => {
    const svg = drawingSvg([{ ...LINE, color }], size);
    expect(svg).toContain('stroke="#000000"');
    expect(svg).not.toContain('example.com');
  },
);

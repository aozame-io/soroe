/** The lines that `soroe test --visual` prints below a story (docs/writing-tests/visual-testing). */
import { expect, test } from 'bun:test';

import { reportVisual } from '../../src/server/runner/visualRunner';
import type { VisualResult } from '../../src/server/visual/visual';

const shot = (over: Partial<VisualResult>): VisualResult => ({
  id: 'button--primary',
  label: 'Button › Primary',
  viewport: { width: 1280, height: 720 },
  file: 'button--primary.png',
  status: 'passed',
  images: {},
  ...over,
});
const plain = (results: VisualResult[]): string[] =>
  // eslint-disable-next-line no-control-regex -- the colors of a terminal
  reportVisual(results).map((line) => line.replaceAll(/\u001B\[\d+m/gu, ''));

test('a screenshot that matches says nothing, one within the tolerance says by how much', () => {
  expect(plain([shot({}), shot({ diffPixels: 0, diffRatio: 0 })])).toEqual([]);
  const [line, ...rest] = plain([shot({ diffPixels: 12, diffRatio: 0.0005 })]);
  expect(rest).toEqual([]);
  expect(line).toStartWith('      visual 1280×720: ');
  expect(line).toEndWith(' within tolerance');
});

test('a failure names its status, its size and the reason', () => {
  expect(
    plain([
      shot({ status: 'changed', message: '3.2% of the pixels differ' }),
      shot({ status: 'missing', mode: 'dark', viewport: { width: 390, height: 844 } }),
      shot({ status: 'error', message: 'the sizes differ' }),
    ]),
  ).toEqual([
    '      visual changed 1280×720: 3.2% of the pixels differ',
    '      visual missing dark (390×844): ',
    '      visual error 1280×720: the sizes differ',
  ]);
});

test('a new or updated baseline names its file, and its mode when it has one', () => {
  expect(
    plain([
      shot({ status: 'new' }),
      shot({
        status: 'updated',
        mode: 'dark',
        file: 'button--primary-dark.png',
        message: 'was 2×',
      }),
      shot({ status: 'obsolete' }),
    ]),
  ).toEqual([
    '      visual new 1280×720 → button--primary.png',
    '      visual updated dark (1280×720) → button--primary-dark.png (was 2×)',
  ]);
});

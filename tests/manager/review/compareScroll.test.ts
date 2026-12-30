/** Scrolling the frames of a comparison together: what the oracle (tests/oracles/catalog/compareScroll.test.ts) leaves out. */
import { expect, test } from 'bun:test';

import { scrollTogether } from '../../../src/ui/manager/review/compareScroll';
import { scrollPage } from '../../support/scrollPage';

function settle(pages: ReturnType<typeof scrollPage>[]): void {
  // oxlint-disable-next-line no-restricted-syntax -- 片方の動きがもう片方を動かすので、どちらも止まるまで繰り返す
  while (pages.map((p) => p.drain()).some(Boolean));
}

test('a frame that joins later goes where the others are', () => {
  const [a, b] = [scrollPage(2000), scrollPage(2000)];
  const together = scrollTogether(() => [a.win, b.win]);
  together.watch(a.win);
  together.to({ x: 0, y: 300 });
  expect(b.state.y).toBe(300);
  b.state.y = 0; // it loaded another page
  together.watch(b.win);
  expect(b.state.y).toBe(300);
});

test('after stop, the frames scroll on their own', () => {
  const [a, b] = [scrollPage(2000), scrollPage(2000)];
  const together = scrollTogether(() => [a.win, b.win]);
  [a, b].forEach((p) => {
    together.watch(p.win);
  });
  together.to({ x: 0, y: 300 });
  settle([a, b]);
  together.stop();
  a.moveTo(700);
  a.resize(1000);
  settle([a, b]);
  expect([a.state.y, b.state.y]).toEqual([700, 300]);
});

test('a frame whose address led to another origin is left alone', () => {
  const a = scrollPage(2000);
  const elsewhere = {
    get document(): Document {
      throw new DOMException(
        'Blocked a frame from accessing a cross-origin frame.',
        'SecurityError',
      );
    },
  } as Window;
  const together = scrollTogether(() => [a.win, elsewhere, null]);
  together.watch(a.win);
  together.watch(elsewhere);
  together.to({ x: 0, y: 300 });
  a.moveTo(500);
  settle([a]);
  expect(a.state.y).toBe(500);
});

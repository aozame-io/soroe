/** Which drawings an app only gives back, and which it wants opened. */
import { expect, test } from 'bun:test';

import { createEchoes } from '../src/echoes';
import { newDiagram } from '../src/model';

const [a, b, c] = [newDiagram('a'), newDiagram('b'), newDiagram('c')];

test('each telling is given back once, late or with some left out', () => {
  const { told, isBack } = createEchoes();
  for (const one of [a, b, c]) told(one);
  expect([isBack(a), isBack(c), isBack(b)]).toEqual([true, true, false]);
});
test('an undo tells of a drawing again while the first telling is on its way', () => {
  const { told, isBack } = createEchoes();
  for (const one of [a, b, a]) told(one);
  expect([isBack(a), isBack(b), isBack(a), isBack(a)]).toEqual([true, true, true, false]);
});
test('after another drawing, the ones before it are drawings to open', () => {
  const { told, isBack } = createEchoes();
  told(a);
  expect([isBack(b), isBack(a)]).toEqual([false, false]);
});

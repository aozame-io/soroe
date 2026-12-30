/** How the draw addon takes the mouse, pen, fingers and keyboard from the page (happy-dom). */
import { expect, test } from 'bun:test';

import { CLOSE } from '../../../src/ui/addons/draw/shared';
import {
  all,
  drag,
  host,
  only,
  paths,
  point,
  press,
  sent,
  shapes,
  take,
} from '../../support/drawPreview';

test('the events do not reach the story, but those of a play function do', () => {
  const seen: string[] = [];
  const save = document.querySelector('#save');
  const note = (e: Event): void => void seen.push(e.type);
  document.addEventListener('click', note);
  only('.glass').click();
  expect(seen).toEqual([]);
  save?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  expect(seen).toEqual(['click']);
  take('none');
  expect(only('.glass').hidden).toBe(true);
  only('.glass').click();
  document.removeEventListener('click', note);
  // The drawing stays, and the page is the user's
  expect(host()).not.toBeNull();
});

test('the keyboard moves a cross, and draws between two presses of Enter', () => {
  take('line');
  press('ArrowLeft');
  press('Enter');
  press('ArrowRight', { shiftKey: true });
  press('ArrowUp');
  press(' ');
  const x = innerWidth / 2 - 10;
  const y = innerHeight / 2;
  expect(paths()).toEqual([
    `M${x.toFixed(1)} ${y.toFixed(1)}L${(x + 50).toFixed(1)} ${(y - 10).toFixed(1)}`,
  ]);
  expect(all('[data-cross]')).toHaveLength(1);
  // The mouse takes over, and what the keyboard had begun is dropped
  press('Enter');
  point('pointerdown', { x: 5, y: 5 });
  point('pointercancel', { x: 5, y: 5 });
  expect(shapes()).toHaveLength(1);
  // Other keys are the catalog's
  expect(press('m').defaultPrevented).toBe(false);
  expect(press('ArrowLeft', { altKey: true }).defaultPrevented).toBe(false);
  take('text');
  press('Enter');
  expect(all('textarea')).toHaveLength(1);
});

test('Escape drops the stroke, and then closes', () => {
  point('pointerdown', { x: 5, y: 5 });
  expect(shapes()).toHaveLength(1);
  press('Escape');
  expect(shapes()).toHaveLength(0);
  expect(sent.some(([name]) => name === CLOSE)).toBe(false);
  press('Escape');
  expect(sent.at(-1)).toEqual([CLOSE]);
});

test('two fingers scroll instead of drawing', () => {
  const by: ScrollToOptions[] = [];
  const page = document.createElement('div');
  page.style.overflowY = 'auto';
  Object.defineProperty(page, 'scrollHeight', { value: 900 });
  page.scrollBy = (o?: ScrollToOptions | number) => void by.push(o as ScrollToOptions);
  document.body.append(page);
  document.elementsFromPoint = () => [page];
  const one = { pointerType: 'touch', pointerId: 11 };
  const two = { pointerType: 'touch', pointerId: 12 };
  point('pointerdown', { x: 10, y: 100, ...one });
  point('pointermove', { x: 10, y: 90, ...one });
  expect(shapes()).toHaveLength(1);
  point('pointerdown', { x: 50, y: 100, ...two });
  expect(shapes()).toHaveLength(0);
  point('pointermove', { x: 50, y: 60, ...two });
  expect(by).toEqual([{ left: 0, top: 20, behavior: 'instant' }]);
  page.remove();
  point('pointerup', { x: 10, y: 90, ...one });
  point('pointerup', { x: 50, y: 60, ...two });
  expect(shapes()).toHaveLength(0);
  drag([[1, 1]], one);
  expect(shapes()).toHaveLength(1);
});

test('a hand next to a pen does not draw', () => {
  const hand = { pointerType: 'touch', pointerId: 21 };
  const stylus = { pointerType: 'pen', pointerId: 22 };
  point('pointerdown', { x: 1, y: 1, ...stylus });
  point('pointerdown', { x: 200, y: 200, ...hand });
  point('pointermove', { x: 30, y: 1, ...stylus });
  point('pointerup', { x: 200, y: 200, ...hand });
  point('pointerup', { x: 30, y: 1, ...stylus });
  expect(paths()).toEqual(['M1.0 1.0L30.0 1.0']);
  // Another button of the mouse draws nothing either
  drag([[90, 90]], { button: 2 });
  expect(shapes()).toHaveLength(1);
});

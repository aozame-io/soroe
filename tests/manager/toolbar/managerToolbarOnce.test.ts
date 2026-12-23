import { expect, test } from 'bun:test';

import { askForToolbar, drawToolbarOnce } from '../../../src/client/manager/toolbar/toolbarOnce';

test('outside a step the toolbar is drawn at once, each time', () => {
  let drawn = 0;
  const draw = (): void => void (drawn += 1);
  askForToolbar(draw);
  askForToolbar(draw);
  expect(drawn).toBe(2);
});

test('within a step it is drawn once, after everything else, also with steps inside', () => {
  const order: string[] = [];
  const draw = (): void => void order.push('draw');
  drawToolbarOnce(() => {
    askForToolbar(draw);
    drawToolbarOnce(() => {
      askForToolbar(draw);
      order.push('inner');
    });
    order.push('outer');
  });
  expect(order).toEqual(['inner', 'outer', 'draw']);
});

test('a step that asks for nothing draws nothing, and one that fails still draws', () => {
  let drawn = 0;
  drawToolbarOnce(() => undefined);
  expect(drawn).toBe(0);
  expect(() => {
    drawToolbarOnce(() => {
      askForToolbar(() => void (drawn += 1));
      throw new Error('broken addon');
    });
  }).toThrow('broken addon');
  expect(drawn).toBe(1);
  // The next one is not held back
  askForToolbar(() => void (drawn += 1));
  expect(drawn).toBe(2);
});

test('a tool that asks for the toolbar while it is drawn gets a second drawing after the first, not one inside it', () => {
  const order: string[] = [];
  let asked = false;
  const draw = (): void => {
    order.push('start');
    // As the dark mode addon does when it sets the theme of the story it is first drawn for
    if (!asked) {
      asked = true;
      askForToolbar(draw);
    }
    order.push('end');
  };
  askForToolbar(draw);
  expect(order).toEqual(['start', 'end', 'start', 'end']);
});

test('a drawing that fails does not hold back the next one', () => {
  let drawn = 0;
  expect(() => {
    askForToolbar(() => {
      throw new Error('broken addon');
    });
  }).toThrow('broken addon');
  askForToolbar(() => void (drawn += 1));
  expect(drawn).toBe(1);
});

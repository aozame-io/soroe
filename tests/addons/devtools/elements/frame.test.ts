/** The line around the chosen element on the canvas: where it lies, and that only one is left (happy-dom). */
import { expect, test } from 'bun:test';

import { setupDom, waitFor } from '../../../support/dom';

setupDom('<div id="storybook-root"><p>a</p><p>b</p></div>');

test('the line lies around the element, goes with it, and leaves with the choice', async () => {
  const { createFrame } = await import('../../../../src/ui/addons/devtools/elements/frame');
  let left = 10;
  let asked = 0;
  const [first, second] = document.querySelectorAll('p');
  if (first === undefined || second === undefined) throw new Error('no element');
  first.getBoundingClientRect = () => {
    asked += 1;
    return new DOMRect(left, 20, 30, 40);
  };
  const lines = (): HTMLElement[] => [
    ...document.querySelectorAll<HTMLElement>('[data-soroe-chosen]'),
  ];
  const place = (): (string | undefined)[] => {
    const style = lines()[0]?.style;
    return [style?.left, style?.top, style?.width, style?.height];
  };
  const frame = createFrame();
  frame.on(first);
  expect(place()).toEqual(['10px', '20px', '30px', '40px']);
  const [line] = lines();
  // A click goes to the story, and a screen reader has nothing to say of it
  expect([line?.style.pointerEvents, line?.style.position]).toEqual(['none', 'fixed']);
  expect(line?.ariaHidden).toBe('true');
  // Told again of the same element: the same line
  frame.on(first);
  expect(lines()).toEqual(line === undefined ? [] : [line]);

  left = 15;
  globalThis.dispatchEvent(new Event('resize'));
  await waitFor(() => place()[0] === '15px');
  frame.on(second);
  expect(lines()).toHaveLength(1);
  frame.on(undefined);
  expect(lines()).toEqual([]);
  // Nothing goes on for an element that is let go of
  asked = 0;
  globalThis.dispatchEvent(new Event('resize'));
  await Bun.sleep(40);
  expect(asked).toBe(0);
});

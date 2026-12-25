import { afterEach, expect, test } from 'bun:test';

import { jsx, useLayoutEffect, useState } from 'hono/jsx';
import { createRoot } from 'hono/jsx/dom/client';

import { useEffect } from '../../../packages/ui/jsx/runtime.honoEffects';
import { flush, setupDom } from '../../dom';

setupDom();
afterEach(() => document.body.replaceChildren());

/** What the effects of a component did, in turn. `set` draws it again. */
function draw(deps?: (count: number) => readonly unknown[]) {
  const did: string[] = [];
  const setRef = { current: (_count: number): void => undefined };
  const Part = () => {
    const [count, setCount] = useState(0);
    // Drawn again before the frame in which the effects run
    useLayoutEffect(() => {
      setRef.current = setCount;
      setCount(1);
    }, []);
    useEffect(() => {
      did.push(`begin ${String(count)}`);
      return () => {
        did.push(`end ${String(count)}`);
      };
      // oxlint-disable-next-line react-hooks/exhaustive-deps -- each test has a list of its own
    }, deps?.(count));
    return jsx('p', {}, String(count));
  };
  const box = document.createElement('div');
  document.body.append(box);
  const root = createRoot(box);
  root.render(jsx(Part, {}));
  return {
    did,
    set: (count: number) => setRef.current(count),
    remove: () => root.unmount(),
  };
}

test('an effect begins once when its component is drawn twice within a frame', async () => {
  const { did, remove } = draw(() => []);
  await flush();
  expect(did).toEqual(['begin 0']);
  remove();
  await flush();
  expect(did).toEqual(['begin 0', 'end 0']);
});

test('one that begins again has ended before, also when it had not begun yet', async () => {
  const { did, set } = draw((count) => [count]);
  await flush();
  expect(did).toEqual(['begin 0', 'end 0', 'begin 1']);
  set(2);
  await flush();
  expect(did).toEqual(['begin 0', 'end 0', 'begin 1', 'end 1', 'begin 2']);
});

test('without a list it begins after each drawing, and one without an end is fine', async () => {
  const { did, set } = draw();
  await flush();
  set(2);
  await flush();
  expect(did.slice(-2)).toEqual(['end 1', 'begin 2']);
  expect(did.filter((step) => step.startsWith('begin')).length).toBe(
    did.filter((step) => step.startsWith('end')).length + 1,
  );
});

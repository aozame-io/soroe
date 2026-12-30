/**
 * A hono/jsx story that fails leaves nothing of the story drawn before it: the error is shown in
 * place of the story, as with the other renderers, and not beside an old one.
 */
import { expect, test } from 'bun:test';

import { createElement } from 'hono/jsx/dom';

import type { StoryContext } from '../../src/shared/types';
import { setupDom } from '../support/dom';

setupDom();
const hono = await import('../../src/story/renderers/hono');
// The renderer reads nothing of it
const context = {} as StoryContext;

test('a story that throws replaces the one drawn before', async () => {
  const el = document.createElement('div');
  document.body.append(el);
  await hono.render(() => createElement('b', {}, 'old'), el, context);
  expect(el.innerHTML).toBe('<b>old</b>');
  const Broken = (): never => {
    throw new Error('boom');
  };
  await expect(hono.render(() => createElement(Broken, {}), el, context)).rejects.toThrow('boom');
  expect(el.textContent).toBe('');
  // and the next good story is drawn again
  await hono.render(() => createElement('i', {}, 'new'), el, context);
  expect(el.innerHTML).toBe('<i>new</i>');
  hono.unmount(el);
});

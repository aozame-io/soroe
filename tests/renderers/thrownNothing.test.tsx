/**
 * A story may throw `null` or nothing (`throw undefined`, a library that rejects without a
 * reason). The story still failed: the renderer says so at once, and does not draw it again and
 * again until the run times out.
 */
import { expect, test } from 'bun:test';

import type { RendererModule, StoryContext } from '../../src/shared/types';
import { setupDom } from '../support/dom';

setupDom();

const ctx = (el: HTMLElement): StoryContext => ({ canvasElement: el }) as StoryContext;

type Renderer = Pick<RendererModule, 'render' | 'unmount'>;

async function thrown({ render, unmount }: Renderer, value: unknown): Promise<unknown> {
  const el = document.createElement('div');
  document.body.append(el);
  const story = (): never => {
    throw value;
  };
  const failed = Symbol('not thrown');
  const result = await Promise.race([
    render(story, el, ctx(el)).then(
      () => failed,
      (error: unknown) => ({ error }),
    ),
    Bun.sleep(2000).then(() => 'timed out'),
  ]);
  // React still has work queued for this root: it must not run after the DOM is gone
  unmount(el);
  await Bun.sleep(0);
  return result;
}

test.each([null, undefined, 0, ''])(
  'react: a story that throws %p fails at once',
  async (value) => {
    const react = await import('../../src/story/renderers/react');
    expect(await thrown(react, value)).toEqual({ error: value });
  },
);

test.each([null, undefined, 0, ''])(
  'preact: a story that throws %p fails at once',
  async (value) => {
    const preact = await import('../../src/story/renderers/preact');
    expect(await thrown(preact, value)).toEqual({ error: value });
  },
);

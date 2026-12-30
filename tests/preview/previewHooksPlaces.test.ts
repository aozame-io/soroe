/**
 * Preview hooks where several stories are on screen at once (a docs page): each place a story is
 * drawn in has its own state and effects, as in Storybook.
 */
import { describe, expect, test } from 'bun:test';

import { useEffect, useState } from '../../src/previewApi';
import type { RendererModule, StoryContext } from '../../src/shared/types';
import { prepareStory } from '../../src/story/run/compose';
import { cleanupHooks, runEffects, withHooks } from '../../src/story/run/previewHooks';
import type { DocsPage } from '../../src/ui/preview/docs';
import { mountStories } from '../../src/ui/preview/docsMount';
import { setupDom, waitFor } from '../support/dom';

setupDom('<div id="a"></div><div id="b"></div>');

const place = (id: string): HTMLElement => {
  const el = document.querySelector<HTMLElement>(`#${id}`);
  if (el === null) throw new Error(`no #${id}`);
  return el;
};
const context = (id: string, canvasElement: HTMLElement) =>
  ({ id, canvasElement, args: {}, globals: {}, parameters: {} }) as unknown as StoryContext;

describe('preview hooks of stories side by side', () => {
  test('drawing another story elsewhere keeps the state and the effects of the first', () => {
    const log: string[] = [];
    const counter = (name: string) => () => {
      const [n, setN] = useState(0);
      useEffect(() => {
        log.push(`${name} on`);
        return () => log.push(`${name} off`);
      }, []);
      return { n, setN };
    };
    const a = context('x--a', place('a'));
    const b = context('x--b', place('b'));
    const first = withHooks('render', a, counter('a'));
    withHooks('render', b, counter('b'));
    runEffects();
    first.setN(5);
    expect(withHooks('render', a, counter('a')).n).toBe(5);
    expect(withHooks('render', b, counter('b')).n).toBe(0);
    expect(log).toEqual(['a on', 'b on']);
    // another story in the same place starts over, and only there
    expect(withHooks('render', context('x--c', place('a')), counter('c')).n).toBe(0);
    expect(log).toEqual(['a on', 'b on', 'a off']);
    cleanupHooks();
    expect(log).toEqual(['a on', 'b on', 'a off', 'b off']);
  });

  test('on a docs page, state draws its own story again and effects run', async () => {
    const log: string[] = [];
    const setters = new Map<string, (n: number) => void>();
    const meta = {
      title: 'Counter',
      decorators: [
        (Story: () => unknown, c: StoryContext) => {
          const [n, setN] = useState(1);
          setters.set(c.name, setN);
          useEffect(() => {
            log.push(`${c.name} on`);
            return () => log.push(`${c.name} off`);
          }, [c.name]);
          return `${String(Story())} ${String(n)}`;
        },
      ],
    };
    const renderer: RendererModule = {
      render: (storyFn, root) => {
        root.textContent = String(storyFn());
        return Promise.resolve();
      },
      unmount: () => undefined,
    };
    const listeners = new Map<string, () => void>();
    const page = {
      renderer,
      globals: {},
      withActions: (_: unknown, args: unknown) => args,
      args: {
        of: () => ({}),
        onChange: (id: string, listener: () => void) => listeners.set(id, listener),
        inOrder: <T>(work: () => Promise<T>) => work(),
      },
    } as unknown as DocsPage;
    const section = (name: string, mount: HTMLElement) => ({
      page,
      section: {
        el: mount,
        mount,
        framed: false,
        prepared: prepareStory(name, { render: () => name }, meta, {}, 'Counter'),
      },
    });
    const mounted = await mountStories([section('One', place('a')), section('Two', place('b'))]);
    expect([place('a').textContent, place('b').textContent]).toEqual(['One 1', 'Two 1']);
    expect(log).toEqual(['One on', 'Two on']);

    setters.get('One')?.(7);
    await waitFor(() => place('a').textContent === 'One 7');
    expect(place('b').textContent).toBe('Two 1');

    await Promise.all(mounted.map((m) => m.cleanup()));
    expect(log).toEqual(['One on', 'Two on', 'One off', 'Two off']);
  });
});

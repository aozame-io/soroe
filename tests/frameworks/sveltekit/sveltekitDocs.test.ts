/** Stories of a SvelteKit docs page share the `$app/*` mocks: what stops them (docsIsolation.ts). */
import { beforeAll, describe, expect, test } from 'bun:test';

// oxlint-disable-next-line import/no-namespace -- 型だけ（本体は svelte の差し替えの後に import する）
import type * as Nav from '../../../src/compile/frameworks/sveltekit/mocks/navigation';
// oxlint-disable-next-line import/no-namespace -- 型だけ（同上）
import type * as State from '../../../src/compile/frameworks/sveltekit/mocks/state.svelte';
// oxlint-disable-next-line import/no-namespace -- 型だけ（同上）
import type * as Preview from '../../../src/compile/frameworks/sveltekit/preview';
// oxlint-disable-next-line import/no-namespace -- 型だけ（同上）
import type * as KitRenderer from '../../../src/compile/frameworks/sveltekit/renderer';
import type { StoryContext } from '../../../src/shared/types';
import { setupDom } from '../../support/dom';
import { useSvelteClient } from '../../support/svelteClient';

setupDom();

let kit: typeof KitRenderer;
let preview: typeof Preview;
let state: typeof State;
let nav: typeof Nav;

beforeAll(async () => {
  await useSvelteClient();
  kit = await import('../../../src/compile/frameworks/sveltekit/renderer');
  preview = await import('../../../src/compile/frameworks/sveltekit/preview');
  state = await import('../../../src/compile/frameworks/sveltekit/mocks/state.svelte');
  nav = await import('../../../src/compile/frameworks/sveltekit/mocks/navigation');
});

/** A hand-written Svelte 5 component: writes `x` before its anchor. */
const component = (anchor: Node): void => {
  anchor.parentNode?.insertBefore(document.createTextNode('x'), anchor);
};

describe('stories that share a docs page', () => {
  type Docs = { canvas: HTMLElement; cleanup: () => void };
  const begin = (id: string): Docs => {
    const canvas = document.createElement('div');
    document.body.append(canvas);
    const context = { id, parameters: {}, canvasElement: canvas, viewMode: 'docs' as const };
    return { canvas, cleanup: preview.beforeEach(context) };
  };
  const render = async ({ canvas }: Docs, id: string): Promise<void> => {
    const ctx = { canvasElement: canvas, id, parameters: {}, viewMode: 'docs' };
    await kit.render(
      () => kit.defaultRender(component, {}),
      canvas,
      ctx as unknown as StoryContext,
    );
  };
  const SHARED = "Inline stories can't set up SvelteKit mocks.";

  test('the story after one that set the mocks fails, and so does a second one that sets them', async () => {
    const one = begin('kit--one');
    state.page.data = { user: 'ann' };
    await render(one, 'kit--one');
    expect(() => begin('kit--two')).toThrow(SHARED);
    // The same story shown twice has one setup
    const again = begin('kit--one');
    again.cleanup();
    one.cleanup();

    const plain = begin('kit--one');
    await render(plain, 'kit--one');
    const second = begin('kit--two');
    expect(() => {
      state.navigating.type = 'link';
    }).toThrow(SHARED);
    expect(() => {
      nav.setAfterNavigate({ type: 'link' });
    }).toThrow(SHARED);
    expect(() => nav.goto.mockResolvedValue(undefined)).toThrow(SHARED);
    second.cleanup();
    plain.cleanup();
  });

  test('writes into the default values count too; writes after rendering do not', async () => {
    const first = begin('kit--one');
    await render(first, 'kit--one');
    const second = begin('kit--two');
    state.page.data['user'] = 'ann';
    await expect(render(second, 'kit--two')).rejects.toThrow(SHARED);
    second.cleanup();
    const third = begin('kit--three');
    await render(third, 'kit--three');
    state.page.status = 200; // a form was submitted on the page
    state.page.url.pathname = '/x';
    const fourth = begin('kit--four');
    expect(state.page.url.pathname).toBe('/');
    [first, third, fourth].forEach((story) => {
      story.cleanup();
    });
  });

  test('stories taken off the page are forgotten', async () => {
    const one = begin('kit--one');
    state.updated.current = true;
    await render(one, 'kit--one');
    one.canvas.remove();
    const two = begin('kit--two');
    two.cleanup();
  });
});

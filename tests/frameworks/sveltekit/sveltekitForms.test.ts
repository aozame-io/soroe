/** `$app/forms` of the SvelteKit adapter: `use:enhance` runs the submit flow with `formAction` (Storybook 11). */
import { beforeAll, describe, expect, test } from 'bun:test';

// oxlint-disable-next-line import/no-namespace -- 型だけ（本体は svelte の差し替えの後に import する）
import type * as Forms from '../../../src/compile/frameworks/sveltekit/mocks/forms';
// oxlint-disable-next-line import/no-namespace -- 型だけ（同上）
import type * as Nav from '../../../src/compile/frameworks/sveltekit/mocks/navigation';
// oxlint-disable-next-line import/no-namespace -- 型だけ（同上）
import type * as State from '../../../src/compile/frameworks/sveltekit/mocks/state.svelte';
// oxlint-disable-next-line import/no-namespace -- 型だけ（同上）
import type * as Preview from '../../../src/compile/frameworks/sveltekit/preview';
import { restoreAllMocks } from '../../../src/story/testing/spy';
import { fakeWindow, flush, setupDom } from '../../support/dom';
import { useSvelteClient } from '../../support/svelteClient';

setupDom('', { navigation: { disableMainFrameNavigation: true } });

const parent = fakeWindow();
const actions = (): string[] =>
  (parent.posted as Record<string, unknown>[])
    .filter((m) => m['type'] === 'action')
    .map((m) => String(m['name']));

let preview: typeof Preview;
let state: typeof State;
let nav: typeof Nav;
let forms: typeof Forms;

beforeAll(async () => {
  await useSvelteClient();
  Object.defineProperty(globalThis, 'parent', { configurable: true, value: parent.win });
  preview = await import('../../../src/compile/frameworks/sveltekit/preview');
  state = await import('../../../src/compile/frameworks/sveltekit/mocks/state.svelte');
  nav = await import('../../../src/compile/frameworks/sveltekit/mocks/navigation');
  forms = await import('../../../src/compile/frameworks/sveltekit/mocks/forms');
});

/** The preview's reset and the framework's `beforeEach`, as before every story. */
function enter(): { cleanup: () => void } {
  restoreAllMocks();
  const canvas = document.createElement('div');
  document.body.append(canvas);
  return {
    cleanup: preview.beforeEach({
      id: 'kit--story',
      parameters: {},
      canvasElement: canvas,
      viewMode: 'story',
    }),
  };
}

describe('$app/forms', () => {
  function form(html = '<input name="user" value="ann">'): HTMLFormElement {
    const el = document.createElement('form');
    el.method = 'post';
    el.action = '/login?/signin';
    el.innerHTML = html;
    document.body.append(el);
    return el;
  }
  const submit = async (el: HTMLFormElement): Promise<boolean> => {
    const event = new Event('submit', { cancelable: true });
    el.dispatchEvent(event);
    await flush();
    await flush();
    return event.defaultPrevented;
  };

  test('use:enhance calls formAction; its result drives the submit flow', async () => {
    const { cleanup } = enter();
    const el = form();
    const results: unknown[] = [];
    const enhanced = forms.enhance(el, ({ formData, action }) => {
      results.push(formData.get('user'), action.search);
      return async ({ result, update }) => {
        results.push(result);
        await update();
      };
    });
    forms.formAction.mockResolvedValue({ type: 'failure', status: 400, data: { reason: 'x' } });
    expect(await submit(el)).toBe(true);
    expect(results).toEqual([
      'ann',
      '?/signin',
      { type: 'failure', status: 400, data: { reason: 'x' } },
    ]);
    expect(state.page.form).toEqual({ reason: 'x' });
    expect(state.page.status).toBe(400);
    expect(actions()).toContain('$app/forms::formAction');
    enhanced.destroy();
    cleanup();
  });

  test('default success resets the form and refreshes; errors, redirects and cancels', async () => {
    const { cleanup } = enter();
    forms.formAction.mockReset();
    forms.formAction.mockImplementation(() => Promise.resolve({ type: 'success', status: 200 }));
    const el = form();
    const input = el.querySelector('input');
    if (input === null) throw new Error('no input');
    const bare = forms.enhance(el);
    input.value = 'changed';
    nav.refreshAll.mockClear();
    await submit(el);
    expect(input.value).toBe('ann');
    expect(nav.refreshAll.mock.calls).toHaveLength(1);
    expect(state.page.status).toBe(200);

    forms.formAction.mockRejectedValue(new Error('down'));
    await submit(el);
    expect(state.page.error).toEqual({ message: 'down' });
    expect(state.page.status).toBe(500);

    forms.formAction.mockResolvedValue({ type: 'redirect', status: 303, location: '/done' });
    await submit(el);
    expect(nav.goto.mock.lastCall).toEqual(['/done']);
    bare.destroy();

    forms.formAction.mockClear();
    const cancelling = forms.enhance(el, ({ cancel }) => {
      cancel();
      return undefined;
    });
    await submit(el);
    expect(forms.formAction.mock.calls).toHaveLength(0);
    cancelling.destroy();

    // Like SvelteKit, only POST forms are enhanced
    el.method = 'get';
    const get = forms.enhance(el);
    expect(await submit(el)).toBe(false);
    get.destroy();

    await forms.applyAction({ type: 'error', error: 'plain' });
    expect(state.page.error).toEqual({ message: 'plain' });
    await forms.applyAction({ type: 'error', status: 418, error: { message: 'tea' } });
    expect(state.page).toMatchObject({ error: { message: 'tea' }, status: 418 });
    expect(forms.deserialize('{}')).toBeUndefined();
    cleanup();
  });

  test('destroy aborts the submission in flight, so its late result changes nothing', async () => {
    const { cleanup } = enter();
    const answer = Promise.withResolvers<Forms.ActionResult>();
    forms.formAction.mockReset();
    forms.formAction.mockImplementation(() => answer.promise);
    const el = form();
    const signals: AbortSignal[] = [];
    const enhanced = forms.enhance(el, ({ controller }) => {
      signals.push(controller.signal);
      return undefined;
    });
    const before = state.page.status;
    await submit(el);
    expect(signals.map((s) => s.aborted)).toEqual([false]);
    enhanced.destroy();
    expect(signals.map((s) => s.aborted)).toEqual([true]);
    answer.resolve({ type: 'failure', status: 418 });
    await flush();
    await flush();
    expect(state.page.status).toBe(before);
    cleanup();
  });
});

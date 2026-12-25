/** Where the focus goes when "Try again" goes away. */
import { afterEach, describe, expect, test } from 'bun:test';

import { flush, setupDom } from '../../dom';
import { clear, draw, one } from '../../stage';

setupDom();
const { jsx, jsxs, Fragment } = await import('#preact');
const ui = await import('../../../packages/ui/jsx/index');

afterEach(clear);

type State = { items?: string[]; loading?: boolean; error?: string };
const FAILED: State = { error: 'No answer.' };
const onRetry = (): void => undefined;

const focused = (): Element | null => document.activeElement;
/** Draws the steps one after the other, with the focus on the first button at the start. */
async function go(
  show: (state: State) => void,
  first: State,
): Promise<(next: State) => Promise<void>> {
  show(first);
  const button = [...document.querySelectorAll('button')].find(
    (el) => el.textContent === 'Try again',
  );
  button?.focus();
  expect(focused()?.textContent).toBe('Try again');
  await flush(0);
  return async (next) => {
    show(next);
    await flush(0);
  };
}
const listBox = ({ items = [], ...state }: State): void =>
  draw(ui.ListBox, {
    label: 'Members',
    items: items.map((id) => ({ id, title: id })),
    selected: [],
    onSelect: onRetry,
    onRetry,
    ...state,
  });

describe('the focus after "Try again"', () => {
  test('goes to the line that says it loads, and then to the list', async () => {
    const then = await go(listBox, FAILED);
    await then({ loading: true });
    expect(focused()?.textContent).toBe('Loading');
    expect(focused()?.getAttribute('tabindex')).toBe('-1');
    await then({ items: ['Aoi', 'Ben'] });
    expect(focused()?.closest('[role="listbox"]')).not.toBeNull();
  });

  test('stays at the button when it fails again without loading', async () => {
    const then = await go(listBox, FAILED);
    await then({ error: 'Still no answer.' });
    expect(focused()?.textContent).toBe('Try again');
  });

  test('in an app that puts something else in its place, goes to that', async () => {
    const App = ({ items, loading, error }: State) =>
      jsxs('section', {
        children: [
          jsx('h2', { children: 'Members' }),
          error === undefined ? null : jsx(ui.LoadError, { onRetry, children: error }, 'error'),
          loading === true ? jsx(ui.Loading, {}, 'loading') : null,
          items === undefined ? null : jsx('p', { children: items.join(',') }, 'items'),
          jsx('footer', { children: 'End' }),
        ],
      });
    const show = (state: State): void => draw(App, state);
    const then = await go(show, FAILED);
    await then({ loading: true });
    expect(focused()?.textContent).toBe('Loading');
    await then({ items: ['Aoi', 'Ben'] });
    expect(focused()?.tagName).toBe('P');
    // It was a place for this once
    one('p').blur();
    expect(one('p').hasAttribute('tabindex')).toBe(false);
  });

  test('after more conversations, goes to the last one', async () => {
    const show = ({ items = [], ...state }: State): void =>
      draw(ui.ConversationList, {
        label: 'Talks',
        items: items.map((name) => ({ id: name, name })),
        onRetry,
        ...state,
      });
    const then = await go(show, { items: ['Aoi'], ...FAILED });
    await then({ items: ['Aoi', 'Ben'] });
    expect(focused()?.textContent).toContain('Ben');
    expect(focused()?.tagName).toBe('BUTTON');
  });

  test('at the end of a list that loads part by part, stays at its end', async () => {
    const show = ({ items = [], ...state }: State): void =>
      draw(ui.List, {
        label: 'Orders',
        items: items.map((id) => ({ id })),
        children: ({ id }: { id: string }) => jsx('a', { href: '#', children: id }),
        onRetry,
        onLoadMore: onRetry,
        ...state,
      });
    const then = await go(show, { items: ['Aoi'], ...FAILED });
    await then({ items: ['Aoi', 'Ben'] });
    expect(focused()?.textContent).toContain('Ben');
    expect(focused()).not.toBe(document.body);
  });

  test('a message that was not sent: to its "Sending", then to the message', async () => {
    const show = ({ loading = false, error }: State): void =>
      draw(ui.ChatMessage, {
        name: 'You',
        children: 'Hello',
        busy: loading,
        error,
        onRetry,
      } as never);
    const then = await go(show, FAILED);
    await then({ loading: true });
    expect(focused()?.textContent).toBe('Sending');
    await then({});
    expect(focused()?.textContent).toBe('Hello');
  });

  test('older messages of a chat: to the line, then to what scrolls', async () => {
    const show = ({ items = [], ...state }: State): void =>
      draw(ui.ChatMessages, {
        label: 'Talk',
        onRetry,
        children: items.map((name) => jsx(ui.ChatMessage, { name, children: name }, name)),
        ...state,
      });
    const then = await go(show, { items: ['Ben'], ...FAILED });
    await then({ items: ['Ben'], loading: true });
    expect(focused()?.textContent).toBe('Loading');
    await then({ items: ['Aoi', 'Ben'] });
    expect(focused()?.getAttribute('aria-label')).toBe('Talk');
  });

  test('is left alone where somebody else has it, or takes it', async () => {
    const App = ({ error }: State) =>
      jsxs(Fragment, {
        children: [
          jsx('input', {}),
          error === undefined ? null : jsx(ui.LoadError, { onRetry, children: error }),
          jsx('p', { children: 'Members' }),
        ],
      });
    const show = (state: State): void => draw(App, state);
    const then = await go(show, FAILED);
    one('input').focus();
    await then({});
    expect(focused()).toBe(one('input'));
    const again = await go(show, FAILED);
    const gone = again({});
    one('input').focus();
    await gone;
    expect(focused()).toBe(one('input'));
  });

  test('is not sent far away when a whole part of the page goes', async () => {
    const App = ({ error }: State) =>
      jsxs('main', {
        children: [
          'Page',
          error === undefined
            ? null
            : [0, 1, 2, 3].reduce(
                (inside) => jsx('div', { children: inside }),
                jsx(ui.LoadError, { onRetry, children: error }),
              ),
        ],
      });
    const show = (state: State): void => draw(App, state);
    const then = await go(show, FAILED);
    await then({});
    expect(focused()).toBe(document.body);
  });
});

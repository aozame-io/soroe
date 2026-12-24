/** The link of the rich text editor: the row that asks for its address, and which addresses a link may have. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { setupDom, waitFor } from '../../../tests/dom';
import { all, clear, draw, named, one } from '../../../tests/stage';

setupDom();
const { RichTextEditor } = await import('../src/rich');
const { addressOf } = await import('../src/richTools');
type Props = Parameters<typeof RichTextEditor>[0];

/** An address that would run a script. Put together here: the linter reads such a text as a mistake. */
const SCRIPT = ['javascript', 'alert(1)'].join(':');

afterEach(() => {
  clear();
  document.querySelector('#note-label')?.remove();
});

const onChange = mock((_markdown: string): void => undefined);
const last = (): unknown => onChange.mock.calls.at(-1)?.[0];
/** Until effects have run and the page is drawn again. */
const tick = (): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, 50);
  });
async function show(props: Props = {}): Promise<void> {
  onChange.mockClear();
  draw(RichTextEditor, { 'aria-label': 'Note', onChange, ...props });
  // The editing surface comes with the first effect, later when the machine is busy
  await waitFor(() => all('[role="textbox"]').length === 1);
  await tick();
}
const field = (): HTMLElement => one('[role="textbox"]');
const press = (el: Element, key: string, more: KeyboardEventInit = {}): boolean =>
  el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...more }));
const address = (): HTMLInputElement => {
  const el = one('input[type="url"]');
  if (!(el instanceof HTMLInputElement)) throw new Error('not a field');
  return el;
};
function typeAddress(text: string): void {
  address().value = text;
  address().dispatchEvent(new Event('input', { bubbles: true }));
}

describe('a link', () => {
  test('is asked for in a row with a field for its address, which has the focus', async () => {
    await show({ id: 'note', defaultValue: 'site' });
    expect(named('Link').getAttribute('aria-expanded')).toBe('false');
    named('Link').click();
    await tick();
    expect(named('Link').getAttribute('aria-expanded')).toBe('true');
    expect(one('[role="group"]').getAttribute('aria-label')).toBe('Link');
    expect(address().getAttribute('aria-label')).toBe('Link address');
    expect(address().id).toBe('note-link');
    // The focus goes there in an effect
    await waitFor(() => document.activeElement === address());
    expect(document.activeElement).toBe(address());
    expect(all('[role="group"] button').map((button) => button.textContent)).toEqual([
      'Apply',
      'Cancel',
    ]);
  });

  test('is made with Enter, and the field has the focus again', async () => {
    await show({ defaultValue: '' });
    press(field(), 'k', { ctrlKey: true });
    await tick();
    typeAddress('example.com/a');
    await tick();
    // Enter that ends a composition is not the one that applies
    press(address(), 'Enter', { isComposing: true });
    expect(onChange).not.toHaveBeenCalled();
    expect(press(address(), 'Enter')).toBe(false);
    await tick();
    expect(last()).toBe('[https://example.com/a](https://example.com/a)');
    expect(all('input[type="url"]')).toHaveLength(0);
    expect(document.activeElement).toBe(field());
  });

  test('is refused with an address that could run a script, or with none', async () => {
    await show({ defaultValue: 'site' });
    named('Link').click();
    await tick();
    all('[role="group"] button')[0]?.click();
    await tick();
    expect(address().getAttribute('aria-invalid')).toBe('true');
    typeAddress(SCRIPT);
    await tick();
    expect(address().hasAttribute('aria-invalid')).toBe(false);
    all('[role="group"] button')[0]?.click();
    await tick();
    expect(address().getAttribute('aria-invalid')).toBe('true');
    expect(onChange).not.toHaveBeenCalled();
  });

  test('at the caret shows its address, can get another one, and can be taken away', async () => {
    await show({ defaultValue: '[site](https://example.com/a) and more' });
    named('Link').click();
    await tick();
    expect(address().value).toBe('https://example.com/a');
    expect(all('[role="group"] button').map((button) => button.textContent)).toEqual([
      'Apply',
      'Remove link',
      'Cancel',
    ]);
    typeAddress('/b');
    await tick();
    all('[role="group"] button')[0]?.click();
    await tick();
    expect(last()).toBe('[site](/b) and more');
    named('Link').click();
    await tick();
    all('[role="group"] button')[1]?.click();
    await tick();
    expect(last()).toBe('site and more');
    expect(all('input[type="url"]')).toHaveLength(0);
  });

  test('is left with Escape or Cancel, and nothing changes', async () => {
    await show({ defaultValue: 'site' });
    named('Link').click();
    await tick();
    expect(press(address(), 'a')).toBe(true);
    expect(press(address(), 'Escape')).toBe(false);
    await tick();
    expect(all('input[type="url"]')).toHaveLength(0);
    expect(document.activeElement).toBe(field());
    named('Link').click();
    await tick();
    all('[role="group"] button').at(-1)?.click();
    await tick();
    expect(all('input[type="url"]')).toHaveLength(0);
    expect(onChange).not.toHaveBeenCalled();
  });

  test('gives the focus back also when it is left before the effect that takes the focus has run', async () => {
    await show({ defaultValue: 'site' });
    named('Link').click();
    // The row is drawn in a microtask, and its effects run after the next frame
    await Promise.resolve();
    expect(document.activeElement).not.toBe(address());
    press(address(), 'Escape');
    await waitFor(() => all('input[type="url"]').length === 0);
    await tick();
    expect(document.activeElement).toBe(field());
  });
});

describe('the address of a link', () => {
  test('is kept as it was typed when it is one a link may have', () => {
    expect(addressOf(' https://example.com/a ')).toBe('https://example.com/a');
    expect(addressOf('/page')).toBe('/page');
    expect(addressOf('#part')).toBe('#part');
    expect(addressOf('mailto:a@example.com')).toBe('mailto:a@example.com');
    expect(addressOf('page.html')).toBe('https://page.html');
  });

  test('of a site typed without `https://` gets it', () => {
    expect(addressOf('example.com')).toBe('https://example.com');
    expect(addressOf('www.example.co.jp/a?b=1')).toBe('https://www.example.co.jp/a?b=1');
    expect(addressOf('localhost:3000/a')).toBe('http://localhost:3000/a');
    expect(addressOf('example.com:8080')).toBe('https://example.com:8080');
  });

  test('is none for nothing, and for what could run a script', () => {
    expect(addressOf('   ')).toBeUndefined();
    expect(addressOf(SCRIPT)).toBeUndefined();
    expect(addressOf(' JaVaScRiPt:alert(1)')).toBeUndefined();
    expect(addressOf('data:text/html,<script>alert(1)</script>')).toBeUndefined();
  });
});

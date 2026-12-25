/** The list of people that opens at `@` in the field of a chat. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { jsx } from '../../../vendor/preact';
import { flush, setupDom, waitFor } from '../../dom';
import { all, clear, draw, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');

afterEach(clear);

const people = [
  { name: 'Ada Lovelace', detail: 'Development', src: 'ada.png' },
  { name: 'Grace Hopper', keywords: 'admiral' },
];
const field = (): HTMLTextAreaElement => {
  const el = one('textarea');
  if (!(el instanceof HTMLTextAreaElement)) throw new Error('no field');
  return el;
};

async function setup(shown: { name: string; detail?: string }[] = people) {
  const onSend = mock((_text: string) => undefined);
  const onMention = mock((_person: { name: string; detail?: string }) => undefined);
  draw(ui.ChatMentions, {
    label: 'People',
    people: shown,
    onMention,
    children: jsx(ui.ChatInput, { label: 'Message', onSend }),
  });
  await flush(60);
  return { onSend, onMention };
}
async function write(text: string): Promise<void> {
  field().focus();
  field().value = text;
  field().setSelectionRange(text.length, text.length);
  field().dispatchEvent(new Event('input', { bubbles: true }));
  await flush(60);
}
async function press(key: string, more: KeyboardEventInit = {}): Promise<KeyboardEvent> {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...more });
  field().dispatchEvent(event);
  field().dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true }));
  await flush(60);
  return event;
}
const options = (): string[] =>
  all('[role="option"] .soroe-text').map((el) => el.firstChild?.textContent ?? '');

describe('mentions', () => {
  test('the list opens at @, belongs to the field and says how many there are', async () => {
    await setup();
    expect(options()).toEqual([]);
    await write('Hi @');
    expect(options()).toEqual(['Ada Lovelace', 'Grace Hopper']);
    const list = one('[role="listbox"]');
    expect(list.getAttribute('aria-label')).toBe('People');
    expect(field().getAttribute('aria-controls')).toBe(list.id);
    expect(field().getAttribute('aria-activedescendant')).toBe(one('[data-active]').id);
    expect(one('[role="status"]').textContent).toContain('2');
    await write('Hi @adm');
    expect(options()).toEqual(['Grace Hopper']);
    await write('Hi');
    expect(options()).toEqual([]);
    expect(field().hasAttribute('aria-controls')).toBe(false);
  });

  test('a key right after the list is drawn is heard, before the next frame', async () => {
    await setup();
    field().focus();
    field().value = 'Hi @';
    field().setSelectionRange(4, 4);
    field().dispatchEvent(new Event('input', { bubbles: true }));
    // The list is drawn without a frame in between, as for somebody who types fast on a busy page
    // oxlint-disable-next-line no-restricted-syntax, no-await-in-loop -- one step at a time, until it is drawn
    for (let i = 0; i < 20 && options().length === 0; i += 1) await Promise.resolve();
    expect(options()).toEqual(['Ada Lovelace', 'Grace Hopper']);
    const down = await press('ArrowDown');
    expect(down.defaultPrevented).toBe(true);
    await press('Enter');
    expect(field().value).toBe('Hi @Grace Hopper ');
  });

  test('the arrows go through it, and Enter writes the name and sends nothing', async () => {
    const { onSend, onMention } = await setup();
    await write('Hi @');
    await press('ArrowDown');
    const enter = await press('Enter');
    expect(enter.defaultPrevented).toBe(true);
    expect(field().value).toBe('Hi @Grace Hopper ');
    expect(onSend).not.toHaveBeenCalled();
    expect(onMention.mock.calls.map(([person]) => person.name)).toEqual(['Grace Hopper']);
    expect(options()).toEqual([]);
    await press('Enter');
    expect(onSend).toHaveBeenCalledWith('Hi @Grace Hopper');
  });

  test('two people with the same name are two: the arrows reach the second, and it is the one told', async () => {
    const twins = [
      { name: 'Ada Lovelace', detail: 'Development' },
      { name: 'Ada Lovelace', detail: 'Sales' },
    ];
    const { onMention } = await setup(twins);
    await write('@ada');
    const ids = all('[role="option"]').map((el) => el.id);
    expect(new Set(ids).size).toBe(2);
    await press('ArrowDown');
    expect(field().getAttribute('aria-activedescendant')).toBe(ids[1] ?? '');
    await press('Enter');
    expect(onMention.mock.calls.map(([person]) => person.detail)).toEqual(['Sales']);
  });

  test('Tab takes the first one, and the text after the caret stays', async () => {
    await setup();
    await write('@ad now');
    field().setSelectionRange(3, 3);
    field().dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await flush(60);
    await press('Tab');
    expect(field().value).toBe('@Ada Lovelace  now');
  });

  test('a press on a name takes it', async () => {
    await setup();
    await write('＠');
    all('[role="option"]')[1]?.click();
    await flush(60);
    expect(field().value).toBe('@Grace Hopper ');
  });

  test('Escape closes it for this name only, and does not reach what is around', async () => {
    const heard = mock((_e: Event) => undefined);
    document.body.addEventListener('keydown', heard);
    await setup();
    await write('@');
    await press('Escape');
    expect(options()).toEqual([]);
    expect(heard).not.toHaveBeenCalled();
    await write('@a');
    expect(options()).toEqual([]);
    await write('');
    await write('@a');
    expect(options()).not.toEqual([]);
    document.body.removeEventListener('keydown', heard);
  });

  test('keys of a conversion, of a shortcut and letters go on to the field', async () => {
    const { onSend } = await setup();
    await write('@');
    const passed = [
      await press('Enter', { isComposing: true }),
      await press('ArrowDown', { shiftKey: true }),
      await press('End'),
      await press('a'),
    ];
    expect(passed.map((event) => event.defaultPrevented)).toEqual([false, false, false, false]);
    expect(options()).toHaveLength(2);
    expect(onSend).not.toHaveBeenCalled();
  });

  test('it closes when the focus leaves', async () => {
    await setup();
    await write('@');
    field().dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    await waitFor(() => options().length === 0);
    expect(options()).toEqual([]);
  });

  test('without a field nothing happens', async () => {
    draw(ui.ChatMentions, { label: 'People', people, children: 'no field' });
    await flush(60);
    one('.soroe-mentions').dispatchEvent(new Event('input', { bubbles: true }));
    await flush(60);
    expect(options()).toEqual([]);
  });
});

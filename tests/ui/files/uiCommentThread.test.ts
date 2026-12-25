/** A thread of comments in Soroe UI: replies, and texts that are resolved, changed and deleted. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { flush, waitFor } from '../../dom';
import { all, clear, named, one } from '../../stage';
import {
  button,
  cards,
  click,
  field,
  list,
  PIN_A,
  press,
  said,
  show,
  stateNow,
  write,
  type Thread,
} from './commentStage';

afterEach(clear);

describe('a thread', () => {
  test('is replied to, and the field is empty for the next one', async () => {
    const onReply = mock((_text: string, _thread: Thread) => undefined);
    await show({ onReply });
    await click(named(PIN_A));
    await write('Reply', 'Thanks');
    await press('Reply', 'Enter', { ctrlKey: true });
    expect(onReply.mock.calls.map(([text, thread]) => [text, thread.id])).toEqual([
      ['Thanks', 'a'],
    ]);
    expect(field('Reply').value).toBe('');
  });

  test('what is written the moment its field appears stays', async () => {
    await show({ onReply: () => undefined });
    named(PIN_A).click();
    // Before the effects that run a frame after the draw
    // oxlint-disable-next-line no-restricted-syntax, no-await-in-loop -- looks after each step of the draw
    while (all('textarea').length === 0) await Promise.resolve();
    field('Reply').value = 'I';
    await flush(60);
    expect(field('Reply').value).toBe('I');
  });

  test('is resolved and opened again; the resolved ones have a list of their own', async () => {
    const onResolve = mock((_thread: Thread, _resolved: boolean) => undefined);
    await show({ onResolve });
    await click(named(PIN_A));
    await click(one('[data-comment="a"] [aria-label="Resolve"]'));
    expect(stateNow().selected).toBeUndefined();
    expect(said()).toContain('Comment resolved');
    const radios = all('section input[type="radio"]');
    await click(radios[1] ?? list());
    expect(cards()).toEqual(['c']);
    await click(named('Open again'));
    expect(onResolve.mock.calls.map(([thread, done]) => [thread.id, done])).toEqual([
      ['a', true],
      ['c', false],
    ]);
  });

  test('only a text of one’s own can be changed, and an unchanged one is not sent', async () => {
    const onEdit = mock((_text: string, _entry: { id: string }, _thread: Thread) => undefined);
    await show({ onEdit });
    await click(named(PIN_A));
    expect(all('[data-comment="a"] li').map((el) => el.textContent.includes('Edit'))).toEqual([
      false,
      true,
    ]);
    await click(button('Edit'));
    expect(field('Edit').value).toBe('It is.');
    await press('Edit', 'Enter', { ctrlKey: true });
    expect(onEdit).not.toHaveBeenCalled();
    await click(button('Edit'));
    await write('Edit', 'It was.');
    await press('Edit', 'Enter', { ctrlKey: true });
    expect(onEdit.mock.calls.map(([text, entry, thread]) => [text, entry.id, thread.id])).toEqual([
      ['It was.', 'a2', 'a'],
    ]);
    expect(all('textarea')).toHaveLength(0);
  });

  test('a text is deleted after a question, and the keyboard goes on in the list', async () => {
    const onDelete = mock((_entry: { id: string }, _thread: Thread) => undefined);
    await show({ onDelete });
    await click(named(PIN_A));
    await click(button('Delete'));
    const dialog = one('dialog');
    expect(dialog.textContent).toContain('It is.');
    expect(onDelete).not.toHaveBeenCalled();
    await click([...dialog.querySelectorAll('button')].at(-1) ?? dialog);
    expect(onDelete.mock.calls.map(([entry, thread]) => [entry.id, thread.id])).toEqual([
      ['a2', 'a'],
    ]);
    await waitFor(() => document.activeElement === list());
    expect(said()).toContain('Comment deleted');
  });
});

/** What goes with one message: its versions, a rating, and the field that changes it. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { flush, setupDom } from '../../dom';
import { all, clear, draw, named, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');

afterEach(clear);

describe('the versions of a reply', () => {
  test('it says which one shows, and goes to the ones beside it', () => {
    const onChange = mock((_index: number) => undefined);
    draw(ui.ChatBranch, { index: 1, count: 3, onChange });
    const group = one('[role="group"]');
    expect([group.getAttribute('aria-label'), one('.soroe-place > span').textContent]).toEqual([
      'Versions of this reply',
      '2 / 3',
    ]);
    expect(one('[role="status"]').textContent).toBe('2 of 3');
    named('Previous version').click();
    named('Next version').click();
    expect(onChange.mock.calls).toEqual([[0], [2]]);
  });
  test('at an end the button stays and does nothing', () => {
    const onChange = mock((_index: number) => undefined);
    draw(ui.ChatBranch, { index: 0, count: 2, onChange, label: 'Versions' });
    const back = named('Previous version') as HTMLButtonElement;
    expect([back.getAttribute('aria-disabled'), back.disabled]).toEqual(['true', false]);
    back.click();
    expect(onChange).not.toHaveBeenCalled();
    draw(ui.ChatBranch, { index: 1, count: 2, onChange, label: 'Versions' });
    named('Next version').click();
    expect(onChange).not.toHaveBeenCalled();
    expect(named('Versions').getAttribute('role')).toBe('group');
  });
  test('one version needs no buttons', () => {
    draw(ui.ChatBranch, { index: 0, count: 1, onChange: () => undefined });
    expect(all('button')).toHaveLength(0);
  });
});

describe('the rating of a reply', () => {
  test('a press chooses, and a press on the chosen one takes it back', () => {
    const onChange = mock((_value: 'good' | 'bad' | undefined) => undefined);
    draw(ui.ChatFeedback, { onChange });
    const pressed = (): (string | null)[] =>
      [named('Good reply'), named('Bad reply')].map((b) => b.getAttribute('aria-pressed'));
    expect(pressed()).toEqual(['false', 'false']);
    named('Good reply').click();
    named('Bad reply').click();
    draw(ui.ChatFeedback, { value: 'bad' as const, onChange });
    expect(pressed()).toEqual(['false', 'true']);
    expect(named('Bad reply').className).toContain('is-chosen');
    named('Bad reply').click();
    expect(onChange.mock.calls).toEqual([['good'], ['bad'], [undefined]]);
  });
  test('the buttons have the names they are given', () => {
    draw(ui.ChatFeedback, { onChange: () => undefined, goodLabel: 'Helpful', badLabel: 'Wrong' });
    expect(all('button').map((b) => b.title)).toEqual(['Helpful', 'Wrong']);
  });
});

const field = (): HTMLTextAreaElement => one('textarea') as HTMLTextAreaElement;
async function write(text: string): Promise<void> {
  field().value = text;
  field().dispatchEvent(new Event('input', { bubbles: true }));
  await flush();
}
function press(init: KeyboardEventInit & { keyCode?: number }): KeyboardEvent {
  const e = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
  field().dispatchEvent(e);
  return e;
}
function edit(more: Partial<Parameters<typeof ui.ChatEdit>[0]> = {}) {
  const onSave = mock((_text: string) => undefined);
  const onCancel = mock(() => undefined);
  draw(ui.ChatEdit, { label: 'Edit message', value: 'Hello', onSave, onCancel, ...more });
  return { onSave, onCancel };
}

describe('a message that is open for changes', () => {
  test('the field has the text and the focus, at the end of the text', async () => {
    edit();
    await flush(60);
    expect([field().value, field().getAttribute('aria-label'), field().selectionStart]).toEqual([
      'Hello',
      'Edit message',
      5,
    ]);
    expect(document.activeElement).toBe(field());
  });
  test('the button sends the new text without the space around it', async () => {
    const { onSave } = edit();
    await write('  Hello there \n');
    all('button')[1]?.click();
    expect(onSave.mock.calls).toEqual([['Hello there']]);
  });
  test('Ctrl or ⌘ with Enter sends, and Enter alone is a new line', async () => {
    const { onSave } = edit();
    await write('One');
    expect(press({ key: 'Enter' }).defaultPrevented).toBe(false);
    expect(press({ key: 'Enter', ctrlKey: true, isComposing: true }).defaultPrevented).toBe(false);
    expect(press({ key: 'Enter', ctrlKey: true }).defaultPrevented).toBe(true);
    press({ key: 'Enter', metaKey: true });
    expect(onSave.mock.calls).toEqual([['One'], ['One']]);
  });
  test('an empty text is not sent', async () => {
    const { onSave } = edit();
    await write('   ');
    const send = all('button')[1];
    expect(send?.getAttribute('aria-disabled')).toBe('true');
    send?.click();
    press({ key: 'Enter', ctrlKey: true });
    expect(onSave).not.toHaveBeenCalled();
  });
  test('Escape and the button leave it, but not the Escape that ends a conversion', () => {
    const { onCancel } = edit({ saveLabel: 'Save', cancelLabel: 'Back' });
    expect(press({ key: 'Escape', isComposing: true }).defaultPrevented).toBe(false);
    expect(press({ key: 'Escape' }).defaultPrevented).toBe(true);
    all('button')[0]?.click();
    expect(onCancel).toHaveBeenCalledTimes(2);
    expect(all('button').map((b) => b.textContent)).toEqual(['Back', 'Save']);
  });
});

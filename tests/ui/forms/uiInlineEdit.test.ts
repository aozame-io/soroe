/** Text that turns into a field where it stands. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { setupDom, waitFor } from '../../dom';
import { all, clear, draw, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');

afterEach(clear);

const field = (): HTMLInputElement => one('input') as HTMLInputElement;
const press = (key: string): KeyboardEvent => {
  const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  field().dispatchEvent(e);
  return e;
};
/** Draws it, starts, and waits for the field to have the text and the focus. */
async function start(value: string, onSave = mock<(value: string) => void>(() => undefined)) {
  draw(ui.InlineEdit, { label: 'Title', value, onSave });
  one('button').click();
  await waitFor(() => document.activeElement === all('input')[0]);
  return onSave;
}
const type = (text: string): void => {
  field().value = text;
};

describe('text that turns into a field', () => {
  test('at first it is a button with the text, named with the text and what it does', () => {
    draw(ui.InlineEdit, { label: 'Title', value: 'Report', onSave: mock(), className: 'mine' });
    expect([one('button').textContent, one('button').getAttribute('aria-label')]).toEqual([
      'Report',
      'Report, Edit Title',
    ]);
    expect(one('button').getAttribute('type')).toBe('button');
    expect(one('.soroe-inline-edit').classList.contains('mine')).toBe(true);
    expect(all('input')).toEqual([]);
  });
  test('without text it shows the placeholder, marked as none; with neither, only what it does', () => {
    draw(ui.InlineEdit, { label: 'Title', value: '', placeholder: 'Add a title', onSave: mock() });
    expect(one('button').className).toBe('soroe-text is-empty');
    expect(one('button').getAttribute('aria-label')).toBe('Add a title, Edit Title');
    clear();
    draw(ui.InlineEdit, { label: 'Title', value: '', onSave: mock() });
    expect(one('button').getAttribute('aria-label')).toBe('Edit Title');
  });
  test('the name of the button can be given', () => {
    const editLabel = (label: string): string => `Change ${label}`;
    draw(ui.InlineEdit, { label: 'Title', value: 'Report', onSave: mock(), editLabel });
    expect(one('button').getAttribute('aria-label')).toBe('Report, Change Title');
  });
  test('a press makes it a field with the name, the text and the focus', async () => {
    await start('Report');
    expect([field().getAttribute('aria-label'), field().value]).toEqual(['Title', 'Report']);
    expect(all('button')).toEqual([]);
  });
  test('Enter saves the new text, alone, and the focus goes back to the button', async () => {
    const onSave = await start('Report');
    type('Plan');
    const enter = press('Enter');
    expect(enter.defaultPrevented).toBe(true);
    expect(onSave.mock.calls).toEqual([['Plan']]);
    await waitFor(() => document.activeElement === all('button')[0]);
    // The field that is taken away loses the focus: not a second time
    expect(onSave).toHaveBeenCalledTimes(1);
  });
  test('Escape takes the old text back and tells nothing', async () => {
    const onSave = await start('Report');
    type('Plan');
    expect(press('Escape').defaultPrevented).toBe(true);
    await waitFor(() => document.activeElement === all('button')[0]);
    expect(onSave).not.toHaveBeenCalled();
    expect(one('button').textContent).toBe('Report');
  });
  test('leaving the field saves, and the focus stays where it went', async () => {
    const onSave = await start('Report');
    type('Plan');
    field().dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    field().dispatchEvent(new FocusEvent('blur'));
    await waitFor(() => all('button').length === 1);
    expect(onSave.mock.calls).toEqual([['Plan']]);
    expect(document.activeElement).not.toBe(one('button'));
  });
  test('the same text is not told', async () => {
    const onSave = await start('Report');
    press('Enter');
    await waitFor(() => all('button').length === 1);
    expect(onSave).not.toHaveBeenCalled();
  });
  test("other keys are the field's own", async () => {
    await start('Report');
    expect(press('a').defaultPrevented).toBe(false);
    expect(all('input')).toHaveLength(1);
  });
});

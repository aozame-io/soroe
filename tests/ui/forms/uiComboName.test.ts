/**
 * The list of a combobox has the name of its field. A screen reader says the name of the list when
 * the keys go into it: in a `FormField` that is the label, not the name of the button that opens it.
 */
import { afterEach, beforeEach, expect, test } from 'bun:test';

import type { ComponentChildren } from '#preact';

import { FIELD, get, standInForPopovers } from '../../chooseLists';
import { flush, setupDom } from '../../dom';

setupDom();
const { jsx, render } = await import('#preact');
const ui = await import('../../../packages/ui/jsx/index');

beforeEach(standInForPopovers);
afterEach(() => render(null, document.body));
const draw = async (view: ComponentChildren): Promise<void> => {
  render(view, document.body);
  await flush(60);
};
/** The name a screen reader says for the list. */
function listName(): string | null | undefined {
  const list = get('[role="listbox"]');
  const by = list.getAttribute('aria-labelledby');
  if (by === null) return list.getAttribute('aria-label');
  return document.querySelector(`[id="${by}"]`)?.textContent;
}
const nothing = (): void => undefined;

test('in a FormField, the list has the label of the field', async () => {
  await draw(
    jsx(ui.FormField, {
      label: 'Country',
      children: (field) =>
        jsx(ui.ComboBox, { ...FIELD, ...field, value: undefined, onChange: nothing }),
    }),
  );
  expect(listName()).toBe('Country');
});

test('under a label of the page, the list has its text', async () => {
  await draw([
    jsx('label', { for: 'where', children: 'Where' }),
    jsx(ui.MultiSelect, { ...FIELD, id: 'where', value: [], onChange: nothing }),
  ]);
  expect(listName()).toBe('Where');
});

test('with a name of its own, the list has that name', async () => {
  await draw(
    jsx(ui.ComboBox, { ...FIELD, 'aria-label': 'Land', value: undefined, onChange: nothing }),
  );
  expect(listName()).toBe('Land');
});

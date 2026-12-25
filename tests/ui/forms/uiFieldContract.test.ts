/**
 * What every control of Soroe UI promises, whichever it is: it goes with a `FormField`, it is sent under its
 * `name`, and it is not when it is off. A new control belongs in `CONTROLS`.
 */
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';

import type { ComponentType } from '#preact';

import type { FormControl } from '../../../packages/ui/jsx/lib/formField';
import { get, ITEMS, press, standInForPopovers } from '../../chooseLists';
import { flush, setupDom } from '../../dom';

setupDom();
const { jsx, render } = await import('#preact');
const ui = await import('../../../packages/ui/jsx/index');

beforeEach(standInForPopovers);
afterEach(() => render(null, document.body));

type Given = Partial<FormControl> & { name?: string; disabled?: boolean };
const nothing = (): void => undefined;
const [JAPAN, , ITALY] = ITEMS;
const item = <T>(found: T | undefined): T => {
  if (found === undefined) throw new Error('no item');
  return found;
};

/** Each control with a value, and what a form then sends. */
const control = <P extends object>(
  type: ComponentType<P>,
  props: Omit<P, keyof Given>,
  sent: string[],
): { draw: (given: Given) => ReturnType<typeof jsx>; sent: string[] } => ({
  draw: (given) => jsx(type as ComponentType<object>, { ...props, ...given }),
  sent,
});
const CONTROLS = {
  TextField: control(ui.TextField, { defaultValue: 'a' }, ['a']),
  TextArea: control(ui.TextArea, { defaultValue: 'a' }, ['a']),
  Select: control(ui.Select, { children: jsx('option', { children: 'a' }) }, ['a']),
  NumberField: control(ui.NumberField, { defaultValue: 3 }, ['3']),
  SearchField: control(ui.SearchField, { defaultValue: 'a' }, ['a']),
  PasswordField: control(ui.PasswordField, { defaultValue: 'a' }, ['a']),
  CodeField: control(ui.CodeField, { defaultValue: '123456' }, ['123456']),
  Slider: control(ui.Slider, { value: 40, onChange: nothing }, ['40']),
  RichSelect: control(
    ui.RichSelect,
    { items: ITEMS, placeholder: 'Choose', value: 'it', onChange: nothing },
    ['it'],
  ),
  TreeSelect: control(
    ui.TreeSelect,
    {
      items: [{ id: 'docs', title: 'Docs', children: [{ id: 'guide', title: 'Guide' }] }],
      placeholder: 'Choose',
      value: 'guide',
      onChange: nothing,
    },
    ['guide'],
  ),
  ComboBox: control(ui.ComboBox, { items: ITEMS, value: item(JAPAN), onChange: nothing }, ['ja']),
  MultiSelect: control(
    ui.MultiSelect,
    { items: ITEMS, value: [item(JAPAN), item(ITALY)], onChange: nothing },
    ['ja', 'it'],
  ),
  DateField: control(ui.DateField, { locale: 'en-GB', value: '2026-12-22', onChange: nothing }, [
    '2026-12-22',
  ]),
  TimeField: control(ui.TimeField, { locale: 'en-GB', value: '09:30', onChange: nothing }, [
    '09:30',
  ]),
  TimeSelect: control(ui.TimeSelect, { locale: 'en-GB', defaultValue: '09:30' }, ['09:30']),
  MonthSelect: control(
    ui.MonthSelect,
    { locale: 'en-GB', min: '2026-01', max: '2027-12', value: '2026-12', onChange: nothing },
    ['2026-12'],
  ),
  DatePicker: control(ui.DatePicker, { locale: 'en-GB', value: '2026-12-22', onChange: nothing }, [
    '2026-12-22',
  ]),
};

/** What the browser sends: the `FormData` of happy-dom also takes a `<textarea disabled>`. */
const valuesOf = (name: string): string[] =>
  [...document.querySelectorAll<HTMLInputElement>(`form [name="${name}"]`)]
    .filter((el) => !el.matches(':disabled'))
    .map((el) => el.value);

describe.each(Object.entries(CONTROLS))('%s', (_, { draw, sent }) => {
  const inField = async (words: { hint?: string; error?: string; required?: string }) => {
    render(
      jsx(ui.FormField, {
        id: 'field',
        label: 'Its name',
        ...words,
        children: (given) => draw(given),
      }),
      document.body,
    );
    await flush();
    return get('#field');
  };
  /** Some are marked on each of their parts. */
  const isMarked = (el: Element): boolean => el.getAttribute('aria-invalid') === 'true';

  test('has the label, the hint and the error of its field', async () => {
    const plain = await inField({});
    expect(get('label').getAttribute('for')).toBe(plain.id);
    expect(plain.matches('input, select, textarea, button')).toBe(true);
    expect(plain.getAttribute('aria-describedby')).toBeNull();
    expect(isMarked(plain)).toBe(false);

    const wrong = await inField({ hint: 'As on the card', error: 'Too long' });
    const words = (wrong.getAttribute('aria-describedby') ?? '')
      .split(' ')
      .map((id) => get(`#${id}`).textContent);
    expect(words).toEqual(['As on the card', 'Too long']);
    expect(isMarked(wrong)).toBe(true);
  });

  test('is sent under its name, and not at all while it is off', async () => {
    const show = async (given: Given): Promise<void> => {
      render(jsx('form', { children: draw(given) }), document.body);
      await flush();
    };
    await show({ name: 'it' });
    expect(valuesOf('it')).toEqual(sent);
    await show({ name: 'it', disabled: true });
    expect(valuesOf('it')).toEqual([]);
    const reached = [
      ...document.querySelectorAll('form :is(input, select, textarea, button)'),
    ].filter(
      (el) => el.closest('[popover]') === null, // closed, as what opens it is off
    );
    expect(reached.filter((el) => !el.matches(':disabled')).map((el) => el.outerHTML)).toEqual([]);
  });

  test('sends nothing without a name', async () => {
    render(jsx('form', { children: draw({}) }), document.body);
    await flush();
    expect([...document.querySelectorAll('form [name]:not([name=""])')]).toEqual([]);
  });
});

describe('a rich select', () => {
  const drawOne = (onChange: (id: string) => void): HTMLElement => {
    render(
      jsx(ui.RichSelect, { items: ITEMS, placeholder: 'Choose', value: 'it', onChange }),
      document.body,
    );
    return get('[role="combobox"]');
  };
  test('tells only another choice, and leaves the shortcuts of the browser', async () => {
    const onChange = mock<(id: string) => void>();
    const button = drawOne(onChange);
    [{ ctrlKey: true }, { metaKey: true }].forEach((init) => {
      const key = new KeyboardEvent('keydown', { key: 'f', cancelable: true, ...init });
      expect(button.dispatchEvent(key)).toBe(true);
    });
    expect(button.getAttribute('aria-expanded')).toBe('false');
    await press(button, 'Enter', 'Enter');
    expect(onChange).not.toHaveBeenCalled();
    await press(button, 'Enter', 'ArrowDown', 'Enter');
    expect(onChange.mock.calls).toEqual([['fr']]);
  });
  test('does not send the form around it when it is pressed', () => {
    expect(drawOne(nothing).getAttribute('type')).toBe('button');
  });
});

test('a list that is still looked for says so, and shows it to the eye', async () => {
  const draw = async (loading?: string): Promise<void> => {
    render(
      jsx(ui.ComboBox, {
        items: ITEMS,
        value: undefined,
        onChange: nothing,
        ...(loading === undefined ? {} : { loading }),
      }),
      document.body,
    );
    await flush();
  };
  // The line after the list. Its words are in the `status` too, which is what a screen reader hears
  const seen = (): string[] =>
    [...document.querySelectorAll('[role="listbox"] ~ div .soroe-load')].map(
      (el) => el.textContent,
    );
  await draw();
  expect(get('[role="listbox"]').getAttribute('aria-busy')).toBeNull();
  expect(seen()).toEqual([]);
  await draw('Searching');
  expect(get('[role="listbox"]').getAttribute('aria-busy')).toBe('true');
  expect(seen()).toEqual(['Searching']);
  expect(get('[role="status"]').textContent).toBe('');
});

test.each([
  ['2026-12-09', true],
  ['2026-12-10', false],
  ['2026-12-20', false],
  ['2026-12-21', true],
])('a date of %s is wrong for the 10th to the 20th: %p', async (value, isWrong) => {
  const ends = { min: '2026-12-10', max: '2026-12-20' };
  render(jsx(ui.DateField, { locale: 'en-GB', value, onChange: nothing, ...ends }), document.body);
  await flush();
  const marks = [...document.querySelectorAll('[data-part]')].map((el) =>
    el.getAttribute('aria-invalid'),
  );
  expect(marks).toEqual(Array.from({ length: 3 }, () => (isWrong ? 'true' : null)));
});

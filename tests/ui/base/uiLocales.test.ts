/** Dates and times typed as a country writes them: order, digits, eras, direction. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import type { ComponentChildren } from '#preact';

import { get, press } from '../../chooseLists';
import { flush, setupDom } from '../../dom';

setupDom();
const { jsx, render } = await import('#preact');
const { useState } = await import('#jsx');
const ui = await import('../../../packages/ui/jsx/index');
const { typedDate } = await import('../../../packages/ui/jsx/lib/dateParts');

afterEach(() => render(null, document.body));
const draw = async (view: ComponentChildren): Promise<void> => {
  render(view, document.body);
  await flush(60);
};
const part = (name: string): HTMLInputElement => get(`[data-part="${name}"]`) as HTMLInputElement;
const shown = (): string[] =>
  [...document.querySelectorAll<HTMLInputElement>('[data-part]')].map((el) => el.value);
const order = (): (string | undefined)[] =>
  [...document.querySelectorAll<HTMLElement>('[data-part]')].map((el) => el.dataset['part']);
const type = async (name: string, value: string, event = 'input'): Promise<void> => {
  part(name).focus();
  part(name).value = value;
  part(name).dispatchEvent(new Event(event, { bubbles: true }));
  await flush(60);
};
const leave = async (): Promise<void> => {
  (document.activeElement as HTMLElement).blur();
  await flush(60);
};

type FieldProps = Parameters<typeof ui.DateField>[0];
/** A field that holds its value. Returns what it reported. */
async function field(
  props: Partial<FieldProps>,
  Field: (props: FieldProps) => unknown = ui.DateField,
) {
  const onChange = mock();
  const App = () => {
    const [value, setValue] = useState(props.value);
    const change = (next: string | undefined): void => {
      onChange(next);
      setValue(next);
    };
    return jsx(Field as typeof ui.DateField, { ...props, value, onChange: change });
  };
  await draw(jsx(App, {}));
  return () => onChange.mock.calls.at(-1)?.[0] as unknown;
}

describe('a typed date', () => {
  test('has the order, the digits and the direction of the country', async () => {
    const value = '2026-12-22';
    await field({ locale: 'ja-JP', value });
    expect([order(), shown()]).toEqual([
      ['year', 'month', 'day'],
      ['2026', '12', '22'],
    ]);
    await field({ locale: 'de-DE', value });
    expect(order()).toEqual(['day', 'month', 'year']);
    await field({ locale: 'th-TH', value });
    expect(shown()).toEqual(['22', '12', '2569']);
    await field({ locale: 'ar-EG', value });
    expect(shown()).toEqual(['٢٢', '١٢', '٢٠٢٦']);
    expect(get('[role="group"]').dir).toBe('rtl');
    expect(part('day').parentElement?.dir).toBe('rtl');
    // Hebrew is written from the right, and its dates from the left
    await field({ locale: 'he-IL', value });
    expect([get('[role="group"]').dir, part('day').parentElement?.dir]).toEqual(['rtl', 'ltr']);
    // Their months are words: typed as Gregorian
    await field({ locale: 'he-IL-u-ca-hebrew', value });
    expect(shown()).toEqual(['22', '12', '2026']);
  });

  test('goes on to the next part, and is a value when all of it is there', async () => {
    const last = await field({ locale: 'en-GB', id: 'day', name: 'day' });
    expect(get('[role="group"]').getAttribute('aria-labelledby')).toBe('day-label');
    expect(part('day').id).toBe('day');
    expect(['day', 'month', 'year'].map((name) => part(name).placeholder)).toEqual([
      'dd',
      'mm',
      'yyyy',
    ]);
    await type('day', '２２');
    expect(document.activeElement).toBe(part('month'));
    await type('month', '4x');
    expect(document.activeElement).toBe(part('year'));
    expect(last()).toBeUndefined();
    await type('year', '198');
    expect(last()).toBeUndefined();
    expect(part('year').getAttribute('aria-invalid')).toBeNull();
    await leave();
    expect(part('year').getAttribute('aria-invalid')).toBe('true');
    await type('year', '1985');
    expect(last()).toBe('1985-04-22');
    await leave();
    expect(shown()).toEqual(['22', '04', '1985']);
    expect((get('input[type="hidden"]') as HTMLInputElement).value).toBe('1985-04-22');
  });

  test('a day that there is not is no value', async () => {
    const last = await field({ locale: 'en-US', value: '2026-01-31' });
    await type('month', '02');
    expect(last()).toBeUndefined();
    expect(shown()).toEqual(['02', '31', '2026']);
    await type('day', '28');
    expect(last()).toBe('2026-02-28');
  });

  test('the arrows step and move, and Backspace goes back', async () => {
    const last = await field({ locale: 'en-US', value: '2026-12-01' });
    part('month').focus();
    await press(part('month'), 'ArrowUp');
    expect(last()).toBe('2026-01-01');
    await press(part('month'), 'ArrowDown', 'ArrowRight');
    expect(document.activeElement).toBe(part('day'));
    await press(part('day'), 'ArrowDown', 'ArrowLeft', 'a');
    expect(last()).toBe('2026-12-31');
    expect(document.activeElement).toBe(part('month'));
    await type('day', '');
    await press(part('day'), 'Backspace');
    expect(document.activeElement).toBe(part('month'));
  });

  test('from the right, the left arrow goes on', async () => {
    await field({ locale: 'ar-EG', value: '2026-12-22' });
    part('day').focus();
    await press(part('day'), 'ArrowLeft');
    expect(document.activeElement).toBe(part('month'));
  });

  test('a day outside the ends is marked, and a new value from outside is shown', async () => {
    const props = { locale: 'en-US', onChange: mock(), min: '2026-01-01', max: '2026-12-31' };
    await draw(jsx(ui.DateField, { ...props, value: '2027-01-01' }));
    expect(part('day').getAttribute('aria-invalid')).toBe('true');
    await draw(jsx(ui.DateField, { ...props, value: '2026-05-06', disabled: true }));
    expect(shown()).toEqual(['05', '06', '2026']);
    expect(part('day').getAttribute('aria-invalid')).toBeNull();
    expect(part('day').disabled).toBe(true);
  });

  test('is named and filled in as a birthday', async () => {
    const birthday = { autoComplete: 'bday', 'aria-label': 'Birthday' } as const;
    await field({ ...birthday, locale: 'en-US', partLabels: { day: 'Day of birth' } });
    expect(part('day').getAttribute('aria-label')).toBe('Day of birth Birthday');
    expect(part('month').getAttribute('aria-label')).toBe('month Birthday');
    expect(part('month').autocomplete).toBe('bday-month');
    await field({ ...birthday, locale: 'th-TH' });
    expect(part('month').autocomplete).toBe('off');
  });

  test('a pasted date goes into all parts', async () => {
    const last = await field({ locale: 'en-US' });
    const paste = async (text: string): Promise<boolean> => {
      const clipboardData = new DataTransfer();
      clipboardData.setData('text', text);
      const event = Object.assign(new Event('paste', { bubbles: true, cancelable: true }), {
        clipboardData,
      });
      part('day').dispatchEvent(event);
      await flush(60);
      return event.defaultPrevented;
    };
    expect([await paste('12'), await paste('2026-02-30')]).toEqual([false, false]);
    expect(await paste(' 2026-12-22 ')).toBe(true);
    expect(last()).toBe('2026-12-22');
    expect(shown()).toEqual(['12', '22', '2026']);
  });

  test('letters wait for the input method', async () => {
    const last = await field({ locale: 'ja-JP', value: '2026-12-22' });
    part('day').value = '1ｎ';
    part('day').dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true }));
    expect(part('day').value).toBe('1ｎ');
    await type('day', '１１', 'compositionend');
    expect(last()).toBe('2026-12-11');
  });
});

describe('Japanese eras', () => {
  const locale = 'ja-JP-u-ca-japanese';
  test('the era is chosen, and what is on old papers is understood', async () => {
    const last = await field({ locale, value: '1989-01-07' });
    expect(order()).toEqual(['era', 'year', 'month', 'day']);
    expect([...part('era').querySelectorAll('option')].map((el) => el.textContent)).toEqual([
      '令和',
      '平成',
      '昭和',
      '大正',
      '明治',
    ]);
    expect(shown().slice(1)).toEqual(['64', '01', '07']);
    await type('era', 'Heisei', 'change');
    await type('year', '31');
    await type('month', '05');
    expect(last()).toBe('2019-05-07');
    await leave();
    // 平成31年5月 is 令和1年5月
    expect(shown()).toEqual(['Reiwa', '1', '05', '07']);
  });
  test('an era has no years after its last one, and the ones before are left empty', () => {
    const typing = typedDate(locale);
    const texts = { month: '1', day: '1' };
    expect(typing.valueOf({ ...texts, era: 'Heisei', year: '32' })).toBeUndefined();
    expect(typing.valueOf({ ...texts, era: 'Nope', year: '1' })).toBeUndefined();
    expect(typing.valueOf({ ...texts, year: '10' })).toBe('2028-01-01');
    expect(typing.textsOf('1700-01-01')).toEqual({});
  });
});

describe('a typed time', () => {
  type Time = (props: FieldProps) => unknown;
  test('has 12 or 24 hours, and the words for morning and afternoon', async () => {
    const last = await field({ locale: 'en-US', value: '09:30' }, ui.TimeField);
    expect(shown()).toEqual(['09', '30', 'am']);
    await type('dayPeriod', 'pm', 'change');
    expect(last()).toBe('21:30');
    await type('hour', '12');
    expect(last()).toBe('12:30');
    // Whatever is chosen beside it
    await type('hour', '15');
    await leave();
    expect([last(), ...shown()]).toEqual(['15:30', '03', '30', 'pm']);
    await field({ locale: 'ko-KR', value: '21:05' }, ui.TimeField);
    expect(order()).toEqual(['dayPeriod', 'hour', 'minute']);
  });
  test('with seconds when the steps are short, and nothing past the ends', async () => {
    const Seconds: Time = (props) => ui.TimeField({ ...props, step: 1 });
    const last = await field({ locale: 'de-DE' }, Seconds);
    await type('hour', '23');
    await type('minute', '59');
    await type('second', '60');
    expect(last()).toBeUndefined();
    await type('second', '59');
    expect(last()).toBe('23:59:59');
    await press(part('hour'), 'ArrowUp');
    expect(last()).toBe('00:59:59');
    await draw(jsx(ui.TimeField, { locale: 'de-DE', value: 'noon', onChange: mock() }));
    expect(shown()).toEqual(['', '']);
  });
});

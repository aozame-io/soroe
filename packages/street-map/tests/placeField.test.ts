/** The field that asks for a place: by the map, by a search and by numbers. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { all, clear, named, one } from '../../../tests/stage';
import type { FoundPlace, GeoPoint, PlaceSearch } from '../src/index';
import { isTaken, key, names, press, settle, showField, texts } from './mapStage';

afterEach(clear);

const STATION = { title: 'Tokyo Station', latitude: 35.6812, longitude: 139.7671 };
const button = (text: string): HTMLElement => {
  const found = all('button').find((el) => el.textContent.trim() === text);
  if (found === undefined) throw new Error(`no button ${text}`);
  return found;
};
const numbers = (): HTMLInputElement =>
  one('input[placeholder="35.6812, 139.7671"]') as HTMLInputElement;
const write = async (field: HTMLInputElement, text: string): Promise<void> => {
  field.value = text;
  field.dispatchEvent(new Event('input', { bubbles: true }));
  await settle();
};
const leave = async (field: HTMLElement): Promise<void> => {
  field.dispatchEvent(new FocusEvent('blur'));
  await settle();
};
const askFor = async (text: string): Promise<void> => {
  const field = named('Address or name of the place') as HTMLInputElement;
  await write(field, text);
  await key(field, 'Enter');
};

test('is a named group, with nothing chosen', async () => {
  await showField({ name: 'place', hint: 'Where we meet' });
  const group = one('[role="group"]');
  const [label = ''] = (group.getAttribute('aria-labelledby') ?? '').split(' ');
  expect(document.querySelector(`[id="${label}"]`)?.textContent).toBe('Meeting point');
  expect(group.textContent).toContain('Where we meet');
  // One place to jump to, and not two of the same name
  expect(one('section').hasAttribute('aria-label')).toBe(false);
  expect((one('[name="place"]') as HTMLInputElement).value).toBe('');
  expect(all('[data-pin]')).toHaveLength(0);
  expect(all('[type="search"]')).toHaveLength(0);
});

describe('the map', () => {
  test('a press puts the pin there, and the map stays where it is', async () => {
    const onChange = mock<(value: GeoPoint | null, found?: FoundPlace) => void>();
    const fake = await showField({ name: 'place', onChange });
    fake.moves.length = 0;
    fake.now().onPress({ latitude: 35.123456789, longitude: 139.5 });
    await settle();
    expect(onChange).toHaveBeenLastCalledWith({ latitude: 35.123457, longitude: 139.5 });
    expect(names('[data-pin]')).toEqual(['Chosen place']);
    expect(numbers().value).toBe('35.123457, 139.5');
    expect((one('[name="place"]') as HTMLInputElement).value).toBe('35.123457, 139.5');
    expect(fake.moves).toHaveLength(0);
    button('Remove the pin').click();
    await settle();
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(all('[data-pin]')).toHaveLength(0);
  });

  test('goes to a place that the app gives', async () => {
    const fake = await showField({ value: null });
    await showField({ value: STATION }, fake);
    expect(fake.view.center.latitude).toBeCloseTo(35.6812, 9);
    expect(fake.view.center.longitude).toBeCloseTo(139.7671, 9);
    expect(fake.view.zoom).toBe(16);
    await showField({ value: { latitude: Number.NaN, longitude: 1 } }, fake);
    expect(numbers().value).toBe('');
  });

  test('opens at the place it starts with', async () => {
    const fake = await showField({ defaultValue: STATION });
    expect(fake.now().view).toMatchObject({ center: { latitude: 35.6812 }, zoom: 16 });
  });
});

describe('the numbers', () => {
  test('are taken when they are done, not on the way', async () => {
    const onChange = mock<(value: GeoPoint | null, found?: FoundPlace) => void>();
    const fake = await showField({ onChange });
    await write(numbers(), '35.6, 1');
    expect(onChange).toHaveBeenCalledTimes(0);
    await write(numbers(), '３５．６、１３９．７');
    // The first Enter is for the numbers, the next one for the form around the field
    expect(await isTaken(numbers(), 'Enter')).toBe(true);
    expect(onChange).toHaveBeenLastCalledWith({ latitude: 35.6, longitude: 139.7 });
    expect(numbers().value).toBe('35.6, 139.7');
    expect(fake.moves.at(-1)?.view.center).toEqual({ latitude: 35.6, longitude: 139.7 });
    expect(await isTaken(numbers(), 'Enter')).toBe(false);
    // The same place in other letters changes nothing
    await write(numbers(), '35.60 139.70');
    await leave(numbers());
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(numbers().value).toBe('35.6, 139.7');
    await write(numbers(), '');
    await leave(numbers());
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  test('that are none are kept, and said to be wrong after the field is left', async () => {
    const onChange = mock<(value: GeoPoint | null, found?: FoundPlace) => void>();
    await showField({ onChange });
    await write(numbers(), 'Tokyo');
    expect(numbers().getAttribute('aria-invalid')).toBeNull();
    await leave(numbers());
    expect(numbers().getAttribute('aria-invalid')).toBe('true');
    expect(one('[aria-live]').textContent).toBe('Write two numbers, such as 35.6812, 139.7671.');
    expect(numbers().value).toBe('Tokyo');
    expect(onChange).toHaveBeenCalledTimes(0);
    await write(numbers(), 'Tokyo 3');
    expect(numbers().getAttribute('aria-invalid')).toBeNull();
  });

  test('carry the error of the app', async () => {
    await showField({ error: 'We do not deliver there.' });
    expect(numbers().getAttribute('aria-invalid')).toBe('true');
    expect(one('[role="group"]').textContent).toContain('We do not deliver there.');
  });
});

describe('the search', () => {
  test('asks the app when the person says so, and goes to what they pick', async () => {
    const search = mock<PlaceSearch>(async () => {
      await Promise.resolve();
      return [STATION, { title: 'Nowhere', latitude: 200, longitude: 0 }];
    });
    const onChange = mock<(value: GeoPoint | null, found?: FoundPlace) => void>();
    const fake = await showField({ search, onChange });
    const field = named('Address or name of the place') as HTMLInputElement;
    await write(field, ' tokyo ');
    expect(search).toHaveBeenCalledTimes(0);
    // Enter does not send the form around it
    expect(await isTaken(field, 'Enter')).toBe(true);
    expect(search.mock.lastCall?.[0]).toBe('tokyo');
    expect(one('[role="status"]').textContent).toBe('1 place found');
    button('Tokyo Station').click();
    await settle();
    expect(onChange).toHaveBeenLastCalledWith({ latitude: 35.6812, longitude: 139.7671 }, STATION);
    expect(fake.moves.at(-1)?.view.zoom).toBe(16);
    expect(field.value).toBe('Tokyo Station');
    expect(texts('li button')).toEqual([]);
  });

  test('the Enter that chooses the characters does not start it', async () => {
    const search = mock<PlaceSearch>(() => Promise.resolve([]));
    await showField({ search });
    const field = named('Address or name of the place') as HTMLInputElement;
    await write(field, '東京');
    field.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, isComposing: true }),
    );
    await key(field, 'a');
    expect(search).toHaveBeenCalledTimes(0);
    button('Search').click();
    await settle();
    expect(one('[role="status"]').textContent).toBe('No place found');
    // Nothing written, nothing asked
    await askFor('  ');
    expect(search).toHaveBeenCalledTimes(1);
  });

  test('says when it did not work', async () => {
    await showField({ search: () => Promise.reject(new Error('offline')) });
    await askFor('tokyo');
    expect(one('[role="status"]').textContent).toBe('The search did not work. Try again.');
  });

  test('a late answer to an earlier question is not shown', async () => {
    const answers: ((found: FoundPlace[]) => void)[] = [];
    const signals: AbortSignal[] = [];
    const search: PlaceSearch = (_query, { signal }) => {
      const { promise, resolve } = Promise.withResolvers<FoundPlace[]>();
      answers.push(resolve);
      signals.push(signal);
      return promise;
    };
    await showField({ search });
    await askFor('tokyo');
    expect(one('[role="status"]').textContent).toBe('Searching…');
    await askFor('osaka');
    expect(signals.map(({ aborted }) => aborted)).toEqual([true, false]);
    answers[1]?.([{ ...STATION, title: 'Osaka Station' }]);
    answers[0]?.([STATION]);
    await settle();
    expect(texts('li button')).toEqual(['Osaka Station']);
  });
});

test('the app hears nothing twice from one press', async () => {
  const onChange = mock<(value: GeoPoint | null, found?: FoundPlace) => void>();
  const fake = await showField({ onChange });
  fake.now().onPress({ latitude: 1, longitude: 2 });
  await settle();
  await press('Zoom in');
  expect(onChange).toHaveBeenCalledTimes(1);
});

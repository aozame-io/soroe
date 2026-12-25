/** The data of the icon picker: that it has every icon of `@soroe/icons`, and its search, styles and colors. */
import { describe, expect, test } from 'bun:test';

import { listIcons } from '../../../packages/icons/list';
import { contrastOf } from '../../../packages/ui/jsx/lib/colorSpaces';
import { NAMES as EN } from '../../../packages/ui/jsx/lib/iconData/en';
import { NAMES as JA } from '../../../packages/ui/jsx/lib/iconData/ja';
import { NAMES as ZH } from '../../../packages/ui/jsx/lib/iconData/zh';
import {
  drawingOf,
  ICON_COLORS,
  ICON_STYLES,
  iconStyleVars,
  readIcons,
  searchIcons,
} from '../../../packages/ui/jsx/lib/iconList';
import { loadIcons } from '../../../packages/ui/jsx/lib/iconLoad';
import { en } from '../../../packages/ui/jsx/lib/words';
import { englishNames, FILE } from '../../../scripts/iconNames';

const listed = await listIcons();
const names = (text: string): string[] =>
  text
    .trim()
    .split('\n')
    .filter((line) => !line.startsWith('# '))
    .map((line) => line.split('|')[0] ?? '');

describe('the data has every icon', () => {
  test('the English names are those of the comments: else run `mise run ui:icons`', async () => {
    expect(await Bun.file(FILE).text()).toBe(englishNames(listed));
  });

  test.each([
    ['ja', JA],
    ['zh', ZH],
  ])('%s has a name for each, in packages/ui/jsx/lib/iconData', (_, text) => {
    const own = names(text);
    const all = names(EN);
    expect({
      missing: all.filter((name) => !own.includes(name)),
      gone: own.filter((name) => !all.includes(name)),
      twice: own.filter((name, i) => own.indexOf(name) !== i),
    }).toEqual({ missing: [], gone: [], twice: [] });
    const titles = readIcons(EN, text).map(({ title }) => title);
    expect(titles.filter((title, i) => titles.indexOf(title) !== i)).toEqual([]);
    expect(titles.filter((title) => title === '')).toEqual([]);
  });

  test('the drawing of each is found by the name of its component', async () => {
    const { all, drawings } = await loadIcons('en');
    expect(all.map(({ name }) => name)).toEqual(listed.map(({ name }) => name));
    const wrong = listed.filter(({ name, d, solid }) => {
      const key = drawingOf(name);
      return drawings.LINE[key] !== d || (drawings.SOLID[key] ?? d) !== solid;
    });
    expect(wrong.map(({ name }) => name)).toEqual([]);
  });

  test('each group has a heading', () => {
    const groups = new Set(readIcons(EN).map(({ group }) => group));
    expect([...groups]).toEqual(Object.keys(en.iconPicker.groups).filter((id) => id !== 'found'));
  });
});

describe('the search', () => {
  const found = (query: string, own?: string): string[] =>
    searchIcons(readIcons(EN, own), query).map(({ name }) => name);

  test('by the name first, then by the other words', () => {
    expect(found('star')[0]).toBe('StarIcon');
    expect(found('magnifier')).toEqual(['SearchIcon']);
    expect(found('arrow right')[0]).toBe('ArrowRightIcon');
    expect(found('')).toEqual([]);
    expect(found('zzzz')).toEqual([]);
  });

  test.each([
    ['en', undefined],
    ['ja', JA],
    ['zh', ZH],
  ])('the name of every icon finds it first in %s', (_, own) => {
    const icons = readIcons(EN, own);
    const lost = icons.filter(({ name, title }) => searchIcons(icons, title)[0]?.name !== name);
    expect(lost.map(({ title }) => title)).toEqual([]);
  });

  test('by the name of the component, however it is written', () => {
    expect(found('CreditCardIcon')).toEqual(['CreditCardIcon']);
    expect(found(' starsicon ')).toEqual([]);
    expect(found('staricon')).toEqual(['StarIcon']);
  });

  test('in Japanese and Chinese, where English words find them too', () => {
    expect(found('虫眼鏡', JA)).toEqual(['SearchIcon']);
    expect(found('すまほ', JA)).toEqual(['SmartphoneIcon']);
    expect(found('放大镜', ZH)).toEqual(['SearchIcon']);
    expect(found('magnifier', JA)).toEqual(['SearchIcon']);
    expect(readIcons(EN, JA).find(({ name }) => name === 'SearchIcon')?.title).toBe('検索');
  });

  test('an icon without a name in a language has the English one', () => {
    expect(readIcons('# a\nStar|Star|rating\nSun|Sun|day', 'Sun|太陽')).toEqual([
      { name: 'StarIcon', title: 'Star', group: 'a', words: ['star', 'rating'] },
      { name: 'SunIcon', title: '太陽', group: 'a', words: ['太陽', 'sun', 'day'] },
    ]);
  });
});

test('every style sets the same variables, and no two are the same', () => {
  const all = ICON_STYLES.map((style) => iconStyleVars(style));
  expect(new Set(all.map((vars) => Object.keys(vars).join(' '))).size).toBe(1);
  expect(new Set(all.map((vars) => JSON.stringify(vars))).size).toBe(ICON_STYLES.length);
});

test('the colors have 3:1 on the surfaces of the light and of the dark theme', async () => {
  const base = await Bun.file(
    new URL('../../../packages/ui/src/tokens/base.css', import.meta.url),
  ).text();
  const gray = (step: number): string =>
    new RegExp(`--soroe-base-gray-${String(step)}: (#[\\da-f]+);`, 'u').exec(base)?.[1] ?? '';
  // bg, surface and surface-hover of the two themes (tokens/purpose.css)
  const surfaces = [50, 0, 100, 950, 850, 800].map(gray);
  expect(surfaces).not.toContain('');
  const low = ICON_COLORS.flatMap(({ name, value }) =>
    surfaces.filter((on) => contrastOf(value, on) < 3).map((on) => `${name} on ${on}`),
  );
  expect(low).toEqual([]);
});

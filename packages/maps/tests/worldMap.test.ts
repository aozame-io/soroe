/** The map as it is drawn from src/: what is on the page, in which colors, and what is read. */
import { afterEach, describe, expect, test } from 'bun:test';

import { setupDom, waitFor } from '../../../tests/dom';
import { all, clear, draw, one } from '../../../tests/stage';
import type { MapStylesProps, WorldMapProps } from '../src/index';

setupDom();
const maps = await import('../src/index');
const { detailed } = await import('../src/data/detailed');
const { StyleTag } = await import('../src/styleTag');

afterEach(clear);

const USERS = [
  { country: 'JP', users: 12_900, plan: 'pro' },
  { country: 'FR', users: 7400, plan: 'team' },
  { country: 'MT', users: 120, plan: 'team' },
  { country: 'Atlantis', users: 1, plan: 'free' },
];
const bare = { label: 'Users by country', data: USERS, locale: 'en' };
const base = { ...bare, value: 'users' };
const show = (props: WorldMapProps): void => draw(maps.WorldMap, props);

const shape = (id: string): HTMLElement => one(`path[data-id="${id}"][role]`);
/** The effects of the map have run: its shapes have their place in the order of the Tab key. */
const alive = (): Promise<void> => waitFor(() => all('path[tabindex="0"]').length > 0);
const texts = (selector: string): string[] => all(selector).map((el) => el.textContent);

describe('a map', () => {
  test('is a figure with a shape for each country, a legend of the steps and a table of the rows', async () => {
    show({ ...base, valueLabel: 'Users' });
    await alive();
    expect(one('figure').getAttribute('aria-label')).toBe('Users by country');
    expect(one('svg[data-plot]').getAttribute('viewBox')).toBe('-4500.0 -2190.2 9000.0 4380.5');
    expect(one('g').getAttribute('role')).toBe('group');
    expect(one('g').getAttribute('aria-label')).toBe('Users by country');
    expect(all('path[role="img"]')).toHaveLength(242);
    expect(texts('li')).toEqual(['0 – 5,000', '5,000 – 10,000', '10,000 – 15,000']);
    // The name comes from the language, and the number is said with it
    expect(shape('JP').getAttribute('aria-label')).toBe('Japan: 12,900');
    expect(shape('JP').getAttribute('style')).toBe('fill: var(--soroe-chart-1);');
    expect(shape('FR').getAttribute('style')).toBe(
      'fill: color-mix(in oklab, var(--soroe-chart-1) 60%, var(--soroe-surface));',
    );
    expect(shape('DE').getAttribute('aria-label')).toBe('Germany: No data');
    expect(shape('DE').hasAttribute('style')).toBe(false);
    expect(shape('CYN').getAttribute('aria-label')).toBe('Northern Cyprus: No data');
    // One shape is the stop of the Tab key: the first that has data
    expect(all('path[tabindex="0"]').map((el) => el.dataset['id'])).toEqual(['FR']);
    expect(one('summary').textContent).toBe('Data table');
    expect(one('caption').textContent).toBe('Users by country');
    expect(texts('thead th')).toEqual(['Country', 'Users']);
    // A row whose code is not on the map is still in the table
    expect(texts('tbody tr')).toEqual(['Japan12,900', 'France7,400', 'Malta120', 'Atlantis1']);
  });

  test('a country too small to see has a dot when it has data, or always, or never', () => {
    show(base);
    expect(all('circle').map((el) => el.dataset['id'])).toEqual(['MT']);
    expect(one('circle').getAttribute('style')).toBe(shape('MT').getAttribute('style'));
    expect(one('circle').getAttribute('aria-hidden')).toBe('true');
    show({ ...base, markers: 'all' });
    expect(all('circle').length).toBeGreaterThan(40);
    show({ ...base, markers: 'none' });
    expect(all('circle')).toHaveLength(0);
  });

  test('the globe has its sea, its rim, and only the countries on this side of it', () => {
    show({ ...base, projection: 'orthographic', center: 'JP' });
    expect(all('path[role="img"]').length).toBeLessThan(200);
    expect(all(`path[data-id="JP"][role]`)).toHaveLength(1);
    expect(all(`path[data-id="BR"][role]`)).toHaveLength(0);
    // The sea is under the countries and the rim over them
    const layers = Array.from(one('svg[data-plot]').children, (el) => el.tagName.toLowerCase());
    expect(layers).toEqual(['path', 'g', 'path']);
    // What is behind the globe is still in the table
    expect(texts('tbody tr')).toHaveLength(4);
    show(base);
    expect(one('svg[data-plot]').children).toHaveLength(1);
  });

  test('is colored by kinds, with patterns that tell them apart without color', () => {
    const kinds = [
      { key: 'free', label: 'Free' },
      { key: 'team', label: 'Team' },
      { key: 'pro', label: 'Pro', color: 'navy' },
    ];
    show({ ...base, category: 'plan', categories: kinds, categoryLabel: 'Plan' });
    expect(texts('li')).toEqual(['Free', 'Team', 'Pro']);
    expect(shape('JP').getAttribute('style')).toBe('fill: navy;');
    expect(shape('JP').getAttribute('aria-label')).toBe('Japan: Pro, 12,900');
    expect(texts('thead th')).toEqual(['Country', 'Plan', 'Value']);
    expect(texts('tbody tr')[0]).toBe('JapanPro12,900');
    expect(all('pattern')).toHaveLength(0);

    show({
      ...bare,
      category: 'plan',
      categories: kinds,
      patterns: true,
    });
    const ids = all('pattern').map((el) => el.id);
    expect(ids).toHaveLength(3);
    expect(shape('FR').getAttribute('style')).toBe(`fill: url(#${ids[1]});`);
    expect(one('li svg rect').getAttribute('fill')).toBe(`url(#${ids[0]})`);
    expect(texts('thead th')).toEqual(['Country', 'Category']);
  });

  test('each country can have a color of its own, a name of your own, and no legend or table link', () => {
    show({
      label: 'Offices',
      data: [{ iso: 'JP', mark: 2 }, { iso: 'FR', mark: 'gold' }, { mark: 3 }],
      country: 'iso',
      color: 'mark',
      names: { JP: 'Nippon' },
      table: false,
      locale: 'ja',
    });
    expect(shape('JP').getAttribute('style')).toBe('fill: var(--soroe-chart-2);');
    expect(shape('JP').getAttribute('aria-label')).toBe('Nippon: データなし');
    expect(shape('FR').getAttribute('aria-label')).toBe('フランス: データなし');
    expect(all('ul')).toHaveLength(0);
    expect(all('details')).toHaveLength(0);
    // The table is still there for screen readers
    expect(texts('tbody th')).toEqual(['Nippon', 'フランス']);
    show({ ...base, legend: false, tableLabel: 'Numbers', countryLabel: 'Where' });
    expect(all('ul')).toHaveLength(0);
    expect(one('summary').textContent).toBe('Numbers');
    expect(texts('thead th')[0]).toBe('Where');
  });

  test('without data it is the outlines alone', async () => {
    show({ label: 'The world', locale: 'en' });
    await alive();
    expect(shape('JP').getAttribute('aria-label')).toBe('Japan');
    expect(all('table')).toHaveLength(0);
    expect(all('ul')).toHaveLength(0);
    expect(all('path[tabindex="0"]')).toHaveLength(1);
  });
});

describe('the frame of a map', () => {
  const box = (): number[] =>
    (one('svg[data-plot]').getAttribute('viewBox') ?? '').split(' ').map(Number);

  test('is a part of the world, and `only` draws its countries alone', () => {
    show({ ...base, focus: 'europe' });
    const [x = 0, , width = 0] = box();
    expect(width).toBeLessThan(2500);
    expect(x).toBeGreaterThan(-1500);
    expect(all('path[role]')).toHaveLength(242);
    show({ ...base, focus: 'europe', only: true });
    expect(all('path[role]')).toHaveLength(50);
    expect(all('path[data-id="JP"]')).toHaveLength(0);
  });

  test('is one country or several, whole or by their main part, from the map you give', () => {
    show({ ...base, focus: 'FR', map: detailed });
    const whole = box()[2] ?? 0;
    show({ ...base, focus: 'FR', map: detailed, fit: 'main', only: true });
    const { 2: main = 0, 3: height = 0 } = box();
    expect(main).toBeLessThan(whole / 5);
    // Never higher than wide, unless a shape is asked for
    expect(main).toBeGreaterThanOrEqual(height);
    expect(all('path[role]').map((el) => el.dataset['id'])).toEqual(['FR']);
    show({ ...base, focus: ['FR', 'DE'], only: true, aspect: 2 });
    const { 2: wide = 0, 3: high = 0 } = box();
    expect(wide / high).toBeCloseTo(2, 2);
    expect(all('path[role]')).toHaveLength(2);
    show({ ...base, focus: { west: 0, south: 0, east: 20, north: 10 }, only: true });
    expect(all('path[role]')).toHaveLength(242);
  });

  test('has any meridian in the middle, in any projection', () => {
    show({ ...base, projection: 'equirectangular' });
    const greenwich = shape('JP').getAttribute('d');
    expect(box()).toEqual([-4500, -2250, 9000, 4500]);
    show({ ...base, projection: 'equirectangular', center: 'JP' });
    expect(shape('JP').getAttribute('d')).not.toBe(greenwich);
    expect(box()).toEqual([-4500, -2250, 9000, 4500]);
    show({ ...base, projection: 'mercator', center: 150 });
    expect(box()[3]).toBeGreaterThan(4000);
  });
});

describe('choosing a country', () => {
  test('with `onSelect` the countries are options, and the chosen ones say so and have a ring', async () => {
    const chosen: unknown[] = [];
    show({
      ...base,
      selected: ['JP', 'MT'],
      onSelect: (id, row) => void chosen.push(id, row),
    });
    await alive();
    expect(one('g').getAttribute('role')).toBe('listbox');
    expect(shape('JP').getAttribute('role')).toBe('option');
    expect(shape('JP').getAttribute('aria-selected')).toBe('true');
    expect(shape('FR').getAttribute('aria-selected')).toBe('false');
    expect(all('path[tabindex="0"]').map((el) => el.dataset['id'])).toEqual(['JP']);
    // Japan's ring is its outline again; Malta's is around its dot
    expect(all('.soroe-ring.is-selected').map((el) => el.tagName)).toEqual(['path', 'circle']);
    shape('FR').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    shape('DE').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(chosen).toEqual(['FR', USERS[1], 'DE', undefined]);
    show({ ...base, selected: 'FR', onSelect: () => undefined });
    expect(shape('FR').getAttribute('aria-selected')).toBe('true');
  });
});

describe('a page without script', () => {
  test('has a native tooltip on each shape until the map is alive', async () => {
    show(base);
    expect(shape('JP').querySelector('title')?.textContent).toBe('Japan: 12,900');
    await alive();
    expect(all('title')).toHaveLength(0);
  });

  test('the styles are written by `MapStyles` only where the build put them', () => {
    draw<MapStylesProps>(maps.MapStyles, {});
    expect(all('style')).toHaveLength(0);
    draw(StyleTag, { text: '.a{}', nonce: 'abc' });
    expect(one('style').textContent).toBe('.a{}');
    expect(one('style').getAttribute('nonce')).toBe('abc');
  });
});

/** @jsxImportSource #jsx */
import { china } from '@soroe/maps/china';
import { detailed } from '@soroe/maps/detailed';
import { france } from '@soroe/maps/france';
import { germany } from '@soroe/maps/germany';
import { japan } from '@soroe/maps/japan';
import { WorldMap, type WorldMapProps } from '@soroe/maps/preact';
import { unitedKingdom } from '@soroe/maps/united-kingdom';
import { unitedStates } from '@soroe/maps/united-states';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, userEvent } from '@soroe/soroe/test';

import { useState } from '#jsx';

import {
  CHINA_CUSTOMERS,
  FRANCE_CUSTOMERS,
  GERMANY_CUSTOMERS,
  UK_CUSTOMERS,
  US_CUSTOMERS,
} from './countryData';
import { inEnglish } from './language';
import { EUROPE, KINKI, OFFICES, PLANS, SHOPS, STAGES, TEAMS, USERS } from './mapData';

/**
 * A map of the world whose countries are colored by what you know about them.
 *
 * - Countries are named by their ISO 3166-1 code (`JP`). Their names come from the browser
 *   (`Intl.DisplayNames`), in the language of the page
 * - Color is never the only sign: the legend names the steps, each country says its name and number
 *   on hover and to screen readers, and the rows are in the table under "Data table"
 * - Tab goes to the map, the arrow keys go from country to country, and a letter goes to the next
 *   country with that initial
 * - The outlines are Natural Earth's (public domain), which draws borders by who controls an area. A
 *   map of your own can take their place (`map`)
 * - It comes from `@soroe/maps`, a package of its own beside `@soroe/ui`
 */
const meta: Meta<WorldMapProps> = {
  title: 'Maps/WorldMap',
  component: WorldMap,
  args: {
    label: 'Users by country',
    data: USERS,
  },
};
export default meta;

/** Colored by a number: the users of each country. */
const USERS_SHOWN = { value: 'users', valueLabel: 'Users' };

export const Default: StoryObj<WorldMapProps> = {
  args: USERS_SHOWN,
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('figure', { name: 'Users by country' })).toBeVisible();
    await expect(canvas.getByRole('img', { name: 'Japan: 12,900' })).toBeVisible();
    await expect(canvas.getByRole('img', { name: 'Greenland: No data' })).toBeVisible();
    // The table has every row, also while it is closed
    const table = canvas.getByRole('table', { hidden: true });
    await expect(table.querySelectorAll('tbody tr')).toHaveLength(USERS.length);
  }),
};

/**
 * `category` gives each kind a color of its own. With `patterns`, lines and dots lie over the colors,
 * so that the kinds are told apart without color too.
 */
export const Categories: StoryObj<WorldMapProps> = {
  args: {
    label: 'Most used plan by country',
    category: 'plan',
    categories: PLANS,
    categoryLabel: 'Plan',
    patterns: true,
  },
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('list')).toHaveTextContent('FreeTeamPro');
    await expect(canvas.getByRole('img', { name: 'Germany: Team' })).toBeVisible();
  }),
};

/** `color` names the key of a color that is said for each country alone. */
export const OneByOne: StoryObj<WorldMapProps> = {
  args: {
    label: 'Our offices',
    data: OFFICES,
    category: 'office',
    categoryLabel: 'Office',
    color: 'mark',
    legend: false,
    markers: 'data',
  },
};

function Choosing(args: WorldMapProps) {
  const [selected, setSelected] = useState('JP');
  return <WorldMap {...args} selected={selected} onSelect={setSelected} />;
}

/**
 * With `onSelect`, the countries are options: a click or Enter chooses one. The chosen country has a
 * thick outline, and screen readers hear that it is selected.
 */
export const Select: StoryObj<WorldMapProps> = {
  args: USERS_SHOWN,
  render: (args) => <Choosing {...args} />,
  play: inEnglish(async ({ canvas }) => {
    const inJapan = canvas.getByRole('option', { name: 'Japan: 12,900' });
    await expect(inJapan).toHaveAttribute('aria-selected', 'true');
    inJapan.focus();
    await userEvent.keyboard('{ArrowRight}{Enter}');
    await expect(inJapan).toHaveAttribute('aria-selected', 'false');
    await expect(canvas.getByRole('option', { selected: true })).toHaveFocus();
  }),
};

/**
 * With `zoom`, the buttons, the wheel with Ctrl or ⌘, a drag and two fingers zoom and move the map.
 * On the whole map one finger scrolls the page; once the map is zoomed in, one finger moves it.
 */
export const Zoom: StoryObj<WorldMapProps> = {
  args: { ...USERS_SHOWN, zoom: true },
  play: inEnglish(async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Zoom in' }));
    await expect(canvas.getByRole('button', { name: 'Show all' })).toBeVisible();
  }),
};

/** `focus` with the name of a part of the world puts that part in the frame. */
export const PartOfTheWorld: StoryObj<WorldMapProps> = {
  args: {
    label: 'Rollout in Europe',
    data: EUROPE,
    category: 'stage',
    categories: STAGES,
    categoryLabel: 'Stage',
    focus: 'europe',
  },
};

/** `focus` with codes frames those countries, and `only` draws nothing else. */
export const SomeCountries: StoryObj<WorldMapProps> = {
  args: {
    label: 'Rollout in the Benelux and around',
    data: EUROPE,
    category: 'stage',
    categories: STAGES,
    categoryLabel: 'Stage',
    focus: ['FR', 'DE', 'NL', 'BE', 'LU'],
    fit: 'main',
    only: true,
    map: detailed,
  },
};

/**
 * One country alone. The light map is coarse at this size, so the story takes the detailed one
 * (`@soroe/maps/detailed`), which an app loads only where it wants it.
 */
export const OneCountry: StoryObj<WorldMapProps> = {
  args: {
    label: 'Japan',
    data: [],
    focus: 'JP',
    only: true,
    map: detailed,
    aspect: 4 / 3,
  },
};

/**
 * `center` says which meridian is in the middle, here 150° east, as on maps made in Japan. The map is
 * cut open on the other side of the globe, and what lies across the usual edge (Russia, Fiji) is whole.
 */
export const AroundThePacific: StoryObj<WorldMapProps> = {
  args: { ...USERS_SHOWN, center: 150 },
};

/**
 * A country too small to see has a dot (Malta, Singapore and Fiji here). `markers="all"` puts one on
 * every small country, `none` on none.
 */
export const SmallCountries: StoryObj<WorldMapProps> = {
  args: {
    ...USERS_SHOWN,
    focus: { west: -15, south: 25, east: 45, north: 62 },
    markers: 'all',
    zoom: true,
  },
};

/** `projection` lays the globe flat in another way: here Mercator, as on web maps. */
export const Mercator: StoryObj<WorldMapProps> = {
  args: { ...USERS_SHOWN, projection: 'mercator' },
};

/**
 * The 47 prefectures of Japan, with `japan` of `@soroe/maps/japan` as the `map`. A prefecture is named
 * by its ISO 3166-2 code (`JP-13`), and all of Japan is in the frame without a `focus`.
 */
export const Prefectures: StoryObj<WorldMapProps> = {
  args: {
    label: 'Shops by prefecture',
    data: SHOPS,
    country: 'prefecture',
    value: 'shops',
    valueLabel: 'Shops',
    map: japan,
    zoom: true,
  },
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('img', { name: 'Tokyo: 96' })).toBeVisible();
    await expect(canvas.getByRole('img', { name: 'Okinawa: 12' })).toBeVisible();
    const table = canvas.getByRole('table', { hidden: true });
    await expect(table.querySelector('th')).toHaveTextContent('Prefecture');
  }),
};

/**
 * On the map of Japan, `focus` also takes the name of a region: `hokkaido`, `tohoku`, `kanto`, `chubu`,
 * `kinki`, `chugoku`, `shikoku` or `kyushu`.
 */
export const RegionOfJapan: StoryObj<WorldMapProps> = {
  args: {
    label: 'Teams around Osaka',
    data: KINKI,
    country: 'prefecture',
    category: 'team',
    categories: TEAMS,
    categoryLabel: 'Team in charge',
    map: japan,
    focus: 'kinki',
    only: true,
    patterns: true,
  },
};

/** Colored by the customers of a shop, on the map of one country. */
const CUSTOMERS = {
  label: 'Customers by state',
  country: 'state',
  value: 'customers',
  valueLabel: 'Customers',
  zoom: true,
};

/**
 * The 50 states and the District of Columbia, with `unitedStates` of `@soroe/maps/united-states`. Alaska
 * and Hawaii are in frames of their own, and Alaska is drawn smaller than the rest.
 */
export const UnitedStates: StoryObj<WorldMapProps> = {
  args: {
    ...CUSTOMERS,
    map: unitedStates,
    data: US_CUSTOMERS,
    steps: [0, 250, 500, 1000, 2000, 4000],
  },
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('img', { name: 'California: 3,900' })).toBeVisible();
    await expect(canvas.getByRole('img', { name: 'Alaska: 70' })).toBeVisible();
    const table = canvas.getByRole('table', { hidden: true });
    await expect(table.querySelector('th')).toHaveTextContent('State');
  }),
};

/**
 * The provinces of the mainland of China, Hong Kong and Macau, with `china` of `@soroe/maps/china`.
 * `chinaWithTaiwan`, from the same import, has Taiwan too.
 */
export const China: StoryObj<WorldMapProps> = {
  args: { ...CUSTOMERS, map: china, data: CHINA_CUSTOMERS, tone: 2 },
};

/**
 * Scotland, Wales, Northern Ireland and the nine regions of England, with `unitedKingdom` of
 * `@soroe/maps/united-kingdom`. They are named by the codes of the Office for National Statistics.
 */
export const UnitedKingdom: StoryObj<WorldMapProps> = {
  args: { ...CUSTOMERS, map: unitedKingdom, data: UK_CUSTOMERS },
};

/**
 * The 18 regions, with `france` of `@soroe/maps/france`. The five overseas are in frames of their own,
 * each at a scale of its own.
 */
export const France: StoryObj<WorldMapProps> = {
  args: { ...CUSTOMERS, map: france, data: FRANCE_CUSTOMERS, tone: 3 },
};

/** The 16 states, with `germany` of `@soroe/maps/germany`. On a page in German they have their German names. */
export const Germany: StoryObj<WorldMapProps> = {
  args: { ...CUSTOMERS, map: germany, data: GERMANY_CUSTOMERS },
};

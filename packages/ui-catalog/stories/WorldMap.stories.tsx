/** @jsxImportSource #jsx */
import { detailed } from '@soroe/maps/detailed';
import { japan } from '@soroe/maps/japan';
import { withNorthernTerritories, WorldMap, type WorldMapProps } from '@soroe/maps/preact';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, userEvent } from '@soroe/soroe/test';

import { useState } from '#jsx';

import { inEnglish } from './language';
import {
  AROUND_HOKKAIDO,
  CAPTIONED,
  EUROPE,
  KINKI_SHOWN,
  OFFICES,
  PLANS,
  PROJECTIONS,
  SHOPS_SHOWN,
  SIDE_BY_SIDE,
  STAGES,
  USERS,
} from './mapData';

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

/** Made once, outside of what is drawn, so that the outlines are not laid flat again each time. */
const AS_IN_JAPAN = withNorthernTerritories(detailed);

/**
 * `projection` says how the globe is laid flat. No flat map keeps everything: `equal-earth` and
 * `mollweide` keep the areas, `mercator` the angles, and `winkel-tripel` is a little off in all.
 * `orthographic` and `azimuthal-equidistant` are round, around the place in `center`.
 */
export const Projections: StoryObj<WorldMapProps> = {
  args: { ...USERS_SHOWN, legend: false, table: false, aspect: 1.9, zoom: true },
  render: (args) => (
    <div style={SIDE_BY_SIDE}>
      {PROJECTIONS.map((projection) => (
        <div key={projection} style={CAPTIONED}>
          <WorldMap {...args} label={projection} projection={projection} />
          <code>{projection}</code>
        </div>
      ))}
    </div>
  ),
};

/** `projection` lays the globe flat in another way: here Mercator, as on web maps. */
export const Mercator: StoryObj<WorldMapProps> = {
  args: { ...USERS_SHOWN, projection: 'mercator' },
};

/**
 * The globe as it is seen from outside, with `center` in its middle. With `zoom`, a drag of the mouse or
 * a finger turns it, a click turns it to that place, and two fingers or the buttons zoom. The countries
 * behind the globe are in the table.
 */
export const Globe: StoryObj<WorldMapProps> = {
  args: { ...USERS_SHOWN, projection: 'orthographic', center: [140, 20], zoom: true },
  render: (args) => (
    <div style={{ maxWidth: 480 }}>
      <WorldMap {...args} />
    </div>
  ),
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('img', { name: 'Japan: 12,900' })).toBeVisible();
    // Brazil is behind the globe
    await expect(canvas.queryByRole('img', { name: 'Brazil: 5,200' })).toBeNull();
  }),
};

/**
 * With `azimuthal-equidistant`, every place is as far from the middle, and in the direction, that it is
 * on the globe: here from Tokyo. The far side of the globe is stretched along the rim.
 */
export const FromOnePlace: StoryObj<WorldMapProps> = {
  args: {
    ...USERS_SHOWN,
    projection: 'azimuthal-equidistant',
    center: [139.7, 35.7],
    zoom: true,
    turn: false,
  },
  render: (args) => (
    <div style={{ maxWidth: 560 }}>
      <WorldMap {...args} />
    </div>
  ),
};

/**
 * The maps draw borders by who controls an area. For an app that draws Etorofu, Kunashiri, Shikotan
 * and the Habomai islands as part of Japan, `withNorthernTerritories` makes that map from either of the two:
 * on the left `detailed` as it is, on the right the map it makes.
 */
export const NorthernTerritories: StoryObj<WorldMapProps> = {
  args: AROUND_HOKKAIDO,
  render: (args) => (
    <div style={SIDE_BY_SIDE}>
      <div style={CAPTIONED}>
        <WorldMap {...args} label="detailed" map={detailed} />
        <code>detailed</code>
      </div>
      <div style={CAPTIONED}>
        <WorldMap {...args} label="withNorthernTerritories(detailed)" map={AS_IN_JAPAN} />
        <code>withNorthernTerritories(detailed)</code>
      </div>
    </div>
  ),
};

/**
 * The 47 prefectures of Japan, with `japan` of `@soroe/maps/japan` as the `map`. A prefecture is named
 * by its ISO 3166-2 code (`JP-13`), and all of Japan is in the frame without a `focus`.
 */
export const Prefectures: StoryObj<WorldMapProps> = {
  args: { ...SHOPS_SHOWN, map: japan, zoom: true },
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
  args: { ...KINKI_SHOWN, map: japan, focus: 'kinki', only: true, patterns: true },
};

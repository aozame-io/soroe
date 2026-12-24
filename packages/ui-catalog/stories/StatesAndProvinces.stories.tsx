/** @jsxImportSource #jsx */
import { china } from '@soroe/maps/china';
import { france } from '@soroe/maps/france';
import { germany } from '@soroe/maps/germany';
import { WorldMap, type WorldMapProps } from '@soroe/maps/preact';
import { unitedKingdom } from '@soroe/maps/united-kingdom';
import { unitedStates } from '@soroe/maps/united-states';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';

import {
  CHINA_CUSTOMERS,
  FRANCE_CUSTOMERS,
  GERMANY_CUSTOMERS,
  UK_CUSTOMERS,
  US_CUSTOMERS,
} from './countryData';
import { inEnglish } from './language';

/**
 * The states, provinces or regions of one country, drawn by `WorldMap` with the outlines of that
 * country as its `map`.
 *
 * - Each country is an import of its own, so an app loads only those it shows
 * - The parts are named by their ISO 3166-2 code (`US-CA`), and those of the United Kingdom by the
 *   code of its Office for National Statistics
 * - Areas keep their size, and parts that lie far away are in frames of their own
 * - The outlines are Natural Earth's (public domain), with fewer corners
 */
const meta: Meta<WorldMapProps> = {
  title: 'Maps/States and provinces',
  component: WorldMap,
  args: {
    label: 'Customers by state',
    country: 'state',
    value: 'customers',
    valueLabel: 'Customers',
    zoom: true,
  },
};
export default meta;

/**
 * The 50 states and the District of Columbia, with `unitedStates` of `@soroe/maps/united-states`. Alaska
 * and Hawaii are in frames of their own, and Alaska is drawn smaller than the rest.
 */
export const UnitedStates: StoryObj<WorldMapProps> = {
  args: {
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
  args: { map: china, data: CHINA_CUSTOMERS, tone: 2 },
};

/**
 * Scotland, Wales, Northern Ireland and the nine regions of England, with `unitedKingdom` of
 * `@soroe/maps/united-kingdom`. They are named by the codes of the Office for National Statistics.
 */
export const UnitedKingdom: StoryObj<WorldMapProps> = {
  args: { map: unitedKingdom, data: UK_CUSTOMERS },
};

/**
 * The 18 regions, with `france` of `@soroe/maps/france`. The five overseas are in frames of their own,
 * each at a scale of its own.
 */
export const France: StoryObj<WorldMapProps> = {
  args: { map: france, data: FRANCE_CUSTOMERS, tone: 3 },
};

/** The 16 states, with `germany` of `@soroe/maps/germany`. On a page in German they have their German names. */
export const Germany: StoryObj<WorldMapProps> = {
  args: { map: germany, data: GERMANY_CUSTOMERS },
};

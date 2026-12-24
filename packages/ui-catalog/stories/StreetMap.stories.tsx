/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import { StreetMap, type MapEngine, type StreetMapProps } from '@soroe/street-map/preact';
import { Button, LocationButton, Stack } from '@soroe/ui/preact';
import worker from 'maplibre-gl/dist/maplibre-gl-worker.mjs' with { type: 'file' };

import { inEnglish } from './language';
import { at, DARK_TOWN, SHOPS, TOWN } from './sampleTown';

/** MapLibre is loaded and started first, which takes a busy computer more than the second one waits by default. */
const SOON = { timeout: 10_000 };

/** An engine that never answers: the map stays on its way. */
const WAITING: MapEngine = {
  open: () => ({
    promise: new Promise(() => {
      // Nothing ever calls back
    }),
    cancel: () => undefined,
  }),
};

/**
 * A map to move and to zoom into, down to the streets, with your places on it.
 *
 * - It comes from `@soroe/street-map`, a package of its own beside `@soroe/ui`. MapLibre draws the map: the
 *   app installs `maplibre-gl` with it, and it is loaded when the first map appears
 * - `map` says where the map comes from. Nothing is loaded from anywhere you do not name. The town here is
 *   made up and is inside this page
 * - Whom the map is from is always written in its corner. When nobody is named, it says OpenStreetMap
 * - Tab stops once at the pins, the arrow keys go from pin to pin, and all of them are in a list too, so
 *   nobody has to see the map to find a place
 * - For a world whose countries have colors, take `WorldMap` of `@soroe/maps`
 */
const meta: Meta<StreetMapProps> = {
  title: 'Maps/StreetMap',
  component: StreetMap,
  args: { label: 'Shops in the town', map: TOWN, darkMap: DARK_TOWN, pins: SHOPS, worker },
  argTypes: {
    map: { control: false },
    darkMap: { control: false },
    engine: { control: false },
    actions: { control: false },
    list: { control: 'select', options: [true, false, 'open'] },
  },
};
export default meta;

type Story = StoryObj<StreetMapProps>;

export const Default: Story = {
  play: inEnglish(async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Bakery' })).toBeVisible(), SOON);
    await expect(canvas.getByRole('region', { name: 'Shops in the town' })).toBeVisible();
    await expect(canvas.getByRole('list', { name: 'Map data from' })).toBeVisible();
  }),
};

/** A press on a pin opens a bubble. `details` draws what is in it: here some words and a button. */
export const Details: Story = {
  args: {
    selected: 'cafe',
    details: ({ text }) => (
      <Stack gap="s">
        <span>{text}</span>
        <Button>Reserve a table</Button>
      </Stack>
    ),
  },
  play: inEnglish(async ({ canvas }) => {
    const bubble = await canvas.findByRole('dialog', { name: 'Cafe by the park' }, SOON);
    await expect(bubble).toHaveTextContent('Dogs are welcome');
  }),
};

/** Two thousand pins. Those that lie close together are one with their number, and a press goes nearer. */
export const ManyPins: Story = {
  args: {
    pins: Array.from({ length: 2000 }, (_, index) => ({
      id: `${index}`,
      title: `Place ${index + 1}`,
      // Along a spiral, closer together in the middle
      ...at(Math.sin(index) * index * 0.9, Math.cos(index) * index * 0.9),
    })),
  },
};

/** The button at the top opens the list of the pins; `list="open"` shows it from the start. It leads to the pins. */
export const ListOfPlaces: Story = {
  args: { list: 'open' },
  play: inEnglish(async ({ canvas, userEvent }) => {
    const list = await canvas.findByRole('group', { name: 'List of places' }, SOON);
    const rows = [...list.querySelectorAll('li button')];
    await expect(rows).toHaveLength(SHOPS.length);
    await userEvent.click(rows[2] ?? list);
    await waitFor(
      () => expect(canvas.getByRole('dialog', { name: 'Library' })).toBeVisible(),
      SOON,
    );
  }),
};

/**
 * `location` marks where the person is, with a circle as wide as it may be wrong, and the list says how far
 * each place is. The map does not ask the browser for it: the app does, when the person wants it.
 */
export const WhereYouAre: Story = {
  args: { location: { ...at(150, -140), accuracy: 60 }, list: 'open' },
};

/**
 * `LocationButton` in `actions` asks the browser where the person is, and says it over the map when there is no
 * answer. Here the answer is always no.
 */
export const Refused: Story = {
  args: {
    // Further north, so that no pin is half under the words
    center: at(0, 180),
    zoom: 15,
    actions: (
      <LocationButton
        source={() => Promise.reject(new DOMException('No', 'NotAllowedError'))}
        onLocate={() => undefined}
      />
    ),
  },
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Use current location' }));
    await expect(await canvas.findByRole('alert')).toBeVisible();
  }),
};

/**
 * With `polite`, the wheel and one finger move the page around the map. For a map in the middle of a long
 * page, where somebody who only wants to read on would get stuck.
 */
export const InALongPage: Story = { args: { polite: true } };

/** While the map is on its way. Nothing is said in the first 0.3 seconds: a map that is there at once does not flash. */
export const Loading: Story = { args: { engine: WAITING } };

const NOWHERE = { style: 'no-such-style.json' };

/** The map could not be loaded. The places are still there to read. */
export const Failure: Story = {
  // The dark one too: else the map of the dark theme would be there
  args: { map: NOWHERE, darkMap: NOWHERE },
  play: inEnglish(async ({ canvas }) => {
    await waitFor(
      () => expect(canvas.getByRole('button', { name: 'Try again' })).toBeVisible(),
      SOON,
    );
    await expect(canvas.getByRole('button', { name: 'Bakery' })).toBeVisible();
  }),
};

/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import { PlaceField, type PlaceFieldProps } from '@soroe/street-map/preact';
import { Button, Stack } from '@soroe/ui/preact';
import worker from 'maplibre-gl/dist/maplibre-gl-worker.mjs' with { type: 'file' };

import { inEnglish, translated } from './language';
import { at, DARK_TOWN, SHOPS, TOWN } from './sampleTown';

/** MapLibre is loaded and started first, which takes a busy computer more than the second one waits by default. */
const SOON = { timeout: 10_000 };

/** What an address service would answer. An app asks one that it has an agreement with. */
const search: PlaceFieldProps['search'] = async (query) => {
  await new Promise((resolve) => {
    setTimeout(resolve, 300);
  });
  return SHOPS.map(({ title, latitude, longitude }) => ({
    title: translated(title),
    latitude,
    longitude,
  })).filter(({ title }) => title.toLowerCase().includes(query.toLowerCase()));
};

/**
 * Asks where: a press on the map puts the pin there.
 *
 * - The place can be written as latitude and longitude too, so nobody has to see the map or to use a
 *   pointer. With the keyboard, the arrow keys move the map and Enter puts the pin in its middle
 * - `search` adds a field for an address or a name. The app finds the places: this package knows no
 *   addresses and asks no service
 * - `onChange` gives the place, or `null` when it was taken away. With a `name` it is sent with a form
 * - It comes from `@soroe/street-map`, as `StreetMap` does, and takes the same `map`
 */
const meta: Meta<PlaceFieldProps> = {
  title: 'Maps/PlaceField',
  component: PlaceField,
  args: {
    label: 'Meeting point',
    map: TOWN,
    darkMap: DARK_TOWN,
    center: at(0, 0),
    zoom: 15,
    worker,
  },
  argTypes: {
    map: { control: false },
    darkMap: { control: false },
    engine: { control: false },
    actions: { control: false },
  },
};
export default meta;

type Story = StoryObj<PlaceFieldProps>;

export const Default: Story = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    const numbers = canvas.getByRole('textbox', { name: 'Latitude and longitude' });
    await userEvent.type(numbers, '30.001, 160.001{Enter}');
    await waitFor(
      () => expect(canvas.getByRole('button', { name: 'Chosen place' })).toBeVisible(),
      SOON,
    );
  }),
};

/** With `search`, people find the place by its address or its name. Try "library". It asks on Enter or the button, not at every letter. */
export const Search: Story = {
  args: { search },
  play: inEnglish(async ({ canvas, userEvent }) => {
    const field = canvas.getByRole('searchbox', { name: 'Address or name of the place' });
    await userEvent.type(field, 'library{Enter}');
    await userEvent.click(await canvas.findByRole('button', { name: 'Library' }, SOON));
    await waitFor(
      () => expect(canvas.getByRole('button', { name: 'Chosen place' })).toBeVisible(),
      SOON,
    );
  }),
};

/** In a form, with a place to start from, and an error of the app below the field. */
export const InAForm: Story = {
  args: {
    label: 'Delivery address',
    // The map opens at the chosen place
    center: undefined,
    zoom: undefined,
    name: 'place',
    defaultValue: at(-420, 380),
    error: 'We do not deliver there. Choose a place south of the park.',
  },
  render: (args) => (
    <form onSubmit={(event: { preventDefault: () => void }) => event.preventDefault()}>
      <Stack gap="m">
        <PlaceField {...args} />
        <Button tone="primary" type="submit">
          Order
        </Button>
      </Stack>
    </form>
  ),
};

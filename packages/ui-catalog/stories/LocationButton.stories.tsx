/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import { LocationButton, type CurrentLocation, type LocationButtonProps } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

/** Tokyo Station, in place of where the reader is. */
const standIn = (): Promise<CurrentLocation> =>
  Promise.resolve({
    latitude: 35.6812,
    longitude: 139.7671,
    accuracy: 20,
    altitude: undefined,
    time: Date.UTC(2026, 11, 24),
  });

/**
 * Asks for the location of the device: to find shops nearby, or to fill in an address.
 *
 * - The browser asks the person only after a press, never when the page opens
 * - `onLocate` hands the location to the app: `latitude`, `longitude`, and the `accuracy` in meters.
 *   Nothing is sent anywhere
 * - When there is no location, the reason shows with what to do next. Always leave another way, such
 *   as a field for the address
 *
 * The stories do not ask where you are: a stand-in answers with Tokyo Station.
 */
const meta: Meta<LocationButtonProps> = {
  title: 'Components/LocationButton',
  component: LocationButton,
  args: { source: standIn },
  argTypes: {
    onLocate: { control: false },
    onError: { control: false },
    errors: { control: false },
    source: { control: false },
  },
};
export default meta;

function Shown(props: LocationButtonProps) {
  const [found, setFound] = useState<CurrentLocation | undefined>(undefined);
  return (
    <div>
      <LocationButton {...props} onLocate={setFound} />
      <p>{found === undefined ? null : `${String(found.latitude)}, ${String(found.longitude)}`}</p>
    </div>
  );
}

export const Default: StoryObj<LocationButtonProps> = {
  render: (args) => <Shown {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Use current location' }));
    await expect(await canvas.findByText('35.6812, 139.7671')).toBeVisible();
    await expect(canvas.getByRole('status')).toHaveTextContent('Location found');
  }),
};

/** The person said no. The reason is an alert, with what to do next. Other words go in `errors`. */
export const Refused: StoryObj<LocationButtonProps> = {
  args: { source: () => Promise.reject(new DOMException('No', 'NotAllowedError')) },
  render: (args) => <Shown {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Use current location' }));
    await expect(await canvas.findByRole('alert')).toHaveTextContent(
      'The location is not allowed.',
    );
    await expect(canvas.getByRole('button', { name: 'Use current location' })).toBeEnabled();
  }),
};

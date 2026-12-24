/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import { PhotoCamera, type PhotoCameraProps } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';
import { landscapeCamera, refusedCamera } from './standInCamera';

/**
 * Takes a photo with the camera of the device: a receipt, a parcel, a meter.
 *
 * - The browser asks for the camera after a press, the first time
 * - The person looks at the photo, then uses it or takes it again. With `continuous` each photo is
 *   handed over at once, and the camera stays on
 * - `onPhoto` hands the photo to the app: the `blob`, its `width` and `height`. Nothing is sent anywhere
 * - The buttons for the light and for the other camera show only where the device has them
 * - When there is no camera, the reason shows with what to do next. Always leave another way, such
 *   as a file to choose
 *
 * The stories do not use your camera: a drawing stands in for it.
 */
const meta: Meta<PhotoCameraProps> = {
  title: 'Components/PhotoCamera',
  component: PhotoCamera,
  args: { label: 'Receipt', source: landscapeCamera },
  argTypes: {
    onPhoto: { control: false },
    onError: { control: false },
    errors: { control: false },
    source: { control: false },
  },
};
export default meta;

/** Chrome writes the file of a photo when it has nothing else to do, or after a second. */
const SOON = { timeout: 10_000 };

function Taken(props: PhotoCameraProps) {
  const [told, setTold] = useState('');
  return (
    <div>
      <PhotoCamera
        {...props}
        onPhoto={({ blob, width, height }) =>
          setTold(`${String(width)} × ${String(height)}, ${blob.type}`)
        }
      />
      <p>{told}</p>
    </div>
  );
}

export const Default: StoryObj<PhotoCameraProps> = {
  render: (args) => <Taken {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Use the camera' }));
    const take = await canvas.findByRole('button', { name: 'Take a photo' });
    await waitFor(() => expect(take).toHaveFocus());
    await userEvent.click(take);
    const use = await canvas.findByRole('button', { name: 'Use this photo' }, SOON);
    await expect(canvas.getByRole('img', { name: 'Receipt: Photo taken' })).toBeVisible();
    await userEvent.click(use);
    await expect(await canvas.findByText('640 × 480, image/jpeg')).toBeVisible();
    await expect(await canvas.findByRole('button', { name: 'Use the camera' })).toBeVisible();
  }),
};

/** It starts by itself with `autoStart`: for a dialog that a press on a button opened. */
export const Started: StoryObj<PhotoCameraProps> = {
  args: { autoStart: true },
  render: (args) => <Taken {...args} />,
  play: inEnglish(async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: 'Take a photo' })).toBeVisible();
  }),
};

/** The person said no. The reason is an alert, with what to do next. Other words go in `errors`. */
export const Refused: StoryObj<PhotoCameraProps> = {
  args: { source: refusedCamera },
  render: (args) => <Taken {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Use the camera' }));
    await expect(await canvas.findByRole('alert')).toHaveTextContent('The camera is not allowed.');
  }),
};

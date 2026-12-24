/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, waitFor } from '@soroe/soroe/test';
import { AvatarUpload, type AvatarUploadProps } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';
import { PORTRAIT } from './pictures';
import { WRITTEN } from './pictureWait';

/** As a server that takes a moment. */
const later = (): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, 600);
  });

/** A small picture as a file, made here: what a person would choose from their device. */
async function photo(): Promise<File> {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 240;
  const context = canvas.getContext('2d');
  if (context !== null) {
    context.fillStyle = 'teal';
    context.fillRect(0, 0, 320, 240);
    context.fillStyle = 'gold';
    context.fillRect(110, 70, 100, 100);
  }
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, 'image/png');
  });
  return new File(blob === null ? [] : [blob], 'me.png', { type: 'image/png' });
}

/**
 * Sets the picture of a person or a team.
 *
 * - Choose a file, drop it on the picture, paste it, or take a photo. Then move, zoom and turn it
 *   in the frame and save
 * - `onSave` gets the new picture as a `Blob`: small, in the size and format asked for, without the
 *   place and the time a photo carries. The app sends it where it keeps pictures. The file that
 *   was chosen stays in the browser
 * - While the promise of `onSave` is not settled the button turns. When it rejects, the person is
 *   told and can press again
 * - Check on the server too: what arrives there is whatever a client sends
 */
const meta: Meta<AvatarUploadProps> = {
  title: 'Components/AvatarUpload',
  component: AvatarUpload,
  args: {
    name: 'Aiko Tanaka',
    src: PORTRAIT,
    hint: 'PNG, JPEG or WebP',
    onSave: fn(later),
    onRemove: fn(later),
  },
  argTypes: { src: { control: false }, type: { control: false } },
};
export default meta;

export const Default: StoryObj<AvatarUploadProps> = {
  play: inEnglish(async ({ canvas, canvasElement, userEvent, args }) => {
    const input = canvasElement.querySelector<HTMLInputElement>('input[type=file]');
    if (input === null) throw new Error('no file input');
    await userEvent.upload(input, await photo());
    const dialog = canvas.getByRole('dialog', { name: 'Adjust the picture' });
    await waitFor(() => expect(dialog).toBeVisible());
    const save = canvas.getByRole('button', { name: 'Save' });
    await waitFor(() => expect(save).toBeEnabled());
    await userEvent.click(canvas.getByRole('button', { name: 'Zoom in' }));
    await userEvent.click(save);
    await waitFor(() => expect(args.onSave).toHaveBeenCalledTimes(1), WRITTEN);
    await waitFor(() => expect(dialog).not.toBeVisible());
    await waitFor(
      () => expect(canvas.getByRole('status')).toHaveTextContent('Picture saved'),
      WRITTEN,
    );
  }),
};

/** Without a picture, the first letters of the name show, and there is nothing to remove. */
export const Empty: StoryObj<AvatarUploadProps> = {
  render: (args) => <AvatarUpload name={args.name} onSave={args.onSave} hint={args.hint} />,
};

/** `square` for a team, a project or a company. The corners stay round. */
export const Square: StoryObj<AvatarUploadProps> = {
  args: { name: 'Soroe Coffee', square: true },
};

/** `camera` adds a button that takes a photo, on a device that has a camera. */
export const Camera: StoryObj<AvatarUploadProps> = {
  args: { camera: true },
};

function Flaky(props: AvatarUploadProps) {
  const [tries, setTries] = useState(0);
  return (
    <AvatarUpload
      {...props}
      onSave={async () => {
        setTries(tries + 1);
        await later();
        if (tries === 0) throw new Error('The server did not answer');
      }}
    />
  );
}

/** The first try fails here. The dialog stays open with the picture as it was set, and `Save` tries again. */
export const SaveFails: StoryObj<AvatarUploadProps> = {
  render: (args) => <Flaky {...args} />,
  play: inEnglish(async ({ canvas, canvasElement, userEvent }) => {
    const input = canvasElement.querySelector<HTMLInputElement>('input[type=file]');
    if (input === null) throw new Error('no file input');
    await userEvent.upload(input, await photo());
    const save = canvas.getByRole('button', { name: 'Save' });
    await waitFor(() => expect(save).toBeEnabled());
    await userEvent.click(save);
    await waitFor(
      () => expect(canvas.getByRole('alert')).toHaveTextContent('could not be saved'),
      WRITTEN,
    );
    await userEvent.click(save);
    await waitFor(
      () => expect(canvas.getByRole('status')).toHaveTextContent('Picture saved'),
      WRITTEN,
    );
  }),
};

/** A file that is too large, or no picture, is said beside the buttons. */
export const Refused: StoryObj<AvatarUploadProps> = {
  args: { maxFileSize: 100 },
  play: inEnglish(async ({ canvas, canvasElement, userEvent }) => {
    const input = canvasElement.querySelector<HTMLInputElement>('input[type=file]');
    if (input === null) throw new Error('no file input');
    await userEvent.upload(input, await photo());
    await waitFor(() => expect(canvas.getByRole('alert')).toHaveTextContent('larger than'));
  }),
};

/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import {
  Button,
  FileField,
  Image,
  ImageCrop,
  type ImageCropProps,
  Stack,
  useImageCrop,
} from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';
import { HILLS, MISSING, PORTRAIT } from './pictures';
import { WRITTEN } from './pictureWait';

type Props = Omit<ImageCropProps, 'crop'> & {
  /** A file, or an address: what `useImageCrop` reads. */
  src: string;
  /** Width by height of the frame. */
  ratio: number;
};

function Cropper({ src, ratio, ...props }: Props) {
  const crop = useImageCrop(src, { ratio });
  return <ImageCrop {...props} crop={crop} />;
}

/**
 * A picture behind a frame, to choose the part of it that is kept.
 *
 * - `useImageCrop` reads the file in the browser and makes a large photo smaller first. `ImageCrop`
 *   shows it; `controls.toBlob()` gives the part in the frame as a new file
 * - A finger or the mouse moves the picture, two fingers or the wheel make it larger, two fingers
 *   turn it. The buttons and sliders do all of that too, for the keyboard and for those who do not drag
 * - The new file has only pixels: not the place and the time that a photo carries
 * - For the picture of a person or a team, `AvatarUpload` has all the steps
 */
const meta: Meta<Props> = {
  title: 'Components/ImageCrop',
  component: ImageCrop,
  render: (args) => <Cropper {...args} />,
  args: { src: HILLS, ratio: 1, label: 'Cover picture' },
  argTypes: {
    src: { control: false },
    crop: { control: false },
    ratios: { control: false },
  },
};
export default meta;

export const Default: StoryObj<Props> = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    const zoom = canvas.getByRole('slider', { name: 'Zoom' });
    await waitFor(() => expect(zoom).toBeEnabled());
    await userEvent.click(canvas.getByRole('button', { name: 'Zoom in' }));
    await expect(zoom).toHaveValue('125');
    await userEvent.click(canvas.getByRole('button', { name: 'Turn right' }));
    await expect(canvas.getByRole('status')).toHaveTextContent('125%, 90°');
    await userEvent.click(canvas.getByRole('button', { name: 'Reset' }));
    await expect(zoom).toHaveValue('100');
    await userEvent.click(canvas.getByRole('button', { name: 'Undo' }));
    await expect(zoom).toHaveValue('125');
  }),
};

/** `round` shows the circle that an `Avatar` shows of it. The file is still a square. */
export const Round: StoryObj<Props> = {
  args: { src: PORTRAIT, round: true, label: 'Profile picture' },
};

/** With `ratios` the person chooses the shape of the frame. */
export const Ratios: StoryObj<Props> = {
  args: {
    ratio: 16 / 9,
    ratios: [
      { title: '16:9', ratio: 16 / 9 },
      { title: '4:3', ratio: 4 / 3 },
      { title: 'Square', ratio: 1 },
      { title: '3:4', ratio: 3 / 4 },
    ],
  },
  play: inEnglish(async ({ canvas, userEvent }) => {
    await waitFor(() => expect(canvas.getByRole('slider', { name: 'Zoom' })).toBeEnabled());
    await userEvent.click(canvas.getByRole('radio', { name: 'Square' }));
    await expect(canvas.getByRole('radio', { name: 'Square' })).toBeChecked();
  }),
};

function Saving(props: Props) {
  const crop = useImageCrop(props.src, { ratio: props.ratio });
  const [made, setMade] = useState<{ address: string; text: string } | undefined>(undefined);
  const save = async (): Promise<void> => {
    const file = await crop.controls.toBlob({ width: 320, type: ['image/webp', 'image/jpeg'] });
    setMade({
      address: URL.createObjectURL(file),
      text: `${file.type}, ${String(Math.round(file.size / 1000))} kB`,
    });
  };
  return (
    <Stack gap="l">
      <ImageCrop crop={crop} label={props.label} />
      <Button tone="primary" disabled={crop.state.status !== 'ready'} onClick={() => void save()}>
        Save
      </Button>
      {made === undefined ? null : (
        <div style={{ maxWidth: '160px' }}>
          <Image
            src={made.address}
            alt="The part that was cut"
            caption={made.text}
            ratio={16 / 9}
          />
        </div>
      )}
    </Stack>
  );
}

/** `controls.toBlob()` gives the part in the frame: as wide as asked, in the first format the browser can write. */
export const Save: StoryObj<Props> = {
  args: { ratio: 16 / 9 },
  render: (args) => <Saving {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const save = canvas.getByRole('button', { name: 'Save' });
    await waitFor(() => expect(save).toBeEnabled());
    await userEvent.click(save);
    await waitFor(
      () => expect(canvas.getByRole('img', { name: 'The part that was cut' })).toBeVisible(),
      WRITTEN,
    );
  }),
};

function OwnFile(props: Props) {
  const [file, setFile] = useState<File | null>(null);
  const crop = useImageCrop(file, { ratio: props.ratio });
  return (
    <Stack gap="l">
      <FileField
        aria-label="Picture"
        accept="image/*"
        onChange={(e: { currentTarget: unknown }) => {
          const input = e.currentTarget instanceof HTMLInputElement ? e.currentTarget : null;
          setFile(input?.files?.[0] ?? null);
        }}
      />
      <ImageCrop crop={crop} label={props.label} />
    </Stack>
  );
}

/** With a file of your own. It stays in the browser. */
export const File: StoryObj<Props> = {
  render: (args) => <OwnFile {...args} />,
};

/** A file that is no picture, or a format the browser does not open, is said in the frame. An address can be tried again. */
export const Failed: StoryObj<Props> = {
  args: { src: MISSING },
  play: inEnglish(async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByRole('alert')).toHaveTextContent('could not be read'));
    await expect(canvas.getByRole('button', { name: 'Try again' })).toBeVisible();
  }),
};

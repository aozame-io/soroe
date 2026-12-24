/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import { Button, Image, type ImageProps, Stack } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';
import { CUP, HILLS, LIGHTHOUSE, MISSING, UNKNOWN_FORMAT } from './pictures';

/**
 * A picture.
 *
 * - `alt` has to be written: what the picture shows, in a few words. `''` only where the picture
 *   adds nothing to the text beside it
 * - Give a `ratio`, or the `width` and `height` of the file, so that the page does not jump when
 *   the picture arrives
 * - While it loads the box is gray, and when it cannot be loaded the `alt` stands there
 * - `zoom` shows it large on a press. Escape, the button or a press beside the picture closes
 */
const meta: Meta<ImageProps> = {
  title: 'Components/Image',
  component: Image,
  args: { src: HILLS, alt: 'Green hills under a pale sun', ratio: 16 / 9 },
  argTypes: {
    src: { control: false },
    zoomSrc: { control: false },
    fallback: { control: false },
    fit: { options: ['cover', 'contain'], control: 'inline-radio' },
    onRetry: { control: false },
  },
  decorators: [(Story) => <div style={{ maxWidth: '360px' }}>{Story()}</div>],
};
export default meta;

export const Default: StoryObj<ImageProps> = {};

/** With the `width` and `height` of the file, the picture has its own shape and nothing is cut. */
export const OwnShape: StoryObj<ImageProps> = {
  render: () => (
    <div style={{ maxWidth: '200px' }}>
      <Image src={CUP} alt="A cup of coffee from above" width={400} height={400} />
    </div>
  ),
};

/** `cover` fills the box and cuts the edges; `contain` shows all of the picture. */
export const Fit: StoryObj<ImageProps> = {
  render: () => (
    <Stack row>
      <div style={{ width: '160px' }}>
        <Image src={LIGHTHOUSE} alt="A lighthouse at night" ratio={1} />
      </div>
      <div style={{ width: '160px' }}>
        <Image src={LIGHTHOUSE} alt="A lighthouse at night" ratio={1} fit="contain" />
      </div>
    </Stack>
  ),
};

/** A `caption` is a line below the picture. It does not replace the `alt`. */
export const Caption: StoryObj<ImageProps> = {
  args: { caption: 'The hills behind the roastery, in May.' },
};

/** A press shows the picture as large as the window allows. */
export const Zoom: StoryObj<ImageProps> = {
  args: { zoom: true, caption: 'The hills behind the roastery, in May.' },
  play: inEnglish(async ({ canvas, userEvent }) => {
    const open = canvas.getByRole('button', { name: 'Green hills under a pale sun, Enlarge' });
    await userEvent.click(open);
    const dialog = canvas.getByRole('dialog', { name: 'Green hills under a pale sun' });
    await waitFor(() => expect(dialog).toBeVisible());
    await userEvent.click(canvas.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(dialog).not.toBeVisible());
    await waitFor(() => expect(open).toHaveFocus());
  }),
};

/**
 * When the picture cannot be loaded, the `alt` stands in its place. With `onRetry` there is a button
 * that tries again.
 */
export const Failed: StoryObj<ImageProps> = {
  args: { src: MISSING, onRetry: () => undefined },
  play: inEnglish(async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByText('Green hills under a pale sun')).toBeVisible());
  }),
};

/**
 * `decode` is the app's own decoder for a format the browser cannot show, as HEIC or TIFF. It is
 * asked only after the browser failed, and gives a file the browser can show.
 */
export const Decoded: StoryObj<ImageProps> = {
  args: { src: UNKNOWN_FORMAT, decode: () => Promise.resolve(HILLS) },
  play: async ({ canvas }) => {
    await waitFor(() =>
      expect(canvas.getByRole('img', { name: 'Green hills under a pale sun' })).toHaveAttribute(
        'src',
        HILLS,
      ),
    );
  },
};

function Retry(props: ImageProps) {
  const [tries, setTries] = useState(0);
  return (
    <Image
      {...props}
      src={tries === 0 ? MISSING : HILLS}
      fallback={
        <Stack gap="s" align="center">
          <span>The picture did not load.</span>
          <Button size="s" onClick={() => setTries(tries + 1)}>
            Try again
          </Button>
        </Stack>
      }
    />
  );
}

/** `fallback` puts something else there, such as a button that tries again. */
export const OwnFallback: StoryObj<ImageProps> = {
  render: (args) => <Retry {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Try again' }));
    await waitFor(() =>
      expect(canvas.getByRole('img', { name: 'Green hills under a pale sun' })).toBeVisible(),
    );
  }),
};

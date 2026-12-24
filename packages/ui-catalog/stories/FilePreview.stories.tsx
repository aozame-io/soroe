/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, waitFor } from '@soroe/soroe/test';
import { Button, FilePreview, Image, type FilePreviewProps } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { FIRST, type Stored } from './files/data';
import { textFiles } from './files/textFiles';
import { inEnglish } from './language';

type Props = FilePreviewProps<Stored>;

/** Three files: two pictures, and one that cannot be shown between them. */
const SOME = ['cup', 'logo', 'hills'].flatMap((id) => FIRST.filter((file) => file.id === id));

function Shown({ current, onCurrent, ...props }: Props) {
  const [id, setId] = useState(current);
  return (
    <>
      <Button onClick={() => setId(SOME[0]?.id)}>Open the first file</Button>
      <FilePreview
        {...props}
        current={id}
        onCurrent={(next) => {
          setId(next);
          onCurrent(next);
        }}
      />
    </>
  );
}

/**
 * A file over the whole window, with the way to the next one.
 *
 * - The buttons and the left and right arrow keys go through `items`. Folders are passed over. Escape
 *   closes it
 * - It draws the frame. What is in the file comes from your app, by its kind: an `Image`, a `Video`, a
 *   `PdfViewer`
 * - For a file that cannot be shown, return nothing: the sign of its kind and a few words stand there.
 *   Give a way to download it in `actions`
 * - `viewers` open the rest by the ends of their names. The preview fetches the file from its `source`,
 *   and says when it is on its way, did not come or is too large
 */
const meta: Meta<Props> = {
  title: 'Components/FilePreview',
  component: FilePreview,
  render: (args) => <Shown {...args} />,
  args: {
    items: SOME,
    onCurrent: fn(),
    children: ({ src, name }) => (src === undefined ? undefined : <Image src={src} alt={name} />),
    actions: () => <Button quiet>Download</Button>,
  },
  argTypes: {
    items: { control: false },
    children: { control: false },
    actions: { control: false },
  },
};
export default meta;

export const Default: StoryObj<Props> = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    const opener = canvas.getByRole('button', { name: 'Open the first file' });
    await userEvent.click(opener);
    await expect(await canvas.findByRole('dialog', { name: 'Coffee.jpg' })).toBeVisible();
    await userEvent.keyboard('{ArrowRight}');
    await expect(await canvas.findByRole('dialog', { name: 'Logo files.zip' })).toBeVisible();
    await expect(canvas.getByText('There is no preview for this file.')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(opener).toHaveFocus());
  }),
};

/** A viewer gets what is in the file, and fills the window below the name. */
export const Viewers: StoryObj<Props> = {
  args: {
    items: FIRST.filter(({ id }) => id === 'notes'),
    current: 'notes',
    viewers: [textFiles],
    source: () => new Blob(['The shelves come on Monday.\nWe open on March 6.']),
  },
  play: inEnglish(async ({ canvas }) => {
    await expect(await canvas.findByText(/We open on March 6/u)).toBeVisible();
  }),
};

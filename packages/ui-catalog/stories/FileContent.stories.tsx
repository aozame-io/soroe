/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import { FileContent, type FileContentProps } from '@soroe/ui/preact';

import { textFiles } from './files/textFiles';
import { inEnglish } from './language';

const NOTES = 'The shelves come on Monday.\nWe open on March 6.';

/**
 * What is in one file, in a page: beside its details, or in a message. For a file over the whole
 * window use `FilePreview`, which does the same with its `viewers`.
 *
 * - It fetches the file, and says when it is on its way, did not come or is too large
 * - `viewer` shows it. The packages with a viewer export one, and it takes a few lines to write your own
 */
const meta: Meta<FileContentProps> = {
  title: 'Components/FileContent',
  component: FileContent,
  args: {
    file: { id: 'notes', name: 'Meeting notes.md' },
    source: new Blob([NOTES]),
    viewer: textFiles,
  },
  argTypes: { file: { control: false }, source: { control: false }, viewer: { control: false } },
};
export default meta;

export const Default: StoryObj<FileContentProps> = {
  play: inEnglish(async ({ canvas }) => {
    await expect(await canvas.findByText(/We open on March 6/u)).toBeVisible();
  }),
};

/** The file did not come. The button fetches it again: here the second try goes well. */
export const Failure: StoryObj<FileContentProps> = {
  render: (args) => {
    let tries = 0;
    const source = (): Promise<Response> => {
      tries += 1;
      return Promise.resolve(
        tries === 1 ? new Response(null, { status: 503 }) : new Response(NOTES),
      );
    };
    return <FileContent {...args} source={source} />;
  },
  play: inEnglish(async ({ canvas, userEvent }) => {
    await expect(await canvas.findByText('The file could not be loaded.')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }));
    await expect(await canvas.findByText(/We open on March 6/u)).toBeVisible();
  }),
};

/** More bytes than the `maxBytes` of the viewer. A `size` in the file says so before it is fetched. */
export const TooLarge: StoryObj<FileContentProps> = {
  args: { file: { id: 'log', name: 'Everything.txt', size: 84_000_000 } },
  play: inEnglish(async ({ canvas }) => {
    await expect(await canvas.findByText('This file is too large to show here.')).toBeVisible();
  }),
};

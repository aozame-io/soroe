/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';
import { Button, Notice, NoticeArea, Stack, type NoticeProps } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

/**
 * One sentence that should not be missed, right above what it is about.
 *
 * - An icon shows the kind, not only the color
 * - If there is a way to fix it, put a button in `actions`
 * - More than a sentence gets a `title`. With `onClose` it has a button to close it; what has to be
 *   solved first gets none
 * - What shows for a moment, such as "Saved", goes in a `NoticeArea`. Keep the `NoticeArea` on the
 *   page while it is empty. You remove the notice: leave time to read it, 5 seconds or more
 * - To show the whole message of a failure, use `ErrorBox`
 */
const meta: Meta<NoticeProps> = {
  title: 'Components/Notice',
  component: Notice,
  subcomponents: { NoticeArea },
  args: { tone: 'info', children: 'A new version is ready.' },
  argTypes: {
    tone: { options: ['info', 'success', 'warning', 'danger'], control: 'inline-radio' },
    actions: { control: false },
  },
};
export default meta;

export const Default: StoryObj<NoticeProps> = {};
export const Tones: StoryObj<NoticeProps> = {
  render: () => (
    <Stack>
      <Notice>A new version is ready.</Notice>
      <Notice tone="success">Everything is saved.</Notice>
      <Notice tone="warning">The connection is slow.</Notice>
      <Notice tone="danger">The file could not be saved.</Notice>
    </Stack>
  ),
};
export const WithAction: StoryObj<NoticeProps & { onReload: () => void }> = {
  args: { onReload: fn() },
  render: ({ onReload }) => (
    <Notice tone="warning" actions={<Button onClick={onReload}>Reload</Button>}>
      The page is out of date.
    </Notice>
  ),
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Reload' }));
    await expect(args.onReload).toHaveBeenCalledOnce();
  }),
};

/** A `title` over a longer text, and a button to close it. You take the notice away in `onClose`. */
export const WithTitle: StoryObj<NoticeProps & { onClose: () => void }> = {
  args: { onClose: fn() },
  render: ({ onClose }) => (
    <Notice tone="warning" title="Your plan ends in 3 days" onClose={onClose}>
      After that, new members cannot be invited. What is already there stays as it is.
    </Notice>
  ),
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Close' }));
    await expect(args.onClose).toHaveBeenCalledOnce();
  }),
};

function Saving() {
  const [shown, setShown] = useState(false);
  return (
    <>
      <Button onClick={() => setShown(true)}>Save</Button>
      <NoticeArea>
        {shown ? (
          <Notice tone="success" onClose={() => setShown(false)}>
            Everything is saved.
          </Notice>
        ) : null}
      </NoticeArea>
    </>
  );
}
export const ForAWhile: StoryObj<NoticeProps> = {
  render: () => <Saving />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('status')).toBeEmptyDOMElement();
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(await canvas.findByText('Everything is saved.')).toBeVisible();
  }),
};

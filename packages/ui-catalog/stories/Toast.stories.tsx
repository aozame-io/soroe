/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, waitFor } from '@soroe/soroe/test';
import { Button, NoticeArea, Toast, Toasts, useToast, type ToastProps } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

/**
 * Tells for a moment that something is done. With `Toasts` around the app, `useToast()` shows one from
 * anywhere in it. To keep the list yourself, put each `Toast` in a `NoticeArea`.
 *
 * - The time stops while the pointer or the focus is on it
 * - With `actions`, or as `danger`, it stays until it is closed: it must not go away before people
 *   have read it or reached the button
 * - If missing it would be a problem, show it on the page too
 */
const meta: Meta<ToastProps> = {
  title: 'Components/Toast',
  component: Toast,
  subcomponents: { Toasts },
  args: { children: 'Everything is saved.', tone: 'success', onClose: fn() },
  argTypes: { actions: { control: false } },
};
export default meta;

const stay = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

function Saving(props: ToastProps) {
  const [shown, setShown] = useState(false);
  return (
    <>
      <Button onClick={() => setShown(true)}>Save</Button>
      <NoticeArea>{shown ? <Toast {...props} onClose={() => setShown(false)} /> : null}</NoticeArea>
    </>
  );
}

export const Default: StoryObj<ToastProps> = {
  args: { seconds: 0.3 },
  render: (args) => <Saving {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    const toast = await canvas.findByText('Everything is saved.');
    await userEvent.hover(toast);
    await stay(500); // longer than its time
    await expect(toast).toBeVisible();
    await userEvent.unhover(toast);
    await waitFor(() => expect(canvas.queryByText('Everything is saved.')).toBeNull());
  }),
};
export const WithAction: StoryObj<ToastProps> = {
  args: { children: 'The task is deleted.', tone: 'info', actions: <Button>Undo</Button> },
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Close' }));
    // It fades out first
    await waitFor(() => expect(args.onClose).toHaveBeenCalledOnce());
  }),
};

function Archive() {
  const toast = useToast();
  const undo = (): void => toast('The task is back.');
  return (
    <Button
      onClick={() => toast('The task is archived.', { action: { label: 'Undo', onPress: undo } })}
    >
      Archive
    </Button>
  );
}

/** From anywhere. An app has one `Toasts`. */
export const FromAnywhere: StoryObj<ToastProps> = {
  render: () => (
    <Toasts>
      <Archive />
    </Toasts>
  ),
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Archive' }));
    await expect(await canvas.findByText('The task is archived.')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Undo' }));
    await expect(await canvas.findByText('The task is back.')).toBeVisible();
    await waitFor(() => expect(canvas.queryByText('The task is archived.')).toBeNull());
  }),
};

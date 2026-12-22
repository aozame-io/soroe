/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, waitFor } from '@soroe/soroe/test';
import { Button, NoticeArea, Toast, type ToastProps } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

/**
 * 終わったことを、少しの間だけ知らせます。`NoticeArea` の中に出します。
 *
 * - ポインターやフォーカスが乗っている間は、時間が止まる
 * - `actions` があるものと `danger` は、閉じるまで消えない。読み終える前や、ボタンに着く前に消えると困るから
 * - 見逃すと困ることは、画面にも残す
 */
const meta: Meta<ToastProps> = {
  title: '部品/Toast',
  component: Toast,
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
    await expect(args.onClose).toHaveBeenCalledOnce();
  }),
};

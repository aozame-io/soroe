/** @jsxImportSource #jsx */
import { CloseIcon } from '@soroe/icons';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';
import { Button, IconButton, Notice, NoticeArea, Stack, type NoticeProps } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

/**
 * 見落としてほしくない 1 文です。関係のある場所の、すぐ上に置きます。
 *
 * - 色のほかに、絵でも種類が分かる
 * - 直し方があるときは `actions` にボタンを置く
 * - 「保存しました」のように少しの間だけ出すものは `NoticeArea` に入れる。`NoticeArea` は空のときも置いておく。
 *   消すのは使う側で、読む時間を残す（目安は 5 秒以上）
 * - 失敗の中身をそのまま見せるときは `ErrorBox`
 */
const meta: Meta<NoticeProps> = {
  title: '部品/Notice',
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

function Saving() {
  const [shown, setShown] = useState(false);
  return (
    <>
      <Button onClick={() => setShown(true)}>Save</Button>
      <NoticeArea>
        {shown ? (
          <Notice
            tone="success"
            actions={
              <IconButton icon={<CloseIcon />} label="Close" onClick={() => setShown(false)} />
            }
          >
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

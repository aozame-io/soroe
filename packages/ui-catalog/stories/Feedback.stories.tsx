/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { Empty, ErrorBox, Kbd, Muted } from '@soroe/ui/preact';

/**
 * 状況を伝える部品です。
 *
 * - `Empty`: 何も無い所。「無い」だけで終わらせず、どうすれば出るかを書く
 * - `ErrorBox`: 失敗の中身。元のメッセージを省かずに見せる。操作の結果として出るなら `alert` を付ける
 * - `Muted`: 補助の文字。`opacity` で薄くしない
 * - `Kbd`: 操作の隣に添えるキーボードショートカット
 */
const meta: Meta = {
  title: '部品/Feedback',
  subcomponents: { Empty, ErrorBox, Kbd, Muted },
};
export default meta;

export const Nothing: StoryObj = {
  render: () => (
    <Empty>
      This story has no args. Add <code>args</code> to get interactive controls.
    </Empty>
  ),
};
export const Shortcut: StoryObj = {
  render: () => (
    <span>
      Search <Kbd>Ctrl K</Kbd>
    </span>
  ),
};
export const Failure: StoryObj = {
  render: () => <ErrorBox alert>{'Error: expected "Clicks: 1"\nReceived: "Clicks: 0"'}</ErrorBox>,
};
export const Supporting: StoryObj = { render: () => <Muted>Stories are not affected.</Muted> };

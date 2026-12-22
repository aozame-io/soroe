import type { Meta, StoryObj } from '@soroe/soroe';
import { empty, errorBox, h, muted } from '@soroe/ui';

/**
 * 状況を伝える部品。
 *
 * - `empty`: 何も無い所。「無い」だけで終わらせず、どうすれば出るかを書く
 * - `errorBox`: 失敗の中身。元のメッセージを省かずに見せる。操作の結果として出るなら `alert` を付ける
 * - `muted`: 補助の文字。`opacity` で薄くしない（読めなくなり、色の比も測れない）
 */
const meta: Meta = { title: '部品/Feedback' };
export default meta;

export const Empty: StoryObj = {
  render: () =>
    empty('This story has no args. Add ', h('code', null, 'args'), ' to get interactive controls.'),
};
export const Failure: StoryObj = {
  render: () => errorBox('Error: expected "Clicks: 1"\nReceived: "Clicks: 0"', { alert: true }),
};
export const Muted: StoryObj = { render: () => muted('Stories are not affected.') };

/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';

import { Empty, Kbd } from '../index';

/**
 * 状況を伝える部品です。
 *
 * - `Empty`: 何も無い所。「無い」だけで終わらせず、どうすれば出るかを書く
 * - `Kbd`: 操作の隣に添えるキーボードショートカット
 */
const meta: Meta = { title: '部品/Feedback' };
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

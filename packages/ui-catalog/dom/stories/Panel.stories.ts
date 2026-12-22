import type { Meta, StoryObj } from '@soroe/soroe';
import { button, h, icon, log, logName, logText, muted, panelHead } from '@soroe/ui';

/**
 * 下のパネルの中身。上の帯（`panelHead`）と、起きたことの一覧（`log`）。アドオンのパネルも同じ形にします。
 *
 * - 帯の左に件数や状態、右に操作
 * - 1 件は `<li>`。名前は `logName`、値は `logText` で、途中で切らずに見せる
 */
const meta: Meta = {
  title: '部品/Panel',
  render: () =>
    h(
      'div',
      null,
      panelHead(muted('2 calls'), button({}, icon('clear'), 'Clear')),
      log(
        h('li', null, logName('onClick'), logText('{"type":"click"}')),
        h('li', null, logName('onChange'), logText('"Update story", true')),
      ),
    ),
};
export default meta;

export const Default: StoryObj = {};

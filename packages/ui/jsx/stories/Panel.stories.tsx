/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button, Log, LogName, LogText, Muted, PanelHead } from '../index';

/**
 * 下のパネルの中身です。上の帯（`PanelHead`）と、起きたことの一覧（`Log`）で作ります。
 *
 * - 帯の左に件数や状態、右に操作を置く
 * - 1 件は `<li>`。名前は `LogName`、値は `LogText` で、途中で切らずに見せる
 */
const meta: Meta = { title: '部品/Panel' };
export default meta;

export const Default: StoryObj = {
  render: () => (
    <div>
      <PanelHead>
        <Muted>2 calls</Muted>
        <Button>Clear</Button>
      </PanelHead>
      <Log>
        <li>
          <LogName>onClick</LogName>
          <LogText>{'{"type":"click"}'}</LogText>
        </li>
        <li>
          <LogName>onChange</LogName>
          <LogText>"Update story", true</LogText>
        </li>
      </Log>
    </div>
  ),
};

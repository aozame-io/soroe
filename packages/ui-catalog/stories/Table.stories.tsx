/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { Badge, Table, type TableProps } from '@soroe/ui/preact';

/**
 * 同じ種類のものを並べて比べる表です。1 件に項目が 1 つしか無いなら、ただの一覧にします。
 *
 * - `label` に何の一覧かを書く
 * - 行の名前になるセルは `<th scope="row">`
 * - 幅が足りないと、表の中だけ横に動く
 */
const meta: Meta<TableProps> = {
  title: '部品/Table',
  component: Table,
  args: { label: 'Files' },
  argTypes: { children: { control: false } },
  render: ({ label }) => (
    <Table label={label}>
      <thead>
        <tr>
          <th scope="col">Name</th>
          <th scope="col">Changed</th>
          <th scope="col">State</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">Button.tsx</th>
          <td>2 minutes ago</td>
          <td>
            <Badge tone="success">Pass</Badge>
          </td>
        </tr>
        <tr>
          <th scope="row">Dialog.tsx</th>
          <td>Yesterday</td>
          <td>
            <Badge tone="danger">Fail</Badge>
          </td>
        </tr>
      </tbody>
    </Table>
  ),
};
export default meta;

export const Default: StoryObj<TableProps> = {};

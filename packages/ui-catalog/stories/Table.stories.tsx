/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { Badge, Table, type TableProps } from '@soroe/ui/preact';

/**
 * A table to compare things of the same kind. With only one value each, use a list.
 *
 * - Say in `label` what it lists
 * - The cell that names a row is a `<th scope="row">`
 * - Without room, only the table scrolls sideways
 */
const meta: Meta<TableProps> = {
  title: 'Components/Table',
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

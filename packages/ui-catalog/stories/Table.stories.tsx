/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { Badge, Table, type TableProps } from '@soroe/ui/preact';

/**
 * A table to compare things of the same kind. With only one value each, use a list.
 *
 * - Say in `label` what it lists
 * - The cell that names a row is a `<th scope="row">`
 * - Without room, only the table scrolls sideways. On a phone the names of the rows stay in sight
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

const TASKS = [
  ['Show the price before the shipping address', 'In review', 'Aoi', 'Today', '3 days'],
  ['Remember the last size that was chosen', 'Waiting', 'Ben', 'Yesterday', '5 days'],
  ['Say why a card was refused', 'Released', 'Chloé', '18 December', '2 days'],
] as const;

/** On a phone the first column keeps a width that can be read, and stays in sight while the rest scrolls. */
export const Narrow: StoryObj<TableProps> = {
  args: { label: 'Tasks' },
  globals: { viewport: { value: 'mobile1' } },
  render: ({ label }) => (
    <Table label={label}>
      <thead>
        <tr>
          {['Task', 'State', 'Owner', 'Changed', 'Took'].map((title) => (
            <th key={title} scope="col">
              {title}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {TASKS.map(([task, ...rest]) => (
          <tr key={task}>
            <th scope="row">{task}</th>
            {rest.map((text) => (
              <td key={text}>{text}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </Table>
  ),
};

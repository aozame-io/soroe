/** @jsxImportSource #jsx */
import { FileIcon, FileTextIcon, FlaskIcon, LayoutIcon } from '@soroe/icons';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import { FormField, ListBox, RichSelect, type ListBoxProps, type ListItem } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

const PLACES: ListItem[] = [
  {
    id: 'canvas',
    title: 'Canvas',
    description: 'The story alone',
    icon: <FileIcon />,
    group: 'View',
  },
  {
    id: 'docs',
    title: 'Docs',
    description: 'With its text',
    icon: <FileTextIcon />,
    group: 'View',
  },
  { id: 'tests', title: 'Tests', icon: <FlaskIcon />, group: 'More' },
  { id: 'design', title: 'Design', icon: <LayoutIcon />, group: 'More', disabled: true },
];

/**
 * Choose from a list with icons, descriptions and groups.
 *
 * - `ListBox`: a list that is always open. With `multiple`, any number can be chosen. Ctrl (⌘) + A
 *   chooses all
 * - `RichSelect`: a field that stays closed. For text alone, use `Select`, which is easier on
 *   phones
 * - In both, arrow keys, Home, End and the first letters of a title move
 */
const meta: Meta<ListBoxProps> = {
  title: 'Components/ListBox',
  component: ListBox,
  subcomponents: { RichSelect },
  args: { label: 'Show', items: PLACES, selected: ['docs'] },
  argTypes: { items: { control: false } },
};
export default meta;

function List({ selected: first, ...props }: ListBoxProps) {
  const [selected, setSelected] = useState(first);
  return <ListBox {...props} selected={selected} onSelect={setSelected} />;
}
function Closed() {
  const [value, setValue] = useState<string | undefined>(undefined);
  return (
    <FormField label="Show">
      {(control) => (
        <RichSelect
          {...control}
          items={PLACES}
          value={value}
          onChange={setValue}
          placeholder="Choose one"
          name="show"
        />
      )}
    </FormField>
  );
}

export const Default: StoryObj<ListBoxProps> = {
  render: (args) => <List {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const option = (name: RegExp) => canvas.getByRole('option', { name });
    await userEvent.click(option(/^Canvas/u));
    await waitFor(() => expect(option(/^Canvas/u)).toHaveAttribute('aria-selected', 'true'));
    await expect(option(/^Docs/u)).toHaveAttribute('aria-selected', 'false');
  }),
};
export const Several: StoryObj<ListBoxProps> = {
  args: { multiple: true },
  render: (args) => <List {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.tab();
    await userEvent.keyboard('t');
    await userEvent.keyboard(' ');
    await waitFor(() => expect(canvas.getAllByRole('option', { selected: true })).toHaveLength(2));
    await userEvent.keyboard('{Control>}a{/Control}');
    await waitFor(() => expect(canvas.getAllByRole('option', { selected: true })).toHaveLength(3));
  }),
};
export const InAField: StoryObj<ListBoxProps> = {
  render: () => <Closed />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const field = canvas.getByRole('combobox', { name: 'Show' });
    await expect(field).toHaveTextContent('Choose one');
    await userEvent.click(canvas.getByText('Show'));
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(canvas.getByRole('option', { name: /^Canvas/u })).toBeVisible());
    await userEvent.keyboard('d');
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(field).toHaveTextContent('Docs'));
    await expect(field).toHaveAttribute('aria-expanded', 'false');
  }),
};
/** Shown open. */
export const Open: StoryObj<ListBoxProps> = {
  render: () => <Closed />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('combobox', { name: 'Show' }));
    await waitFor(() => expect(canvas.getByRole('option', { name: /^Canvas/u })).toBeVisible());
  }),
};

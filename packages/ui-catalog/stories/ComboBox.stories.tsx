/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import {
  ComboBox,
  FormField,
  MultiSelect,
  type ComboBoxProps,
  type ListItem,
} from '@soroe/ui/preact';

import { useState } from '#jsx';

import { COUNTRIES } from './countries';
import { inEnglish } from './language';

/**
 * A field to choose from a long list by typing. To choose several, use `MultiSelect`.
 *
 * - Full-width and half-width, capital and small letters are the same. The Enter that ends Japanese
 *   input does not choose
 * - Words that are not in the list do not stay: on leaving the field, the last choice comes back.
 *   For free text use `TextField`
 * - To search on a server, use `onSearch`, and give `loading` some words while it works
 * - For a short list, `Select` is faster
 */
const meta: Meta<ComboBoxProps> = {
  title: 'Components/ComboBox',
  component: ComboBox,
  subcomponents: { MultiSelect },
  args: { items: COUNTRIES, placeholder: 'Type to find' },
  argTypes: { items: { control: false } },
};
export default meta;

function Country(props: ComboBoxProps) {
  const [value, setValue] = useState(props.value);
  return (
    <FormField label="Country">
      {(control) => <ComboBox {...props} {...control} value={value} onChange={setValue} />}
    </FormField>
  );
}
function Countries(props: ComboBoxProps) {
  const [value, setValue] = useState<ListItem[]>(COUNTRIES.slice(0, 1));
  const { onChange: _one, value: _none, ...rest } = props;
  return (
    <FormField label="Countries">
      {(control) => (
        <MultiSelect
          {...rest}
          {...control}
          value={value}
          onChange={setValue}
          chosenLabel="Chosen countries"
        />
      )}
    </FormField>
  );
}
function Remote(props: ComboBoxProps) {
  const [items, setItems] = useState<readonly ListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const find = (text: string): void => {
    setLoading(true);
    setTimeout(() => {
      setItems(COUNTRIES.filter(({ title }) => title.toLowerCase().includes(text.toLowerCase())));
      setLoading(false);
    }, 100);
  };
  return (
    <Country
      {...props}
      items={items}
      onSearch={find}
      loading={loading ? 'Searching…' : undefined}
    />
  );
}

export const Default: StoryObj<ComboBoxProps> = {
  render: (args) => <Country {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const field = canvas.getByRole('combobox', { name: 'Country' });
    await userEvent.type(field, 'ｊａｐ');
    const option = await canvas.findByRole('option', { name: 'Japan' });
    await waitFor(() => expect(option).toBeVisible());
    await expect(canvas.getByRole('status')).toHaveTextContent('1 result');
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(field).toHaveAttribute('aria-activedescendant', option.id));
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(field).toHaveValue('Japan'));
    await expect(field).toHaveAttribute('aria-expanded', 'false');
    await userEvent.type(field, 'x');
    await expect(await canvas.findByRole('status')).toHaveTextContent('No results');
    await userEvent.tab();
    await waitFor(() => expect(field).toHaveValue('Japan'));
  }),
};
/** Shown open. */
export const Open: StoryObj<ComboBoxProps> = {
  args: { value: COUNTRIES[1] },
  render: (args) => <Country {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Show the list' }));
    await expect(canvas.getByRole('combobox')).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(canvas.getByRole('option', { name: 'Brazil' })).toBeVisible());
  }),
};
export const Several: StoryObj<ComboBoxProps> = {
  render: (args) => <Countries {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const field = canvas.getByRole('combobox', { name: 'Countries' });
    await userEvent.type(field, 'can');
    await userEvent.click(await canvas.findByRole('option', { name: 'Canada' }));
    await expect(await canvas.findByRole('button', { name: 'Remove Canada' })).toBeVisible();
    await expect(field).toHaveValue('');
    await expect(field).toHaveFocus();
    await userEvent.keyboard('{Backspace}');
    await waitFor(() => expect(canvas.queryByRole('button', { name: 'Remove Canada' })).toBeNull());
  }),
};
export const FromServer: StoryObj<ComboBoxProps> = {
  render: (args) => <Remote {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('combobox'), 'bra');
    await expect(canvas.getByRole('status')).toHaveTextContent('Searching…');
    await userEvent.click(await canvas.findByRole('option', { name: 'Brazil' }));
    await waitFor(() => expect(canvas.getByRole('combobox')).toHaveValue('Brazil'));
  }),
};

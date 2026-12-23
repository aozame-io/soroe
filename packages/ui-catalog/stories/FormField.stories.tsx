/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import {
  FormField,
  Select,
  Stack,
  TextArea,
  TextField,
  type FormFieldProps,
} from '@soroe/ui/preact';

import { inEnglish } from './language';

/**
 * One item of a form. It connects the label, the hint and the error with the field.
 *
 * - `children` is a function that draws the field: spread what it gets onto the field
 * - `hint` is read before a mistake, `error` says what is wrong and how to fix it. With an `error`
 *   the field turns red
 * - For a required item, give `required` the word for it ("required"), not only a `*`
 * - An `error` is read out when it appears. After a failed submit, also move the focus to the first
 *   field to fix
 * - Put items one below the other in a `Stack`
 */
const meta: Meta<FormFieldProps> = {
  title: 'Components/FormField',
  component: FormField,
  subcomponents: { Select, TextArea },
  args: {
    label: 'Name',
    hint: 'Shown in the sidebar.',
    children: (control) => <TextField {...control} />,
  },
  argTypes: { children: { control: false } },
};
export default meta;

export const Default: StoryObj<FormFieldProps> = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    const field = canvas.getByRole('textbox', { name: 'Name' });
    await expect(field).toHaveAccessibleDescription('Shown in the sidebar.');
    await userEvent.click(canvas.getByText('Name'));
    await expect(field).toHaveFocus();
  }),
};
export const Required: StoryObj<FormFieldProps> = {
  args: { required: 'Required' },
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('textbox', { name: /^Name/u })).toBeRequired();
  }),
};
export const WithError: StoryObj<FormFieldProps> = {
  args: { error: 'The name is taken. Choose another one.' },
  play: inEnglish(async ({ canvas }) => {
    const field = canvas.getByRole('textbox', { name: 'Name' });
    await expect(field).toBeInvalid();
    await expect(field).toHaveAccessibleDescription(
      'Shown in the sidebar. The name is taken. Choose another one.',
    );
  }),
};
export const EveryControl: StoryObj<FormFieldProps> = {
  render: () => (
    <Stack>
      <FormField label="Title">{(control) => <TextField {...control} />}</FormField>
      <FormField label="Kind">
        {(control) => (
          <Select {...control}>
            <option>Component</option>
            <option>Page</option>
          </Select>
        )}
      </FormField>
      <FormField label="Notes">{(control) => <TextArea {...control} />}</FormField>
      <FormField label="Data" hint="JSON" error="Line 1: a comma is missing.">
        {(control) => <TextArea {...control} code defaultValue="[1 2]" />}
      </FormField>
    </Stack>
  ),
};

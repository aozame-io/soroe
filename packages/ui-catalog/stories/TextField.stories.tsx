/** @jsxImportSource #jsx */
import { MailIcon } from '@soroe/icons';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import { Stack, TextField, type TextFieldProps } from '@soroe/ui/preact';

import { inEnglish } from './language';

/**
 * A field with one line. Name it with a `<label>` and an `id`, or with an `aria-label`.
 *
 * Set `invalid` when the value cannot be used, and say why in words near the field.
 */
const meta: Meta<TextFieldProps> = {
  title: 'Components/TextField',
  component: TextField,
  args: { 'aria-label': 'Name', placeholder: 'Name', invalid: false, disabled: false },
};
export default meta;

export const Default: StoryObj<TextFieldProps> = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    const field = canvas.getByRole('textbox', { name: 'Name' });
    await userEvent.type(field, 'Button');
    await expect(field).toHaveValue('Button');
  }),
};
export const Invalid: StoryObj<TextFieldProps> = {
  args: { invalid: true, defaultValue: 'a b' },
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('textbox', { name: 'Name' })).toBeInvalid();
  }),
};
export const Disabled: StoryObj<TextFieldProps> = { args: { disabled: true } };
/**
 * `before` and `after` put an icon, a unit or a few characters into the field. A press on them goes
 * to the field. The name of the field still says what the unit is: screen readers do not read the
 * unit with it.
 */
export const BeforeAndAfter: StoryObj<TextFieldProps> = {
  render: (args) => (
    <Stack gap="m">
      <TextField
        {...args}
        aria-label="Mail address"
        placeholder="you@example.com"
        before={<MailIcon />}
      />
      <TextField
        {...args}
        aria-label="Weight in kilograms"
        placeholder="0"
        inputMode="decimal"
        after="kg"
      />
      <TextField
        {...args}
        aria-label="Address of the site"
        placeholder="example.com"
        before="https://"
      />
    </Stack>
  ),
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByText('kg'));
    await expect(canvas.getByRole('textbox', { name: 'Weight in kilograms' })).toHaveFocus();
  }),
};

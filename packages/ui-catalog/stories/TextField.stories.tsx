import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import { TextField, type TextFieldProps } from '@soroe/ui/preact';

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

import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import { TextField, type TextFieldProps } from '@soroe/ui/preact';

import { inEnglish } from './language';

/**
 * 1 行の入力欄です。`<label>` と `id` で結ぶか、`aria-label` で名前を付けます。
 *
 * `invalid` は、使えない値のときに付けます。理由は、欄の近くに文字でも書きます。
 */
const meta: Meta<TextFieldProps> = {
  title: '部品/TextField',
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

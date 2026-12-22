/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';
import { FormField, NumberField, type NumberFieldProps } from '@soroe/ui/preact';

import { inEnglish } from './language';

/**
 * 量を入れる欄です。打っても、ボタンや上下の矢印で増減してもよい。
 *
 * - `min`・`max`・`step` は HTML と同じ。ボタンと矢印は、その範囲を出ない
 * - 電話番号や郵便番号のように、増減しない番号は `TextField` に `inputMode="numeric"` を付ける
 * - だいたいでよい値は `Slider`
 */
const meta: Meta<NumberFieldProps> = {
  title: '部品/NumberField',
  component: NumberField,
  args: { min: 0, max: 5, defaultValue: 4 },
  render: (args) => (
    <FormField label="Copies">{(control) => <NumberField {...control} {...args} />}</FormField>
  ),
};
export default meta;

export const Default: StoryObj<NumberFieldProps> = {
  args: { onInput: fn() },
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    const field = canvas.getByRole('spinbutton', { name: 'Copies' });
    const more = canvas.getByRole('button', { name: 'Increase' });
    await userEvent.click(more);
    await userEvent.click(more); // at the end already
    await expect(field).toHaveValue(5);
    await expect(args.onInput).toHaveBeenCalledOnce();
    await userEvent.click(canvas.getByRole('button', { name: 'Decrease' }));
    await expect(field).toHaveValue(4);
  }),
};
export const Disabled: StoryObj<NumberFieldProps> = { args: { disabled: true } };

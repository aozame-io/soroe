/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';
import { FormField, NumberField, type NumberFieldProps } from '@soroe/ui/preact';

import { inEnglish } from './language';

/**
 * A field for an amount. Type it, or change it with the buttons or the up and down arrows.
 *
 * - `min`, `max` and `step` are those of HTML. Buttons and arrows stay within them
 * - For numbers that are not amounts, such as phone numbers and postal codes, use `TextField` with
 *   `inputMode="numeric"`
 * - If about right is good enough, use `Slider`
 */
const meta: Meta<NumberFieldProps> = {
  title: 'Components/NumberField',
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

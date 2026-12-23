/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';
import { Rating, Stack, type RatingProps } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

/**
 * A rating in stars.
 *
 * - Each star is a radio button: the arrow keys change it, and with a `name` a form sends it
 * - `label` says what is rated. Each star is read as "3 of 5"
 * - `readOnly` shows a rating somebody else gave, as one picture. There a value such as 3.5 is drawn
 *   as it is
 * - Stars alone say little: write the number or the count of ratings beside them
 */
const meta: Meta<RatingProps> = {
  title: 'Components/Rating',
  component: Rating,
  args: {
    label: 'Your rating',
    value: 3,
    max: 5,
    readOnly: false,
    disabled: false,
    onChange: fn(),
  },
  argTypes: {
    size: { options: ['s', 'm', 'l'], control: 'inline-radio' },
  },
};
export default meta;

function Chosen({ value: first = 0, onChange, ...props }: RatingProps) {
  const [value, setValue] = useState(first);
  return (
    <Rating
      {...props}
      value={value}
      onChange={(next) => {
        setValue(next);
        onChange?.(next);
      }}
    />
  );
}

export const Default: StoryObj<RatingProps> = {
  render: (args) => <Chosen {...args} />,
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    const group = canvas.getByRole('radiogroup', { name: 'Your rating' });
    await expect(group.querySelectorAll('input')).toHaveLength(5);
    await expect(canvas.getByRole('radio', { name: '3 of 5' })).toBeChecked();
    await userEvent.click(canvas.getByRole('radio', { name: '5 of 5' }));
    await expect(args.onChange).toHaveBeenCalledWith(5);
    await expect(canvas.getByRole('radio', { name: '5 of 5' })).toBeChecked();
  }),
};
/** A rating that is only shown: halves are drawn, and it is read as one picture with its value. */
export const ReadOnly: StoryObj<RatingProps> = {
  render: () => (
    <Stack row gap="m">
      <Rating label="Rating" value={3.5} readOnly />
      3.5 (128)
    </Stack>
  ),
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('img', { name: 'Rating: 3.5 of 5' })).toBeVisible();
  }),
};
export const Disabled: StoryObj<RatingProps> = {
  args: { disabled: true },
  render: (args) => <Chosen {...args} />,
};

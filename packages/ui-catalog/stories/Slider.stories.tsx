/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';
import { FormField, RangeSlider, Slider, type SliderProps } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

/**
 * Choose a value that is about right. For an exact one use `NumberField`.
 *
 * - Add the unit with `format`. It changes both what is seen and what is read out
 * - Arrow keys, Page Up, Page Down, Home and End move it. So does pressing the line, for people who
 *   cannot drag
 * - `RangeSlider` chooses what is between two values. One end does not pass the other
 */
const meta: Meta<SliderProps> = {
  title: 'Components/Slider',
  component: Slider,
  subcomponents: { RangeSlider },
  args: { value: 40, format: (value) => `${String(value)}%` },
  argTypes: { format: { control: false } },
};
export default meta;

function Volume({ value: first, onChange, ...props }: SliderProps) {
  const [value, setValue] = useState(first);
  return (
    <FormField label="Volume">
      {({ id }) => (
        <Slider
          {...props}
          id={id}
          value={value}
          onChange={(next) => {
            setValue(next);
            onChange(next);
          }}
        />
      )}
    </FormField>
  );
}

function Price() {
  const [value, setValue] = useState<[number, number]>([20, 60]);
  return <RangeSlider label="Price" value={value} onChange={setValue} step={10} />;
}

/** What dragging does, which the tests cannot do. */
function moveTo(slider: HTMLElement, value: string): void {
  if (slider instanceof HTMLInputElement) slider.value = value;
  slider.dispatchEvent(new Event('input', { bubbles: true }));
}

export const Default: StoryObj<SliderProps> = {
  args: { onChange: fn() },
  render: (args) => <Volume {...args} />,
  play: inEnglish(async ({ canvas, args }) => {
    const slider = canvas.getByRole('slider', { name: 'Volume' });
    await expect(slider).toHaveAttribute('aria-valuetext', '40%');
    moveTo(slider, '70');
    await expect(await canvas.findByText('70%')).toBeVisible();
    await expect(slider).toHaveAttribute('aria-valuetext', '70%');
    await expect(args.onChange).toHaveBeenCalledWith(70);
  }),
};
export const Range: StoryObj<SliderProps> = {
  render: () => <Price />,
  play: inEnglish(async ({ canvas }) => {
    const from = canvas.getByRole('slider', { name: 'From' });
    moveTo(from, '90');
    await expect(await canvas.findByText('60 – 60')).toBeVisible();
    await expect(from).toHaveValue('60');
    moveTo(from, '30');
    await expect(await canvas.findByText('30 – 60')).toBeVisible();
  }),
};
export const Disabled: StoryObj<SliderProps> = {
  args: { disabled: true, 'aria-label': 'Volume' },
};

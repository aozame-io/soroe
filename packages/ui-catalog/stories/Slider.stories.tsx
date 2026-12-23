/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';
import { FormField, RangeSlider, Slider, type SliderProps } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

/**
 * だいたいの値を選びます。ぴったりの値が要るときは `NumberField`。
 *
 * - 単位は `format` で付ける。見える値と、読まれる値の両方が変わる
 * - 矢印・Page Up / Down・Home・End で動く。線を押しても動くので、つかんで引けない人も使える
 * - 2 つの値の間を選ぶのは `RangeSlider`。片方の端は、もう片方を越えない
 */
const meta: Meta<SliderProps> = {
  title: '部品/Slider',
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

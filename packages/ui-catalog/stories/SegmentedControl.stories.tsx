/** @jsxImportSource #jsx */
import { SquareIcon } from '@soroe/icons';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import { SegmentedControl, ToggleButton, type SegmentedControlProps } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

/**
 * Choose one of a few, with an effect at once.
 *
 * - It is made of radio buttons: the Tab key goes to the chosen one, arrow keys choose
 * - To switch views use `Tabs`, for more than five `Select`, and for what works only after sending
 *   a form `Choice`
 * - One thing that is on or off is a `ToggleButton`. Its label stays the same: "Bold", not "Turn
 *   bold off"
 */
const meta: Meta<SegmentedControlProps> = {
  title: 'Components/SegmentedControl',
  component: SegmentedControl,
  subcomponents: { ToggleButton },
  args: {
    label: 'Size',
    items: [
      { id: 's', title: 'Small' },
      { id: 'm', title: 'Medium' },
      { id: 'l', title: 'Large' },
    ],
    selected: 'm',
  },
  argTypes: { items: { control: false } },
};
export default meta;

function Sizes({ selected: first, ...props }: SegmentedControlProps) {
  const [selected, setSelected] = useState(first);
  return <SegmentedControl {...props} selected={selected} onSelect={setSelected} />;
}
function Bold() {
  const [on, setOn] = useState(false);
  return (
    <ToggleButton pressed={on} onChange={setOn}>
      <SquareIcon />
      Outline
    </ToggleButton>
  );
}

export const Default: StoryObj<SegmentedControlProps> = {
  render: (args) => <Sizes {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('radiogroup', { name: 'Size' })).toBeVisible();
    await userEvent.click(canvas.getByText('Large'));
    await expect(await canvas.findByRole('radio', { name: 'Large', checked: true })).toHaveFocus();
    await expect(canvas.getByRole('radio', { name: 'Medium' })).not.toBeChecked();
  }),
};
export const OneDisabled: StoryObj<SegmentedControlProps> = {
  args: {
    items: [
      { id: 'm', title: 'Day' },
      { id: 'y', title: 'Year', disabled: true },
    ],
  },
};
export const Toggle: StoryObj<SegmentedControlProps> = {
  render: () => <Bold />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Outline', pressed: false }));
    await expect(
      await canvas.findByRole('button', { name: 'Outline', pressed: true }),
    ).toBeVisible();
  }),
};

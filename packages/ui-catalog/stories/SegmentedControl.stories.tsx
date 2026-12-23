/** @jsxImportSource #jsx */
import { SquareIcon } from '@soroe/icons';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import { SegmentedControl, ToggleButton, type SegmentedControlProps } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

/**
 * 少ない中から 1 つを選び、すぐに効かせます。
 *
 * - 中身はラジオボタン。Tab キーで選んだものに行き、矢印で選ぶ
 * - 画面を切り替えるのは `Tabs`、5 つより多いときは `Select`、送るまで効かないものは `Choice`
 * - 1 つだけの入・切は `ToggleButton`。ラベルは押す前も後も同じにする（「太字」。「太字を切る」にしない）
 */
const meta: Meta<SegmentedControlProps> = {
  title: '部品/SegmentedControl',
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

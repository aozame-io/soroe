/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import { Splitter, type SplitterProps } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

import s from './layout.module.css';

/**
 * Two parts with a line between them that can be dragged, such as a list and what is chosen in it.
 *
 * - `value` is how much of the room the first part takes, in percent. Keep it in the state of the app
 * - With the keys, the arrows move the line, Home and End go to `min` and `max`
 * - `label` names the handle after the part it resizes
 * - On a narrow screen, show one part at a time instead
 */
const meta: Meta<SplitterProps> = {
  title: 'Components/Splitter',
  component: Splitter,
  args: { label: 'Files', value: 30, min: 20, max: 60, vertical: false },
  argTypes: { first: { control: false }, second: { control: false }, onChange: { control: false } },
};
export default meta;

function Kept({ value: start, ...props }: SplitterProps) {
  const [value, setValue] = useState(start);
  return (
    <Splitter
      {...props}
      value={value}
      onChange={setValue}
      className={s['split']}
      first={<p className={s['pad']}>Files</p>}
      second={<p className={s['pad']}>The file that is chosen, in the rest of the room.</p>}
    />
  );
}

export const Default: StoryObj<SplitterProps> = {
  render: (args) => <Kept {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const handle = canvas.getByRole('separator', { name: 'Files' });
    await expect(handle).toHaveAttribute('aria-valuenow', '30');
    handle.focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(handle).toHaveAttribute('aria-valuenow', '32');
    await userEvent.keyboard('{End}');
    await expect(handle).toHaveAttribute('aria-valuenow', '60');
    await userEvent.keyboard('{Home}');
    await expect(handle).toHaveAttribute('aria-valuenow', '20');
  }),
};
/** With `vertical`, one part is above the other. It then needs a height. */
export const Vertical: StoryObj<SplitterProps> = {
  args: { vertical: true, label: 'Editor', value: 50 },
  render: (args) => <Kept {...args} />,
};

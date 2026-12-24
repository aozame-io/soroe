/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, waitFor } from '@soroe/soroe/test';
import { Switch, type SwitchProps } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

/** On or off, with an effect at once. In a form that is sent later, use a checkbox. */
const meta: Meta<SwitchProps> = {
  title: 'Components/Switch',
  component: Switch,
  args: { children: 'Dark mode', disabled: false, onChange: fn() },
};
export default meta;

export const Default: StoryObj<SwitchProps> = {
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    const field = canvas.getByRole('switch', { name: 'Dark mode' });
    await userEvent.click(field);
    await expect(field).toBeChecked();
    await expect(args.onChange).toHaveBeenCalledOnce();
  }),
};
export const On: StoryObj<SwitchProps> = { args: { defaultChecked: true } };

/** While the change is being saved: the knob turns, a press does nothing, and the focus stays. */
export const Busy: StoryObj<SwitchProps> = {
  args: { busy: true, defaultChecked: true },
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    const field = canvas.getByRole('switch', { name: 'Dark mode' });
    await userEvent.click(field);
    await expect(field).toBeChecked();
    await expect(args.onChange).not.toHaveBeenCalled();
  }),
};

function Saved({ onChange, ...args }: SwitchProps) {
  const [isBusy, setIsBusy] = useState(false);
  return (
    <Switch
      {...args}
      busy={isBusy}
      onChange={(e) => {
        onChange?.(e);
        setIsBusy(true);
        setTimeout(() => setIsBusy(false), 600);
      }}
    />
  );
}

/** Each change is saved at once. A press in the meantime does not count, and the next one does. */
export const Saving: StoryObj<SwitchProps> = {
  render: (args) => <Saved {...args} />,
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    const field = canvas.getByRole('switch', { name: 'Dark mode' });
    await userEvent.click(field);
    await waitFor(() => expect(field).toHaveAttribute('aria-busy', 'true'));
    await userEvent.click(field);
    await expect(field).toBeChecked();
    await expect(args.onChange).toHaveBeenCalledOnce();
    await waitFor(() => expect(field).not.toHaveAttribute('aria-busy'));
    await userEvent.click(field);
    await expect(field).not.toBeChecked();
    await expect(args.onChange).toHaveBeenCalledTimes(2);
  }),
};

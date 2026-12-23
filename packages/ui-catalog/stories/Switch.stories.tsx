import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';
import { Switch, type SwitchProps } from '@soroe/ui/preact';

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

import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';
import { Switch, type SwitchProps } from '@soroe/ui/preact';

import { inEnglish } from './language';

/** すぐに効くオンとオフです。あとで送るフォームの中では、チェックボックスを使います。 */
const meta: Meta<SwitchProps> = {
  title: '部品/Switch',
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

/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import {
  Button,
  FormField,
  GuideTips,
  Stack,
  TextField,
  type GuideTipsProps,
} from '@soroe/ui/preact';

import { inEnglish } from './language';

/**
 * Explains the fields and buttons of a screen without changing them. The words show while the
 * pointer or the focus is on one, and screen readers read them with its name.
 *
 * - `target` is a CSS selector. What it finds can come and go
 * - Nothing that everybody has to know: a touch screen shows it only once the field is entered
 * - While a `Guide` runs, the tips keep quiet
 * - Where you write the control yourself, use the `hint` of `FormField`, or `Tooltip`
 */
const meta: Meta<GuideTipsProps> = {
  title: 'Components/GuideTips',
  component: GuideTips,
  args: {
    tips: [
      { target: '#cost-center', text: 'Four digits. It is on the back of your badge.' },
      { target: '#approve', text: 'Once approved, only accounting can change it.' },
    ],
  },
  argTypes: { tips: { control: false } },
};
export default meta;

export const Default: StoryObj<GuideTipsProps> = {
  render: (args) => (
    <Stack gap="l">
      <FormField label="Cost center" id="cost-center">
        {(control) => <TextField {...control} inputMode="numeric" />}
      </FormField>
      <Button id="approve">Approve</Button>
      <GuideTips {...args} />
    </Stack>
  ),
  play: inEnglish(async ({ canvas, userEvent }) => {
    const field = canvas.getByRole('textbox', { name: 'Cost center' });
    const tip = canvas.getByText('Four digits. It is on the back of your badge.');
    await expect(tip).not.toBeVisible();
    await userEvent.click(field);
    await expect(field).toHaveAccessibleDescription(
      'Four digits. It is on the back of your badge.',
    );
    await waitFor(() => expect(tip).toBeVisible());
    await userEvent.keyboard('{Escape}');
    await expect(tip).not.toBeVisible();
    await expect(field).toHaveFocus();
    await userEvent.hover(canvas.getByRole('button', { name: 'Approve' }));
    await waitFor(() =>
      expect(canvas.getByText('Once approved, only accounting can change it.')).toBeVisible(),
    );
  }),
};

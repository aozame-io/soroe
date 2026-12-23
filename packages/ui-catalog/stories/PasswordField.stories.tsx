/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import { CodeField, FormField, PasswordField, type PasswordFieldProps } from '@soroe/ui/preact';

import { inEnglish } from './language';

/**
 * パスワードの欄です。打ったものを、ボタンで見られます。
 *
 * - 貼り付けと、パスワード管理ソフトを止めない（WCAG 3.3.8）。`autoComplete` に、今のものなら `current-password`、
 *   新しく決めるなら `new-password` を書く
 * - 決まり（長さなど）は、間違える前に `FormField` の `hint` で伝える
 * - メールや電話に届く番号は `CodeField`。1 つの欄なので、貼り付けも自動入力もできる
 */
const meta: Meta<PasswordFieldProps> = {
  title: '部品/PasswordField',
  component: PasswordField,
  subcomponents: { CodeField },
  args: { autoComplete: 'current-password' },
  render: (args) => (
    <FormField label="Password">{(control) => <PasswordField {...control} {...args} />}</FormField>
  ),
};
export default meta;

export const Default: StoryObj<PasswordFieldProps> = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    const field = canvas.getByLabelText('Password');
    await userEvent.type(field, 'secret');
    await expect(field).toHaveAttribute('type', 'password');
    await userEvent.click(canvas.getByRole('button', { name: 'Show password' }));
    await expect(
      await canvas.findByRole('button', { name: 'Show password', pressed: true }),
    ).toBeVisible();
    await expect(field).toHaveAttribute('type', 'text');
    await expect(field).toHaveValue('secret');
  }),
};
export const Code: StoryObj<PasswordFieldProps> = {
  render: () => (
    <FormField label="Code" hint="6 digits, sent to your phone.">
      {(control) => <CodeField {...control} />}
    </FormField>
  ),
  play: inEnglish(async ({ canvas, userEvent }) => {
    const field = canvas.getByRole('textbox', { name: 'Code' });
    await userEvent.click(field);
    await userEvent.paste('123456');
    await expect(field).toHaveValue('123456');
    await expect(field).toBeValid();
  }),
};

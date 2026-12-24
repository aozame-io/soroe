/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import {
  CodeField,
  FormField,
  PasswordField,
  PasswordStrength,
  type PasswordFieldProps,
} from '@soroe/ui/preact';

import { useState } from '#jsx';

import { strengthOf } from './auth/strength';
import { inEnglish } from './language';

/**
 * A field for a password. A button shows what was typed.
 *
 * - Do not stop pasting or password managers (WCAG 3.3.8). Set `autoComplete` to
 *   `current-password`, or to `new-password` for a new one
 * - Say the rules, such as the length, before a mistake: in the `hint` of `FormField`
 * - For a code sent by email or phone, use `CodeField`. It is one field, so pasting and autofill
 *   work
 * - For a new password, `PasswordStrength` in the `hint` shows how strong it is while it is typed.
 *   The app works out the score
 */
const meta: Meta<PasswordFieldProps> = {
  title: 'Components/PasswordField',
  component: PasswordField,
  subcomponents: { CodeField, PasswordStrength },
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

function NewPassword() {
  const [password, setPassword] = useState('');
  return (
    <FormField
      label="New password"
      hint={
        <>
          At least 8 characters. A few words in a row are easy to keep and hard to guess.
          <PasswordStrength {...strengthOf(password)} />
        </>
      }
    >
      {(control) => (
        <PasswordField
          {...control}
          autoComplete="new-password"
          onInput={(event: { currentTarget: { value: string } }) =>
            setPassword(event.currentTarget.value)
          }
        />
      )}
    </FormField>
  );
}

/**
 * How strong a new password is, in words and as four steps. Screen readers hear the words when
 * they change, and with the field, which is described by its hint.
 */
export const Strength: StoryObj<PasswordFieldProps> = {
  render: () => <NewPassword />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const field = canvas.getByLabelText('New password');
    await userEvent.type(field, 'abc');
    await expect(canvas.getByRole('status')).toHaveTextContent('Too easy to guess');
    await userEvent.type(field, ' correct horse battery');
    await expect(canvas.getByRole('status')).toHaveTextContent('Strong.');
    await expect(field).toHaveAccessibleDescription(/Strong\./u);
  }),
};

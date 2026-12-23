/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import {
  FormField,
  Select,
  Stack,
  TextArea,
  TextField,
  type FormFieldProps,
} from '@soroe/ui/preact';

import { inEnglish } from './language';

/**
 * フォームの 1 項目です。ラベル・説明・エラーを、入力欄と結びます。
 *
 * - `children` は入力欄を描く関数。渡される値を、そのまま入力欄に広げる
 * - `hint` は間違える前に読む説明、`error` は使えない理由と直し方。`error` があると、欄も赤くなる
 * - 必須の項目は、`required` にその言葉（「必須」など）を渡す。`*` だけにしない
 * - `error` は、出たときに読み上げられる。送って失敗したときは、最初に直す欄へフォーカスも移す
 * - 続けて並べるときは `Stack` に入れる
 */
const meta: Meta<FormFieldProps> = {
  title: '部品/FormField',
  component: FormField,
  subcomponents: { Select, TextArea },
  args: {
    label: 'Name',
    hint: 'Shown in the sidebar.',
    children: (control) => <TextField {...control} />,
  },
  argTypes: { children: { control: false } },
};
export default meta;

export const Default: StoryObj<FormFieldProps> = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    const field = canvas.getByRole('textbox', { name: 'Name' });
    await expect(field).toHaveAccessibleDescription('Shown in the sidebar.');
    await userEvent.click(canvas.getByText('Name'));
    await expect(field).toHaveFocus();
  }),
};
export const Required: StoryObj<FormFieldProps> = {
  args: { required: 'Required' },
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('textbox', { name: /^Name/u })).toBeRequired();
  }),
};
export const WithError: StoryObj<FormFieldProps> = {
  args: { error: 'The name is taken. Choose another one.' },
  play: inEnglish(async ({ canvas }) => {
    const field = canvas.getByRole('textbox', { name: 'Name' });
    await expect(field).toBeInvalid();
    await expect(field).toHaveAccessibleDescription(
      'Shown in the sidebar. The name is taken. Choose another one.',
    );
  }),
};
export const EveryControl: StoryObj<FormFieldProps> = {
  render: () => (
    <Stack>
      <FormField label="Title">{(control) => <TextField {...control} />}</FormField>
      <FormField label="Kind">
        {(control) => (
          <Select {...control}>
            <option>Component</option>
            <option>Page</option>
          </Select>
        )}
      </FormField>
      <FormField label="Notes">{(control) => <TextArea {...control} />}</FormField>
      <FormField label="Data" hint="JSON" error="Line 1: a comma is missing.">
        {(control) => <TextArea {...control} code defaultValue="[1 2]" />}
      </FormField>
    </Stack>
  ),
};

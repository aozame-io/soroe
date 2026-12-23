/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import {
  FileField,
  Fieldset,
  FormField,
  Stack,
  TextField,
  type FieldsetProps,
} from '@soroe/ui/preact';

import { inEnglish } from './language';

/**
 * 一緒に答える項目を、見える題でまとめます。中の欄に入ると、題も読まれます。
 *
 * - `Choices` に見える質問を付けるときも、これで包む
 * - 1 つの欄だけの説明とエラーは `FormField`、いくつかの欄にまたがるものはここに書く
 * - ファイルは `FileField`。ボタンと言葉はブラウザーのもので、使う人の言語になる
 */
const meta: Meta<FieldsetProps> = {
  title: '部品/Fieldset',
  component: Fieldset,
  subcomponents: { FileField },
  args: {
    legend: 'Period',
    children: (
      <Stack>
        <FormField label="From">{(control) => <TextField {...control} />}</FormField>
        <FormField label="To">{(control) => <TextField {...control} />}</FormField>
      </Stack>
    ),
  },
  argTypes: { children: { control: false } },
};
export default meta;

export const Default: StoryObj<FieldsetProps> = {
  args: { hint: 'At most one year.', error: 'It ends before it starts.' },
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('group', { name: 'Period' })).toHaveAccessibleDescription(
      'At most one year. It ends before it starts.',
    );
  }),
};
export const Disabled: StoryObj<FieldsetProps> = {
  args: { disabled: true },
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('textbox', { name: 'To' })).toBeDisabled();
  }),
};
export const Files: StoryObj<FieldsetProps> = {
  args: {
    legend: 'Attachments',
    children: (
      <FormField label="Pictures" hint="PNG or JPEG.">
        {(control) => <FileField {...control} accept="image/png,image/jpeg" multiple />}
      </FormField>
    ),
  },
  play: inEnglish(async ({ canvas, userEvent }) => {
    const field = canvas.getByLabelText('Pictures');
    await userEvent.upload(field, new File(['x'], 'a.png', { type: 'image/png' }));
    await expect(field).toHaveProperty('files.length', 1);
  }),
};

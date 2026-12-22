import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';
import {
  choice,
  choices,
  h,
  selectField,
  setInvalid,
  switchField,
  textArea,
  textField,
} from '@soroe/ui';

type Args = { onChange: (value: unknown) => void };

/**
 * 入力欄。どれも名前が要ります（`<label for>` か `aria-label`）。
 *
 * - すぐ効く入・切は `switchField`、いくつか選ぶなら `choice` のチェックボックス
 * - 5 つくらいまでは `choices` で並べ、それより多ければ `selectField`
 * - 間違いは `setInvalid` で示し、理由を `errorBox` で添える
 * - プレースホルダーを名前の代わりにしない
 */
const meta: Meta<Args> = { title: '部品/Field', args: { onChange: fn() } };
export default meta;

export const Text: StoryObj<Args> = {
  render: () => textField({ 'aria-label': 'label', value: 'Button' }),
};

export const Code: StoryObj<Args> = {
  render: () => textArea({ 'aria-label': 'items', value: '{ "a": 1 }' }, true),
};

export const Invalid: StoryObj<Args> = {
  render: () => {
    const field = textArea({ 'aria-label': 'items', value: '{ "a": ' }, true);
    setInvalid(field, true);
    return field;
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox')).toBeInvalid();
  },
};

export const Select: StoryObj<Args> = {
  render: () =>
    selectField({ 'aria-label': 'size' }, h('option', null, 'small'), h('option', null, 'large')),
};

export const Switch: StoryObj<Args> = {
  render: ({ onChange }) => switchField({ label: 'Autoplay', checked: false, onChange }),
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('switch', { name: 'Autoplay' }));
    await expect(args.onChange).toHaveBeenCalledWith(true);
  },
};

export const Choices: StoryObj<Args> = {
  render: ({ onChange }) =>
    choices(
      { role: 'radiogroup', label: 'Language' },
      choice({ type: 'radio', name: 'lang', label: 'English', checked: true, onChange }),
      choice({
        type: 'radio',
        name: 'lang',
        label: '日本語',
        lang: 'ja',
        checked: false,
        onChange,
      }),
    ),
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('radio', { name: '日本語' }));
    await expect(args.onChange).toHaveBeenCalledWith(true);
  },
};

export const InlineChoices: StoryObj<Args> = {
  render: ({ onChange }) =>
    choices(
      { inline: true, role: 'group', label: 'Checks' },
      choice({ type: 'checkbox', label: 'Interactions', checked: true, onChange }),
      choice({ type: 'checkbox', label: 'Accessibility', checked: false, onChange }),
    ),
};

/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';

import { useState } from '#jsx';

import { ColorPicker, type ColorPickerProps } from '../index';

/**
 * 色相・あざやかさ・明るさ、または色の番号で、好きな色を選びます。
 *
 * - 決まった数色から選ぶだけなら `ListBox` か `Choices` にし、色の名前も書く
 * - 平らな面をつまんで選ぶ形は、キーボードと読み上げで使いにくいので作っていない
 * - 選んだ色の上に文字を置くなら、読める濃さかどうかも確かめる
 */
const meta: Meta<ColorPickerProps> = {
  title: '部品/ColorPicker',
  component: ColorPicker,
  args: {
    label: 'Accent color',
    value: '#5b5bd6',
    partLabels: { h: 'Hue', s: 'Saturation', v: 'Brightness', hex: 'Hex' },
    swatches: [
      { value: '#5b5bd6', title: 'Indigo' },
      { value: '#0f7b4d', title: 'Green' },
      { value: '#c2410c', title: 'Orange' },
    ],
  },
};
export default meta;

function Accent({ value: first, ...props }: ColorPickerProps) {
  const [value, setValue] = useState(first);
  return <ColorPicker {...props} value={value} onChange={setValue} />;
}

export const Default: StoryObj<ColorPickerProps> = {
  render: (args) => <Accent {...args} />,
  play: async ({ canvas, userEvent }) => {
    const hex = canvas.getByRole('textbox', { name: 'Hex' });
    await userEvent.click(canvas.getByRole('button', { name: 'Green' }));
    await waitFor(() => expect(hex).toHaveValue('#0f7b4d'));
    await userEvent.clear(hex);
    await userEvent.type(hex, '#f80');
    await userEvent.tab();
    await waitFor(() => expect(hex).toHaveValue('#ff8800'));
    await expect(canvas.getByRole('slider', { name: 'Hue' })).toHaveValue('32');
  },
};

/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import { ColorPicker, type ColorPickerProps } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

/**
 * Choose any color by hue, saturation and lightness, or by its code.
 *
 * - To choose from a few fixed colors, use `ListBox` or `Choices`, and write the names of the
 *   colors
 * - For a wheel, a square to point in, swatches alone or a see-through color, put the parts into a
 *   `ColorGroup`
 * - If text goes on the color, check that it can be read
 */
const meta: Meta<ColorPickerProps> = {
  title: 'Components/ColorPicker',
  component: ColorPicker,
  args: {
    label: 'Accent color',
    value: '#5b5bd6',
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
  play: inEnglish(async ({ canvas, userEvent }) => {
    const hex = canvas.getByRole('textbox', { name: 'Color code' });
    await userEvent.click(canvas.getByRole('button', { name: 'Green' }));
    await waitFor(() => expect(hex).toHaveValue('#0f7b4d'));
    await userEvent.clear(hex);
    await userEvent.type(hex, '#f80');
    await userEvent.tab();
    await waitFor(() => expect(hex).toHaveValue('#ff8800'));
    await expect(canvas.getByRole('slider', { name: 'Hue' })).toHaveValue('32');
  }),
};

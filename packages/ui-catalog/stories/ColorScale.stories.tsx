/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import {
  ColorContrast,
  ColorGroup,
  ColorHarmony,
  ColorInput,
  ColorPlane,
  ColorScale,
  ColorSlider,
  type ColorScaleProps,
} from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

/**
 * The colors made from one color, for building a theme: `ColorScale` gives its lighter and darker
 * steps, `ColorHarmony` the colors that go with it, and `ColorContrast` says whether text in it can
 * be read. Each of them works alone with `value`, and in a `ColorGroup` it follows the color there.
 *
 * - Every color is shown with its code, and the contrast with words and a mark: never by color alone
 * - The steps are even for the eye, so step 3 of two colors is about as light
 * - `colorScale`, `colorHarmony` and `contrastOf` give the same as plain values, without a screen
 * - Check text on a color with `ColorContrast` before the color goes into a theme
 */
const meta: Meta<ColorScaleProps> = {
  title: 'Components/ColorScale',
  component: ColorScale,
  subcomponents: { ColorHarmony, ColorContrast },
  args: { label: 'Shades of the accent color', value: '#5b5bd6' },
};
export default meta;
type Story = StoryObj<ColorScaleProps>;

/** Eleven steps from the lightest to the darkest. The color itself is one of them, and is marked. */
export const Steps: Story = {};

/** Fewer steps. */
export const FiveSteps: Story = { args: { steps: 5 } };

/** The colors that go with a color, with a list to choose how they are found. */
export const Harmony: Story = {
  render: ({ value = '#5b5bd6' }) => (
    <ColorHarmony
      value={value}
      kinds={['complementary', 'analogous', 'triadic', 'splitComplementary', 'square']}
    />
  ),
  play: inEnglish(async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('list', { name: 'Complementary' })).toHaveTextContent('#d6d65b');
    await userEvent.selectOptions(canvas.getByRole('combobox', { name: 'Harmony' }), 'triadic');
    await waitFor(() =>
      expect(canvas.getByRole('list', { name: 'Triadic' })).toHaveTextContent('#d65b5b'),
    );
  }),
};

/** Whether text in the color can be read on white, and the other way around. */
export const Contrast: Story = {
  render: ({ value = '#5b5bd6' }) => (
    <div style={{ display: 'grid', gap: '1.5rem', maxWidth: '16rem' }}>
      <ColorContrast value={value} against="#ffffff" label="Accent on white" />
      <ColorContrast value={value} against="#ffffff" behind label="White on accent" />
      <ColorContrast value="#9ea8fa" against="#ffffff" label="Light accent on white" />
    </div>
  ),
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('group', { name: 'Accent on white' })).toHaveTextContent(
      '5.36:1',
    );
  }),
};

function Tool({ value: first = '#5b5bd6', label, steps = 11 }: ColorScaleProps) {
  const [value, setValue] = useState(first);
  return (
    <ColorGroup label="Accent color" value={value} onChange={setValue} style={{ width: '20rem' }}>
      <ColorPlane />
      <ColorSlider channel="hue" />
      <ColorInput />
      <ColorScale label={label} steps={steps} />
      <ColorHarmony kind="analogous" />
      <ColorContrast against="#ffffff" />
    </ColorGroup>
  );
}

/** With a picker in one group: the steps, the harmony and the contrast follow the color chosen. */
export const WithPicker: Story = {
  render: (args) => <Tool {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /^9 /u }));
    await waitFor(() =>
      expect(canvas.getByRole('textbox', { name: 'Color code' })).toHaveValue('#353091'),
    );
  }),
};

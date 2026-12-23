/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import {
  ColorDisc,
  ColorEyeDropper,
  ColorGroup,
  ColorInput,
  ColorPlane,
  ColorPopover,
  ColorSample,
  ColorSlider,
  ColorSwatches,
  ColorTriangle,
  ColorWheel,
  Stack,
  type ColorGroupProps,
} from '@soroe/ui/preact';

import { useState, type ReactNode } from '#jsx';

import { inEnglish } from './language';

/**
 * A color picker out of the parts you put in. All parts in a group show one color and move
 * together, so any mix of them works: a wheel with a square in it, a disc with a slider, swatches
 * with a field.
 *
 * - `ColorPicker` is the ready-made one with three sliders; use the parts when it has to look or
 *   work another way
 * - Every shape is also moved with the arrow keys, and says its values to screen readers
 * - Keep a `ColorInput` in the mix where the exact color matters: a shape alone is not exact
 * - Give swatches names: a color alone says nothing to someone who cannot tell it apart
 */
const meta: Meta<ColorGroupProps> = {
  title: 'Components/ColorGroup',
  component: ColorGroup,
  subcomponents: {
    ColorWheel,
    ColorPlane,
    ColorDisc,
    ColorTriangle,
    ColorSlider,
    ColorSwatches,
    ColorInput,
    ColorSample,
    ColorEyeDropper,
    ColorPopover,
  },
  args: { label: 'Accent color', value: '#5b5bd6' },
};
export default meta;
type Story = StoryObj<ColorGroupProps>;

const SWATCHES = [
  { value: '#5b5bd6', title: 'Indigo' },
  { value: '#0f7b4d', title: 'Green' },
  { value: '#c2410c', title: 'Orange' },
  { value: '#be185d', title: 'Pink' },
  { value: '#0369a1', title: 'Blue' },
  { value: '#1f2937', title: 'Ink' },
];

function Held({ value: first, children, ...props }: ColorGroupProps) {
  const [value, setValue] = useState(first);
  return (
    <ColorGroup {...props} value={value} onChange={setValue}>
      {children}
    </ColorGroup>
  );
}
const held = (children: ReactNode) => (args: ColorGroupProps) => <Held {...args}>{children}</Held>;

/** A square for the saturation and the brightness, with the hue below it. */
export const PlaneAndHue: Story = {
  render: held(
    <>
      <ColorPlane />
      <ColorSlider channel="hue" />
      <ColorInput />
    </>,
  ),
  play: inEnglish(async ({ canvas, userEvent }) => {
    const hex = canvas.getByRole('textbox', { name: 'Color code' });
    const saturation = canvas.getByRole('slider', { name: 'Saturation' });
    saturation.focus();
    await userEvent.keyboard('{ArrowRight}{ArrowUp}');
    await waitFor(() => expect(hex).toHaveValue('#5b5bd9'));
    await userEvent.clear(hex);
    await userEvent.type(hex, 'rgb(255 136 0)');
    await waitFor(() => expect(canvas.getByRole('slider', { name: 'Hue' })).toHaveValue('32'));
  }),
};

/** The hues in a ring, and a square inside it. */
export const WheelWithPlane: Story = {
  render: held(
    <>
      <ColorWheel>
        <ColorPlane />
      </ColorWheel>
      <ColorInput />
    </>,
  ),
};

/** The hues in a ring, and a triangle inside it: the hue at the top, white and black below. */
export const WheelWithTriangle: Story = {
  render: held(
    <>
      <ColorWheel>
        <ColorTriangle />
      </ColorWheel>
      <ColorInput />
    </>,
  ),
};

/** The hue and the saturation on one disc, the brightness beside it. */
export const DiscAndBrightness: Story = {
  render: held(
    <>
      <ColorDisc />
      <ColorSlider channel="brightness" />
      <ColorInput />
    </>,
  ),
};

/** Only a few colors to take. This part also works without a group. */
export const SwatchesOnly: Story = {
  render: held(<ColorSwatches label="Label colors" swatches={SWATCHES} />),
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('radio', { name: 'Green' }));
    await waitFor(() => expect(canvas.getByRole('radio', { name: 'Green' })).toBeChecked());
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(canvas.getByRole('radio', { name: 'Orange' })).toBeChecked());
    await expect(canvas.getByRole('radio', { name: 'Orange' })).toHaveFocus();
  }),
};

/** A color that lets through what is behind it: `alpha`, and a slider for it. */
export const WithOpacity: Story = {
  args: { alpha: true, value: '#5b5bd6b3' },
  render: held(
    <>
      <ColorPlane />
      <ColorSlider channel="hue" />
      <ColorSlider channel="alpha" />
      <ColorSample />
      <ColorInput />
    </>,
  ),
};

/** Sliders for red, green and blue, and the color written in a format to choose. */
export const ChannelsAndFormats: Story = {
  render: held(
    <>
      <ColorSample />
      <ColorSlider channel="red" />
      <ColorSlider channel="green" />
      <ColorSlider channel="blue" />
      <ColorInput formats={['hex', 'rgb', 'hsl', 'oklch']} />
    </>,
  ),
};

/** Everything at once: a shape, sliders, the eyedropper where the browser has one, and swatches. */
export const Full: Story = {
  args: { alpha: true },
  render: held(
    <>
      <ColorPlane />
      <ColorSlider channel="hue" />
      <ColorSlider channel="alpha" />
      <Stack row gap="s">
        <ColorEyeDropper />
        <ColorInput formats={['hex', 'rgb', 'hsl', 'oklch']} />
      </Stack>
      <ColorSwatches label="Brand colors" swatches={SWATCHES} />
    </>,
  ),
};

function InPopover({ value: first, ...props }: ColorGroupProps) {
  const [value, setValue] = useState(first);
  return (
    <ColorPopover {...props} value={value} onChange={setValue} labelled>
      <ColorWheel>
        <ColorPlane />
      </ColorWheel>
      <ColorInput />
      <ColorSwatches label="Brand colors" swatches={SWATCHES} />
    </ColorPopover>
  );
}

/** A small button that opens the picker: `ColorPopover` takes the place of the group. */
export const Compact: Story = {
  render: (args) => <InPopover {...args} />,
};

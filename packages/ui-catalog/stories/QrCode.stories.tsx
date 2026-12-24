/** @jsxImportSource #jsx */
import { HeartIcon } from '@soroe/icons';
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import { Link, QrCode, Stack, type QrCodeProps } from '@soroe/ui/preact';

import { CodeMaker } from './codes/codeMaker';
import { inEnglish } from './language';

const MENU = 'https://example.com/menu';

/**
 * Turns a text into a QR code, for a phone to read. Nothing is sent anywhere: the code is worked out
 * on the page, and on a server too.
 *
 * - It is black on white in the dark theme too, because readers need that
 * - Keep it at least 2 cm wide on paper and 120 pixels on a screen
 * - Put the address beside it as a link, for those who are on the phone already or cannot see the code
 * - `qrCodeSvg` and `codeImage` make the same code as a file
 */
const meta: Meta<QrCodeProps> = {
  title: 'Components/QrCode',
  component: QrCode,
  args: { value: MENU, label: 'Code for the menu' },
  argTypes: {
    logo: { control: false },
    errors: { control: false },
  },
};
export default meta;

export const Default: StoryObj<QrCodeProps> = {
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('img', { name: 'Code for the menu' })).toBeVisible();
  }),
};

/** The same place as a link, for those who need no camera. */
export const WithLink: StoryObj<QrCodeProps> = {
  render: (args) => (
    <Stack>
      <QrCode {...args} />
      <Link href={MENU}>example.com/menu</Link>
    </Stack>
  ),
};

/** `logo` puts a picture in the middle. It covers a part of the code, so the code becomes as strong as it can. */
export const WithLogo: StoryObj<QrCodeProps> = {
  args: { width: 200, logo: <HeartIcon size={32} /> },
};

/** With nothing in it, or with more than one code can hold, the reason stands in its place. Other words go in `errors`. */
export const NoCode: StoryObj<QrCodeProps> = {
  args: { value: '' },
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByText('There is nothing to make a code of yet.')).toBeVisible();
    await expect(canvas.queryByRole('img')).toBeNull();
  }),
};

/** A page to make codes on: type, see the code, then copy it or save it as a PNG or an SVG. */
export const MakeAndSave: StoryObj<QrCodeProps> = {
  render: () => <CodeMaker />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const field = canvas.getByRole('textbox', { name: 'What it holds' });
    await userEvent.clear(field);
    await expect(canvas.getByRole('button', { name: 'Save as PNG' })).toBeDisabled();
    await userEvent.type(field, '490123456789');
    await userEvent.selectOptions(canvas.getByRole('combobox', { name: 'Kind' }), 'ean_13');
    await expect(canvas.getByRole('img', { name: 'Barcode 4901234567894' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Save as PNG' })).toBeEnabled();
  }),
};

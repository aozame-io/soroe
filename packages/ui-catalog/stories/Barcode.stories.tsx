/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import { Barcode, DataList, type BarcodeProps } from '@soroe/ui/preact';

import { inEnglish } from './language';

/**
 * Turns a value into a barcode, for a scanner: products, parcels, member cards, shelves.
 *
 * - `kind` depends on who reads it. The names are those of the browser's `BarcodeDetector`
 * - The last digit of a product code is worked out when it is left out, and checked when it is there
 * - It is black on white in the dark theme too, with the light edge that scanners need
 * - `barcodeSvg` and `codeImage` make the same code as a file
 */
const meta: Meta<BarcodeProps> = {
  title: 'Components/Barcode',
  component: Barcode,
  args: { value: '4901234567894', kind: 'ean_13' },
  argTypes: {
    errors: { control: false },
  },
};
export default meta;

export const Default: StoryObj<BarcodeProps> = {
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('img', { name: 'Barcode 4901234567894' })).toBeVisible();
  }),
};

/** `ean_13`, `ean_8` and `upc_a` are for products, `itf` for boxes, `codabar` for parcels and libraries. `code_128` takes any ASCII text. */
export const Kinds: StoryObj<BarcodeProps> = {
  render: () => (
    <DataList
      items={[
        { name: 'code_128', value: <Barcode value="Order-1024" /> },
        { name: 'ean_13', value: <Barcode value="4901234567894" kind="ean_13" /> },
        { name: 'ean_8', value: <Barcode value="49123456" kind="ean_8" /> },
        { name: 'upc_a', value: <Barcode value="012345678905" kind="upc_a" /> },
        { name: 'code_39', value: <Barcode value="SHELF-12" kind="code_39" /> },
        { name: 'itf', value: <Barcode value="14901234567891" kind="itf" /> },
        { name: 'codabar', value: <Barcode value="A123456789A" kind="codabar" /> },
      ]}
    />
  ),
};

/** Without the value in letters, low, and with thin bars: for a place where the number is shown already. */
export const Small: StoryObj<BarcodeProps> = {
  args: { value: 'M-204816', kind: 'code_128', showValue: false, height: 32, barWidth: 1 },
};

/** A digit was typed wrong, so the last one does not match. The reason stands in place of the code. */
export const WrongNumber: StoryObj<BarcodeProps> = {
  args: { value: '4901234567893' },
  play: inEnglish(async ({ canvas }) => {
    await expect(
      canvas.getByText('The last digit does not match the others. Check the number.'),
    ).toBeVisible();
    await expect(canvas.queryByRole('img')).toBeNull();
  }),
};

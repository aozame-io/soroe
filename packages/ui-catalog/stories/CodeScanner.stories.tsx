/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import { CodeScanner, type CodeScannerProps } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';
import { standInReader, TEXT, ticketCamera } from './standInCamera';

/**
 * Reads a QR code or a barcode with the camera of the device: a ticket, a product, a parcel.
 *
 * - `onScan` hands the `text` and the `kind` to the app. Anyone can print a code, so check the text
 *   before you open an address
 * - The camera goes off after the first code. With `continuous` it stays on for the next one
 * - Name the `kinds` you expect: fewer are read faster, and with fewer mistakes
 * - Chrome on Android and on a Mac reads codes by itself. For the other browsers, such as every one
 *   on an iPhone, `loadDetector` loads a reader. The guide shows how
 *
 * The stories do not use your camera: a drawing of a ticket stands in for it.
 */
const meta: Meta<CodeScannerProps> = {
  title: 'Components/CodeScanner',
  component: CodeScanner,
  args: {
    label: 'Ticket',
    kinds: ['qr_code'],
    source: ticketCamera,
    loadDetector: standInReader,
  },
  argTypes: {
    onScan: { control: false },
    onError: { control: false },
    errors: { control: false },
    source: { control: false },
    loadDetector: { control: false },
  },
};
export default meta;

function Read(props: CodeScannerProps) {
  const [told, setTold] = useState('');
  return (
    <div>
      <CodeScanner {...props} onScan={({ text, kind }) => setTold(`${text} (${kind})`)} />
      <p>{told}</p>
    </div>
  );
}

export const Default: StoryObj<CodeScannerProps> = {
  render: (args) => <Read {...args} />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Scan a code' }));
    await expect(await canvas.findByText(`${TEXT} (qr_code)`)).toBeVisible();
    await expect(canvas.getByRole('status')).toHaveTextContent(`Read: ${TEXT}`);
    // The camera is off, and the next code is one press away
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Scan a code' })).toHaveFocus());
  }),
};

/** With `continuous` it stays on, for one product after the other. */
export const Continuous: StoryObj<CodeScannerProps> = {
  args: { continuous: true, autoStart: true },
  render: (args) => <Read {...args} />,
  play: inEnglish(async ({ canvas }) => {
    await expect(await canvas.findByText(`${TEXT} (qr_code)`)).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Cancel' })).toBeVisible();
  }),
};

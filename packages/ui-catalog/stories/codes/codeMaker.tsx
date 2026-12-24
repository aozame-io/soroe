/** @jsxImportSource #jsx */
import {
  Barcode,
  barcodeError,
  barcodeSvg,
  Button,
  codeImage,
  CopyButton,
  FormField,
  QrCode,
  qrCodeError,
  qrCodeSvg,
  saveFile,
  Select,
  Stack,
  TextField,
  type BarcodeKind,
} from '@soroe/ui/preact';

import { useState } from '#jsx';

const KINDS: readonly { value: BarcodeKind | 'qr_code'; title: string }[] = [
  { value: 'qr_code', title: 'QR code' },
  { value: 'code_128', title: 'Code 128' },
  { value: 'ean_13', title: 'EAN-13 (JAN)' },
  { value: 'ean_8', title: 'EAN-8 (JAN)' },
  { value: 'upc_a', title: 'UPC-A' },
  { value: 'code_39', title: 'Code 39' },
  { value: 'itf', title: 'ITF' },
  { value: 'codabar', title: 'Codabar (NW-7)' },
];

/** Type a text, see its code, and copy or save it. */
export function CodeMaker() {
  const [value, setValue] = useState('https://example.com/menu');
  const [kind, setKind] = useState<BarcodeKind | 'qr_code'>('qr_code');
  const isQr = kind === 'qr_code';
  const error = isQr ? qrCodeError(value) : barcodeError(value, kind);
  const svg = (): string => (isQr ? qrCodeSvg(value) : barcodeSvg(value, { kind }));
  const png = (): Promise<Blob> => codeImage(svg());
  const savePng = async (): Promise<void> => saveFile(await png(), 'code.png');
  return (
    <Stack>
      <FormField id="code-value" label="What it holds">
        {(control) => (
          <TextField
            {...control}
            value={value}
            onInput={(event: { currentTarget: HTMLInputElement }) =>
              setValue(event.currentTarget.value)
            }
          />
        )}
      </FormField>
      <FormField id="code-kind" label="Kind">
        {(control) => (
          <Select
            {...control}
            value={kind}
            onChange={(event: { currentTarget: HTMLSelectElement }) =>
              setKind(KINDS[event.currentTarget.selectedIndex]?.value ?? 'qr_code')
            }
          >
            {KINDS.map(({ value: name, title }) => (
              <option key={name} value={name} selected={name === kind}>
                {title}
              </option>
            ))}
          </Select>
        )}
      </FormField>
      {isQr ? <QrCode value={value} /> : <Barcode value={value} kind={kind} />}
      {error === undefined ? <CopyButton image={png} label="Copy the picture" /> : null}
      <Stack row>
        <Button disabled={error !== undefined} onClick={() => void savePng()}>
          Save as PNG
        </Button>
        <Button
          disabled={error !== undefined}
          onClick={() => saveFile(new Blob([svg()], { type: 'image/svg+xml' }), 'code.svg')}
        >
          Save as SVG
        </Button>
      </Stack>
    </Stack>
  );
}

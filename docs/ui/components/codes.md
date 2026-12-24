# QR codes and barcodes

`QrCode` and `Barcode` turn a text into a code. It is worked out where the page is drawn, on a server too, and the text is
sent nowhere. To read codes with a camera is another matter: these components only make them.

```tsx file=src/MenuCode.tsx live
import { Link, QrCode } from '@soroe/ui/react';

export default function MenuCode() {
  return (
    <div>
      <QrCode value="https://example.com/menu" label="Code for the menu" />
      <p>
        <Link href="https://example.com/menu">example.com/menu</Link>
      </p>
    </div>
  );
}
```

- A code is black on white in the dark theme too. Many readers do not find a light code on a dark page
- Put the address beside it as a link: for those who are on the phone already, and for those who cannot see the code
- Say with `label` what the code is for. Screen readers say it as the name of the picture
- Keep it at least 120 pixels wide on a screen and 2 cm on paper. A shorter text makes larger cells, which are easier to
  read
- On a narrow page the code becomes smaller by itself. Try a long one with a phone at the size it has there

<!-- props: QrCode -->

## A logo in the middle

`logo` puts a picture on the code. It covers about a sixteenth, and `level` becomes `H`, the strongest, to make up for
it. Give a square picture that is still clear when it is small, and try the code with a few phones before you print it.
`qrCodeSvg` makes the code without the logo.

## Barcodes

```tsx file=src/Product.tsx live
import { Barcode } from '@soroe/ui/react';

export default function Product() {
  return <Barcode value="4901234567894" kind="ean_13" />;
}
```

Which `kind` is right depends on who reads it. The names are those of the browser's `BarcodeDetector`.

- `code_128`, when `kind` is left out: any ASCII text, for your own numbers on member cards, tickets and shelves
- `ean_13` (JAN) and `ean_8`, and `upc_a` in North America: products in shops. The numbers are given out by GS1: do not make
  up your own
- `itf`: an even number of digits, on boxes. For ITF-14, give all 14 digits, with the check digit
- `codabar` (NW-7): digits and `-$:/.+`, on parcels and in libraries. `A` is put at both ends unless the value has its own
  letters from `A` to `D` there
- `code_39`: digits, capital letters and `-. $/+%`, in factories

GS1-128, which is on bills to pay in shops, is not there: its codes need marks that `code_128` does not add here.

`barWidth` is the width of the narrowest bar. Whole numbers stay sharp on every screen, and `2` is a good size for
scanners. The code never becomes wider than its place, so give a long value enough room.

<!-- props: Barcode -->

## When there is no code

The reason stands in place of the code: the value is empty, too long, or not right for the `kind`. `errors` gives other
words. To know it before, for a field in a form, ask `qrCodeError(value)` or `barcodeError(value, kind)`. Each gives
`undefined` when all is well, or one of these words:

- `empty`: there is no value
- `characters`: the kind does not have one of the characters
- `length`: the kind takes another number of digits
- `checkDigit`: the last digit does not follow from the others, so one of them is wrong
- `tooLong`: more than one code can hold

## As a file

`qrCodeSvg` and `barcodeSvg` give the same code as the text of an SVG file, for print, an email or a PDF. They need no
browser, and throw where the functions above give a reason. `codeImage` draws such an SVG as a PNG, in the browser, and
`saveFile` hands a file to the browser to save.

```tsx file=src/SaveCode.tsx live
import { Button, codeImage, CopyButton, qrCodeSvg, saveFile } from '@soroe/ui/react';

export default function SaveCode({ value = 'https://example.com/menu' }: { value?: string }) {
  const png = () => codeImage(qrCodeSvg(value), 1024);
  return (
    <div>
      <CopyButton label="Copy the code" image={png} />{' '}
      <Button onClick={async () => saveFile(await png(), 'menu.png')}>Save as PNG</Button>
    </div>
  );
}
```

QR Code is a registered trademark of DENSO WAVE INCORPORATED.

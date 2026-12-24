# Camera

`PhotoCamera` takes a photo, and `CodeScanner` reads QR codes and barcodes. Both work in the browser and send nothing
anywhere: the photo and the text go to the app.

## Take a photo

```tsx file=src/ReceiptPhoto.tsx
import { PhotoCamera, type Photo } from '@soroe/ui/react';

export default function ReceiptPhoto() {
  const upload = async ({ blob }: Photo) => {
    const form = new FormData();
    form.append('receipt', blob, 'receipt.jpg');
    await fetch('/receipts', { method: 'POST', body: form });
  };
  return (
    <div>
      <PhotoCamera label="Receipt" onPhoto={(photo) => void upload(photo)} />
      <input type="file" accept="image/*" aria-label="Or choose a file" />
    </div>
  );
}
```

- The browser asks for the camera after a press, the first time. With `autoStart` it asks as soon as the component is on the
  page: use that in a dialog that a press on a button opened
- The person looks at the photo, then uses it or takes it again. With `continuous` each photo goes to `onPhoto` at once, and
  the camera stays on
- The camera at the back comes first. `side="front"` begins with the one that looks at the person, which shows as a mirror.
  The photo is not mirrored, so that text in it can be read
- The buttons for the light and for another camera show only where the device has them
- The camera goes off when the person closes it, when a photo is used, and when the component leaves the page
- Always leave another way, such as the file field above: people say no, and some computers have no camera

<!-- props: PhotoCamera -->

A `Photo` has the `blob`, its `width` and its `height`. It is a picture out of the video, 1,920 by 1,080 pixels where the camera
gives that much, and says nothing of where it was taken. When you need every pixel of a phone's camera, use
`<input type="file" accept="image/*" capture="environment">`, which opens the camera app of the phone.

For the picture of a person, [`AvatarUpload`](./cropping.md) has a camera of its own, and cuts the photo too.

## Read a code

Only some browsers read codes by themselves: Chrome on Android, and Chrome and Edge on a Mac. Chrome and Edge on Windows,
Firefox, and every browser on an iPhone do not. For those, load a reader. This one uses
[barcode-detector](https://github.com/Sec-ant/barcode-detector) (MIT), which brings about 1 MB of WebAssembly:

```sh
bun add barcode-detector
```

```tsx nocheck
import { CodeScanner, type CodeKind } from '@soroe/ui/react';

const loadDetector = async (kinds: CodeKind[]) => {
  const { BarcodeDetector } = await import('barcode-detector/ponyfill');
  return new BarcodeDetector({ formats: kinds });
};

export default function Ticket({ onTicket }: { onTicket: (number: string) => void }) {
  return (
    <CodeScanner
      label="Ticket"
      kinds={['qr_code']}
      loadDetector={loadDetector}
      onScan={({ text }) => onTicket(text)}
    />
  );
}
```

- `loadDetector` is called only where the browser has no reader, or does not know one of the `kinds`
- barcode-detector fetches its WebAssembly from a public server (jsDelivr) unless you say otherwise. To serve it yourself,
  copy `zxing_reader.wasm` out of its package `zxing-wasm`, and give the address to
  [`prepareZXingModule`](https://github.com/Sec-ant/barcode-detector#preparezxingmodule)
- Without `loadDetector`, those browsers say that codes cannot be read, and do not ask for the camera

<!-- props: CodeScanner -->

### What was read

`onScan` gets the `text` and the `kind`. **Anyone can print a code**, so treat the text as you treat what a stranger types: check
that it looks like one of your numbers, and show an address before you open it.

Name the `kinds` you expect. Fewer are read faster, and with fewer mistakes:

| Where                    | `kinds`                                                |
| ------------------------ | ------------------------------------------------------ |
| Tickets, links, payments | `qr_code`, `aztec`, `pdf417`                           |
| Goods in a shop          | `ean_13`, `ean_8`, `upc_a`, `upc_e`                    |
| Parcels and storage      | `code_128`, `code_39`, `code_93`, `itf`, `data_matrix` |
| Libraries, blood banks   | `codabar`                                              |

Left out, it looks for `qr_code`, `ean_13`, `ean_8`, `upc_a`, `upc_e` and `code_128`. Some browsers call a `upc_a` an `ean_13` that
begins with 0.

- When there are several codes, the one nearest to the middle counts
- `codabar`, `code_39` and `itf` have a weak check or none, so they count once they are read the same twice
- With `continuous` the camera stays on. A code that stays in sight counts once, and again after it was gone for 2 seconds

### A code in a file

`readCodes` reads a picture that is there already, such as a screenshot of a ticket. It gives a list, which is empty when there
is no code in it.

```tsx file=src/TicketFile.tsx
import { readCodes, type ReadOptions } from '@soroe/ui/react';
import { useState } from 'react';

export default function TicketFile({ loadDetector }: Pick<ReadOptions, 'loadDetector'>) {
  const [said, setSaid] = useState('');
  const read = async (file: File) => {
    try {
      const [code] = await readCodes(file, { kinds: ['qr_code'], loadDetector });
      setSaid(code ? code.text : 'There is no code in this picture.');
    } catch {
      setSaid('This file cannot be read.');
    }
  };
  return (
    <div>
      <input
        type="file"
        accept="image/*"
        aria-label="Picture of the ticket"
        onChange={(e) => {
          const file = e.currentTarget.files?.[0];
          if (file) void read(file);
        }}
      />
      <p role="status">{said}</p>
    </div>
  );
}
```

## When there is no camera

The reason shows below the picture as an alert, with what to do next. `onError` gets it as one of these words, and `errors`
puts other text in its place:

- `denied`: the person, or a setting of the browser or of the device, said no
- `missing`: the device has no camera
- `busy`: another app uses it, or it was unplugged
- `unsupported`: the page is not on `https` (or `localhost`), or the browser gives no camera
- `failed`: it did not start, for another reason
- `noReader`, only from `CodeScanner`: the browser reads no codes, and `loadDetector` is missing or did not work

A browser that was told no may not ask again, so the person has to change the setting. When another site shows your page in an
`<iframe>`, that `<iframe>` needs `allow="camera"`.

## Your own screen

`useCamera` is the same without anything drawn. Give `attach` to a `<video>` as its `ref`, and keep that video on the page.

```tsx file=src/Mirror.tsx
import { Button, useCamera } from '@soroe/ui/react';

export default function Mirror({ onPhoto }: { onPhoto: (picture: Blob) => void }) {
  const { attach, state, error, start, stop, take } = useCamera({ side: 'front' });
  const shoot = async () => {
    const photo = await take({ type: 'image/webp' });
    if (photo) onPhoto(photo.blob);
  };
  return (
    <div>
      <video ref={attach} playsInline muted aria-label="You" />
      {state === 'on' ? (
        <>
          <Button onClick={() => void shoot()}>Take a photo</Button>
          <Button onClick={stop}>Stop</Button>
        </>
      ) : (
        <Button busy={state === 'asking'} onClick={start}>
          Start
        </Button>
      )}
      <p role="alert">{error && 'The camera did not start.'}</p>
    </div>
  );
}
```

It also has `flip` with `canFlip`, `setLight` with `light` (`undefined` when there is none), the `side` that is on, and the `size` of
the picture. `source` puts another picture in place of the camera: a drawing on a canvas in a test, or the camera of the
shell your app runs in.

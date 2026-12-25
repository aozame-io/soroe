/**
 * The width and height of an image file, read from its header like Next.js does (with
 * `image-size`) for static image imports. PNG, JPEG, GIF, WebP, AVIF, BMP, ICO and SVG.
 */
export type Size = { width: number; height: number };

const latin1 = new TextDecoder('latin1');
const ascii = (bytes: Uint8Array, start: number, end: number): string =>
  latin1.decode(bytes.subarray(start, end));

function png(view: DataView): Size {
  return { width: view.getUint32(16), height: view.getUint32(20) };
}

function gif(view: DataView): Size {
  return { width: view.getUint16(6, true), height: view.getUint16(8, true) };
}

function bmp(view: DataView): Size {
  return { width: view.getInt32(18, true), height: Math.abs(view.getInt32(22, true)) };
}

function ico(view: DataView): Size {
  // The first image of the directory; 0 means 256
  return { width: view.getUint8(6) || 256, height: view.getUint8(7) || 256 };
}

/** JPEG: the first start-of-frame marker (SOF0–SOF15 but DHT, JPG and DAC) has the size. */
function jpeg(view: DataView): Size | undefined {
  let at = 2;
  // oxlint-disable-next-line no-restricted-syntax -- where the next segment starts is known only from the length of this one
  while (at + 9 < view.byteLength) {
    if (view.getUint8(at) !== 0xff) return undefined;
    const marker = view.getUint8(at + 1);
    const length = view.getUint16(at + 2);
    const isFrame = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
    if (isFrame) return { height: view.getUint16(at + 5), width: view.getUint16(at + 7) };
    at += 2 + length;
  }
  return undefined;
}

function webp(bytes: Uint8Array, view: DataView): Size | undefined {
  const chunk = ascii(bytes, 12, 16);
  if (chunk === 'VP8 ') {
    return {
      width: view.getUint16(26, true) & 0x3f_ff,
      height: view.getUint16(28, true) & 0x3f_ff,
    };
  }
  if (chunk === 'VP8L') {
    const bits = view.getUint32(21, true);
    return { width: (bits & 0x3f_ff) + 1, height: ((bits >> 14) & 0x3f_ff) + 1 };
  }
  if (chunk === 'VP8X') {
    const width = (view.getUint32(24, true) & 0xff_ff_ff) + 1;
    const height = (view.getUint32(27, true) & 0xff_ff_ff) + 1;
    return { width, height };
  }
  return undefined;
}

/** AVIF / HEIF: the first `ispe` (image spatial extents) property. */
function avif(bytes: Uint8Array, view: DataView): Size | undefined {
  const at = ascii(bytes, 0, Math.min(bytes.length, 0x1_00_00)).indexOf('ispe');
  if (at === -1 || at + 16 > bytes.length) return undefined;
  return { width: view.getUint32(at + 8), height: view.getUint32(at + 12) };
}

/** A CSS length in px (`24`, `24px`); other units have no size without a layout. */
function px(value: string | undefined): number | undefined {
  const match = value === undefined ? null : /^\s*(?<n>[\d.]+)(?:px)?\s*$/u.exec(value);
  return match?.groups?.['n'] === undefined ? undefined : Math.round(Number(match.groups['n']));
}

function svg(text: string): Size | undefined {
  const root = /<svg\b[^>]*>/iu.exec(text)?.[0];
  if (root === undefined) return undefined;
  const attr = (name: string): string | undefined =>
    new RegExp(`\\s${name}\\s*=\\s*["']([^"']*)["']`, 'iu').exec(root)?.[1];
  const width = px(attr('width'));
  const height = px(attr('height'));
  const box = attr('viewBox')
    ?.trim()
    .split(/[\s,]+/u)
    .map(Number);
  const boxWidth = box?.length === 4 ? box[2] : undefined;
  const boxHeight = box?.length === 4 ? box[3] : undefined;
  if (width !== undefined && height !== undefined) return { width, height };
  if (boxWidth === undefined || boxHeight === undefined || boxHeight === 0) return undefined;
  const ratio = boxWidth / boxHeight;
  if (width !== undefined) return { width, height: Math.round(width / ratio) };
  if (height !== undefined) return { width: Math.round(height * ratio), height };
  return { width: Math.round(boxWidth), height: Math.round(boxHeight) };
}

/** The size of the image in `bytes`, or `undefined` for formats and files it can't read. */
export function imageSize(bytes: Uint8Array): Size | undefined {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const head = ascii(bytes, 0, 16);
  try {
    if (bytes[0] === 0x89 && head.slice(1, 4) === 'PNG') return png(view);
    if (head.startsWith('GIF8')) return gif(view);
    if (head.startsWith('BM')) return bmp(view);
    if (head.startsWith('RIFF') && head.slice(8, 12) === 'WEBP') return webp(bytes, view);
    if (head.slice(4, 8) === 'ftyp') return avif(bytes, view);
    if (bytes[0] === 0xff && bytes[1] === 0xd8) return jpeg(view);
    if (view.getUint32(0, true) === 0x1_00_00) return ico(view);
    return svg(new TextDecoder().decode(bytes));
  } catch {
    // Truncated or broken file: no size, as for an unknown format
    return undefined;
  }
}

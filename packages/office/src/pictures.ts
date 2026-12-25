/** The pictures of a file as addresses that an `<img>` can show. */
import type { Zip } from './zip';

const isAscii = (bytes: Uint8Array, at: number, text: string): boolean =>
  text.split('').every((letter, index) => bytes[at + index] === letter.codePointAt(0));

/**
 * What a picture is, told by its first bytes and not by its name. Only what every browser shows as a still
 * image: no SVG, which can hold more than a picture, and no EMF or WMF, the drawings of Windows.
 */
export function pictureType(bytes: Uint8Array): string | undefined {
  if (isAscii(bytes, 1, 'PNG\r\n')) return 'image/png';
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (isAscii(bytes, 0, 'GIF8')) return 'image/gif';
  if (isAscii(bytes, 0, 'RIFF') && isAscii(bytes, 8, 'WEBP')) return 'image/webp';
  if (isAscii(bytes, 0, 'BM') && bytes[6] === 0 && bytes[7] === 0) return 'image/bmp';
  return undefined;
}

/** A few kilobytes can be a picture of one color that takes gigabytes once it is unpacked. */
const MOST_PIXELS = 100_000_000;

/** Whether a picture names a size that a page can hold. Only PNG and GIF pack so tightly that it matters. */
export function isDrawable(bytes: Uint8Array, type: string): boolean {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (type === 'image/png' && bytes.byteLength >= 24)
    return view.getUint32(16) * view.getUint32(20) <= MOST_PIXELS;
  if (type === 'image/gif' && bytes.byteLength >= 10)
    return view.getUint16(6, true) * view.getUint16(8, true) <= MOST_PIXELS;
  return true;
}

export type Pictures = {
  /** The address of a picture by the name of its part, or nothing for one that cannot be shown. */
  get: (part: string) => Promise<string | undefined>;
  /** Gives the memory of all of them back. */
  close: () => void;
};

export function picturesOf(zip: Zip): Pictures {
  const made = new Map<string, Promise<string | undefined>>();
  const urls: string[] = [];
  let isClosed = false;
  const make = async (part: string): Promise<string | undefined> => {
    try {
      const bytes = await zip.bytes(part);
      const type = pictureType(bytes);
      if (type === undefined || !isDrawable(bytes, type) || isClosed) return undefined;
      const url = URL.createObjectURL(new Blob([bytes], { type }));
      urls.push(url);
      return url;
    } catch {
      // Damaged, or too large: the text around it is still worth reading
      return undefined;
    }
  };
  return {
    get(part) {
      const found = made.get(part) ?? make(part);
      made.set(part, found);
      return found;
    },
    close() {
      isClosed = true;
      urls.forEach((url) => {
        URL.revokeObjectURL(url);
      });
    },
  };
}

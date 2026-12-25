/**
 * Reads the zip that an `.xlsx` or a `.docx` is. Only the parts that are asked for are unpacked, and
 * what comes out is counted while it comes: a zip says itself how large its parts are, and one made to
 * do harm says it wrong.
 */
import { invalid, OfficeError } from './errors';

export type ZipLimits = {
  /** How many parts a file may have. */
  parts: number;
  /** How many bytes one part may unpack to. */
  part: number;
  /** How many bytes all that is read may unpack to. */
  total: number;
};

const MB = 1_000_000;
export const LIMITS: ZipLimits = { parts: 20_000, part: 150 * MB, total: 400 * MB };

export type Zip = {
  has: (name: string) => boolean;
  bytes: (name: string) => Promise<Uint8Array<ArrayBuffer>>;
  /** A part as text. Office writes UTF-8 or UTF-16. */
  text: (name: string) => Promise<string>;
};

type Entry = { method: number; packed: number; size: number; at: number; locked: boolean };

const [END, END_64, LOCATOR_64, CENTRAL, LOCAL] = [
  0x06_05_4b_50, 0x06_06_4b_50, 0x07_06_4b_50, 0x02_01_4b_50, 0x04_03_4b_50,
];
const [FULL_16, FULL_32] = [0xff_ff, 0xff_ff_ff_ff];

/** Names of parts are the same in capitals and in small letters, and some tools write `\` or a first `/`. */
const plain = (name: string): string =>
  name.replaceAll('\\', '/').replace(/^\/+/u, '').toLowerCase();

const big = (view: DataView, at: number): number => Number(view.getBigUint64(at, true));

/** Where the list of the parts is. It is named at the end of the file, before a comment of up to 64 KB. */
function listOf(view: DataView): { at: number; count: number } {
  const last = view.byteLength - 22;
  // oxlint-disable-next-line no-restricted-syntax -- reads from the end of the file, and stops at the list
  for (let at = last; at >= 0 && at >= last - FULL_16; at -= 1) {
    if (view.getUint32(at, true) !== END) continue;
    const found = { at: view.getUint32(at + 16, true), count: view.getUint16(at + 10, true) };
    if (found.at !== FULL_32 && found.count !== FULL_16) return found;
    // Written with 64-bit places, as some tools do for any size
    if (at < 20 || view.getUint32(at - 20, true) !== LOCATOR_64) return found;
    const end = big(view, at - 12);
    if (view.getUint32(end, true) !== END_64) throw invalid('the list of the zip is not there');
    return { at: big(view, end + 48), count: big(view, end + 32) };
  }
  throw invalid('not a zip');
}

/** The sizes and the place of an entry that has them in 64 bits, each only where the short one is full. */
function wide(view: DataView, entry: Entry, from: number, length: number): Entry {
  const found = { ...entry };
  // oxlint-disable-next-line no-restricted-syntax -- the next field begins where this one ends
  for (let at = from; at + 4 <= from + length; at += 4 + view.getUint16(at + 2, true)) {
    if (view.getUint16(at, true) !== 1) continue;
    let next = at + 4;
    (['size', 'packed', 'at'] as const).forEach((key) => {
      if (found[key] !== FULL_32) return;
      found[key] = big(view, next);
      next += 8;
    });
    break;
  }
  return found;
}

function entriesOf(view: DataView, bytes: Uint8Array, limits: ZipLimits): Map<string, Entry> {
  const list = listOf(view);
  if (list.count > limits.parts) throw new OfficeError('large', `${list.count} parts`);
  const entries = new Map<string, Entry>();
  const names = new TextDecoder();
  let { at } = list;
  // oxlint-disable-next-line no-restricted-syntax -- the next entry begins where this one ends
  for (let index = 0; index < list.count; index += 1) {
    if (view.getUint32(at, true) !== CENTRAL) throw invalid('the list of the zip is damaged');
    const [name, extra, note] = [
      view.getUint16(at + 28, true),
      view.getUint16(at + 30, true),
      view.getUint16(at + 32, true),
    ];
    const from = at + 46;
    const until = from + name;
    const entry: Entry = {
      locked: view.getUint16(at + 8, true) % 2 === 1,
      method: view.getUint16(at + 10, true),
      packed: view.getUint32(at + 20, true),
      size: view.getUint32(at + 24, true),
      at: view.getUint32(at + 42, true),
    };
    entries.set(plain(names.decode(bytes.subarray(from, until))), wide(view, entry, until, extra));
    at = until + extra + note;
  }
  return entries;
}

/** Unpacks a part, and stops as soon as more than `most` bytes have come out. */
async function inflate(
  packed: Uint8Array<ArrayBuffer>,
  most: number,
): Promise<Uint8Array<ArrayBuffer>> {
  const reader = new Blob([packed])
    .stream()
    .pipeThrough(new DecompressionStream('deflate-raw'))
    .getReader();
  const pieces: Uint8Array[] = [];
  let size = 0;
  // oxlint-disable-next-line no-restricted-syntax -- one piece after the other
  for (;;) {
    // oxlint-disable-next-line no-await-in-loop -- as above
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > most) {
      // oxlint-disable-next-line no-await-in-loop -- the last thing done here
      await reader.cancel();
      throw new OfficeError('large', `a part unpacks to more than ${most} bytes`);
    }
    pieces.push(value);
  }
  const whole = new Uint8Array(size);
  let at = 0;
  pieces.forEach((piece) => {
    whole.set(piece, at);
    at += piece.byteLength;
  });
  return whole;
}

const startsWith = (bytes: Uint8Array, start: readonly number[]): boolean =>
  start.every((byte, at) => bytes[at] === byte);

/** `EncryptedPackage` as the old container writes a name: two bytes for each letter. */
const LOCKED = Array.from('EncryptedPackage', (letter) => `${letter}\0`).join('');

/** The container of Office 97 to 2003. A new file with a password is put into the same one. */
function refuseOld(bytes: Uint8Array): void {
  if (!startsWith(bytes, [0xd0, 0xcf, 0x11, 0xe0])) return;
  const isLocked = new TextDecoder('latin1').decode(bytes).includes(LOCKED);
  throw isLocked
    ? new OfficeError('password', 'the file is encrypted')
    : new OfficeError('old', 'a file of Office 97 to 2003');
}

export function openZip(bytes: Uint8Array<ArrayBuffer>, limits: ZipLimits = LIMITS): Zip {
  refuseOld(bytes);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let entries: Map<string, Entry>;
  try {
    entries = entriesOf(view, bytes, limits);
  } catch (error) {
    // A place outside the file
    throw error instanceof RangeError ? invalid('the zip is cut off', error) : error;
  }
  let left = limits.total;

  const read = async (name: string): Promise<Uint8Array<ArrayBuffer>> => {
    const entry = entries.get(plain(name));
    if (entry === undefined) throw invalid(`${name} is not in the file`);
    if (entry.locked) throw new OfficeError('password', `${name} is encrypted`);
    const most = Math.min(limits.part, left);
    if (entry.size > most) throw new OfficeError('large', `${name} is ${entry.size} bytes`);
    if (entry.at + 30 > bytes.byteLength || view.getUint32(entry.at, true) !== LOCAL)
      throw invalid(`${name} is not where the zip says`);
    const from =
      entry.at + 30 + view.getUint16(entry.at + 26, true) + view.getUint16(entry.at + 28, true);
    if (from + entry.packed > bytes.byteLength) throw invalid(`${name} is cut off`);
    const packed = bytes.subarray(from, from + entry.packed);
    let whole: Uint8Array<ArrayBuffer>;
    if (entry.method === 0) whole = packed;
    else if (entry.method === 8) {
      try {
        whole = await inflate(packed, most);
      } catch (error) {
        throw error instanceof OfficeError ? error : invalid(`${name} is damaged`, error);
      }
    } else throw invalid(`${name} is packed in a way that Office does not use`);
    left -= whole.byteLength;
    if (left < 0) throw new OfficeError('large', 'the file unpacks to too much');
    return whole;
  };

  return {
    has: (name) => entries.has(plain(name)),
    bytes: read,
    async text(name) {
      const part = await read(name);
      if (startsWith(part, [0xff, 0xfe])) return new TextDecoder('utf-16le').decode(part);
      if (startsWith(part, [0xfe, 0xff])) return new TextDecoder('utf-16be').decode(part);
      return new TextDecoder().decode(part);
    },
  };
}

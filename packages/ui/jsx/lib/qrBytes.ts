/** From a text to the bytes that a QR code holds (ISO/IEC 18004): the text, and what corrects it. */
import { LAST_VERSION, LEVELS, roomIn, type QrLevel, type Room } from './qrSizes';

/** `[value, how many bits]` */
type Bits = readonly [value: number, length: number];

/** One way to write a text: only digits, digits and capital letters, or any bytes. */
type Written = {
  /** The four bits that name the way. */
  mark: number;
  /** How many bits say the length, in versions up to 9, up to 26, and above. */
  lengthBits: readonly [number, number, number];
  /** What the length counts. */
  count: number;
  bits: Bits[];
};

const LETTERS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';

const inParts = (text: string, length: number): string[] =>
  Array.from({ length: Math.ceil(text.length / length) }, (_, i) =>
    text.slice(i * length, (i + 1) * length),
  );

function writtenAs(text: string): Written {
  if (/^\d+$/u.test(text)) {
    const bits = inParts(text, 3).map((part): Bits => [Number(part), part.length * 3 + 1]);
    return { mark: 1, lengthBits: [10, 12, 14], count: text.length, bits };
  }
  if (/^[\dA-Z $%*+\-./:]+$/u.test(text)) {
    const bits = inParts(text, 2).map((part): Bits => {
      const [first = 0, second] = Array.from(part, (letter) => LETTERS.indexOf(letter));
      return second === undefined ? [first, 6] : [first * 45 + second, 11];
    });
    return { mark: 2, lengthBits: [9, 11, 13], count: text.length, bits };
  }
  const bytes = Array.from(new TextEncoder().encode(text), (byte): Bits => [byte, 8]);
  return { mark: 4, lengthBits: [8, 16, 16], count: bytes.length, bits: bytes };
}

const lengthBitsIn = ({ lengthBits: [small, medium, large] }: Written, version: number): number => {
  if (version <= 9) return small;
  return version <= 26 ? medium : large;
};

/** The text as bytes, filled up to the size of the code. */
function dataBytes(written: Written, version: number, size: number): Uint8Array {
  const bytes = new Uint8Array(size);
  let at = 0;
  const put = ([value, length]: Bits): void => {
    for (let i = length - 1; i >= 0; i -= 1) {
      if (Math.floor(value / 2 ** i) % 2 === 1) {
        const place = Math.floor(at / 8);
        bytes[place] = (bytes[place] ?? 0) + 2 ** (7 - (at % 8));
      }
      at += 1;
    }
  };
  put([written.mark, 4]);
  put([written.count, lengthBitsIn(written, version)]);
  for (const bits of written.bits) put(bits);
  // Up to four zeros end the text, then the byte is filled with zeros, and the rest with these two in turn
  const used = Math.ceil(Math.min(at + 4, size * 8) / 8);
  for (let i = used; i < size; i += 1) bytes[i] = (i - used) % 2 === 0 ? 0xec : 0x11;
  return bytes;
}

/** Powers of 2 and their logarithms in the field of 256 numbers that QR codes count in. */
const POWERS = new Uint8Array(255);
const LOGS = new Uint8Array(256);
for (let i = 0, value = 1; i < 255; i += 1) {
  POWERS[i] = value;
  LOGS[value] = i;
  value *= 2;
  if (value > 255) value ^= 0x1_1d;
}

const times = (a: number, b: number): number =>
  a === 0 || b === 0 ? 0 : (POWERS[((LOGS[a] ?? 0) + (LOGS[b] ?? 0)) % 255] ?? 0);

/** (x - 1)(x - 2)(x - 4)… without its first factor, which is always 1. */
function divisorOf(length: number): Uint8Array {
  const divisor = new Uint8Array(length);
  divisor[length - 1] = 1;
  for (let power = 0; power < length; power += 1) {
    for (let i = 0; i < length; i += 1) {
      divisor[i] = times(divisor[i] ?? 0, POWERS[power] ?? 0) ^ (divisor[i + 1] ?? 0);
    }
  }
  return divisor;
}

/** What is left when the bytes are divided: the Reed-Solomon bytes that correct them. */
function correctingBytes(data: Uint8Array, divisor: Uint8Array): Uint8Array {
  const rest = new Uint8Array(divisor.length);
  for (const byte of data) {
    const factor = byte ^ (rest[0] ?? 0);
    rest.copyWithin(0, 1);
    rest[rest.length - 1] = 0;
    for (const [i, value] of divisor.entries()) rest[i] = (rest[i] ?? 0) ^ times(value, factor);
  }
  return rest;
}

/** Cuts the bytes into blocks, corrects each, and deals them out in turn: a stain then hits each a little. */
function inBlocks(data: Uint8Array, { all, blocks, correcting }: Room): Uint8Array {
  const divisor = divisorOf(correcting);
  const short = Math.floor(data.length / blocks);
  // The last blocks have one byte more
  const long = data.length % blocks;
  const parts = Array.from({ length: blocks }, (_, i) => {
    const start = i * short + Math.max(0, i - (blocks - long));
    return data.subarray(start, start + short + (i >= blocks - long ? 1 : 0));
  });
  const corrections = parts.map((part) => correctingBytes(part, divisor));
  const dealt = new Uint8Array(all);
  let at = 0;
  const deal = (hands: Uint8Array[], length: number): void => {
    for (let i = 0; i < length; i += 1) {
      for (const hand of hands) {
        if (i >= hand.length) continue;
        dealt[at] = hand[i] ?? 0;
        at += 1;
      }
    }
  };
  deal(parts, short + 1);
  deal(corrections, correcting);
  return dealt;
}

export type QrBytes = { version: number; level: QrLevel; bytes: Uint8Array };

/** How the text fits into the smallest code. `undefined`: it is too long for the largest one. */
export function qrBytes(text: string, least: QrLevel): QrBytes | undefined {
  const written = writtenAs(text);
  const length = written.bits.reduce((sum, [, bits]) => sum + bits, 4);
  const isRoom = (version: number, level: QrLevel): boolean =>
    length + lengthBitsIn(written, version) <= roomIn(version, level).data * 8;
  for (let version = 1; version <= LAST_VERSION; version += 1) {
    if (!isRoom(version, least)) continue;
    // A stronger level that needs no larger code costs nothing
    const level =
      LEVELS.slice(LEVELS.indexOf(least)).findLast((stronger) => isRoom(version, stronger)) ??
      least;
    const room = roomIn(version, level);
    return { version, level, bytes: inBlocks(dataBytes(written, version, room.data), room) };
  }
  return undefined;
}

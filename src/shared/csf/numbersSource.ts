/** The bytes of a file, and other plain numbers, as they stand in a source snippet. */

/** Up to this many of them. Those of a file would be megabytes of text. */
const SHOWN = 20;

type Numbers = Uint8Array | BigUint64Array;

const isNumbers = (value: unknown): value is Numbers =>
  ArrayBuffer.isView(value) && !(value instanceof DataView);

const literal = (number: number | bigint): string =>
  typeof number === 'bigint' ? `${number}n` : String(number);

/** `new Uint8Array([137, 80, 78])`. JSON writes them as an object with a key for each number. */
export function numbersSource(value: unknown): string | undefined {
  if (value instanceof ArrayBuffer) return `${numbersSource(new Uint8Array(value))}.buffer`;
  if (!isNumbers(value)) return undefined;
  const { length } = value;
  const shown = Array.from<number | bigint, string>(value.subarray(0, SHOWN), literal).join(', ');
  const rest = length > SHOWN ? `, /* ${String(length - SHOWN)} more */` : '';
  return `new ${value.constructor.name}([${shown}${rest}])`;
}

/** The two formats that are read as text, where the readers of three.js can be kept busy without end. */
import { ModelError } from './engine';

/**
 * The corners in an STL written as text, three for each triangle. The reader of three.js looks for the
 * end of each `solid` and each `facet` anew, so that a file of nothing but their beginnings takes hours.
 */
export function stlCorners(bytes: Uint8Array): Float32Array<ArrayBuffer> {
  const text = new TextDecoder().decode(bytes);
  const numbers: number[] = [];
  // oxlint-disable-next-line no-restricted-syntax -- reads the corners one by one: a list of them all takes twice the memory of a large file
  for (const [, x, y, z] of text.matchAll(/\bvertex\s+([-+.\d]\S*)\s+(\S+)\s+(\S+)/giu))
    numbers.push(Number(x), Number(y), Number(z));
  if (numbers.length % 9 !== 0 || numbers.some((value) => !Number.isFinite(value)))
    throw new ModelError('invalid', 'A triangle is not whole');
  return new Float32Array(numbers);
}

/** So long is no header of a PLY. */
const HEADER = 1_000_000;

/**
 * The header of a PLY says how many there are of each thing, and what each is written with. A thing that
 * is written with nothing takes no byte, and so there could be billions.
 */
export function checkPly(bytes: Uint8Array): void {
  const lines = new TextDecoder('latin1').decode(bytes.subarray(0, HEADER)).split(/[\r\n]/u);
  const end = lines.indexOf('end_header');
  if (end === -1) throw new ModelError('invalid', 'The header has no end');
  let empty = false;
  [...lines.slice(0, end), 'element'].forEach((line) => {
    const [word, , count] = line.trim().split(/\s+/u);
    if (word === 'property') empty = false;
    if (word !== 'element') return;
    if (empty) throw new ModelError('invalid', 'Something is written with nothing');
    empty = Number.parseInt(count ?? '', 10) > 0;
  });
}

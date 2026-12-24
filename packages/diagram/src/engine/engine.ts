/**
 * The heavy sums, done in Rust (`packages/diagram/engine`). Numbers go in and come out through one buffer. Where
 * WebAssembly is not there or not allowed (a page whose Content-Security-Policy has no `wasm-unsafe-eval`), there is no
 * engine, and who asks does without.
 */
import { WASM } from './wasm';

type Exports = {
  readonly memory: WebAssembly.Memory;
  readonly room: (numbers: number) => number;
  readonly around: () => number;
  readonly organic: () => number;
};
/** The names of the sums. Each reads the buffer and says how many points it wrote. */
export type Sum = Exclude<keyof Exports, 'memory' | 'room'>;

const isExports = (value: unknown): value is Exports =>
  typeof value === 'object' && value !== null && 'memory' in value && 'room' in value;

/** The engine from its program, or none where that cannot be started. */
export function start(program: string): Exports | undefined {
  try {
    const bytes = Uint8Array.from(atob(program), (letter) => letter.codePointAt(0) ?? 0);
    // Not awaited: a drawing is laid out at once, also on a server
    const { exports } = new WebAssembly.Instance(new WebAssembly.Module(bytes));
    return isExports(exports) ? exports : undefined;
  } catch {
    return undefined;
  }
}

let engine: Exports | undefined;
let isStarted = false;

/** Does a sum with the numbers, and gives back the points; none when it has no answer or cannot be done. */
export function calculated(sum: Sum, numbers: readonly number[]): Float64Array | undefined {
  if (!isStarted) {
    isStarted = true;
    engine = start(WASM);
  }
  if (engine === undefined) return undefined;
  const { memory, room } = engine;
  // The place is asked for first: where the memory has to grow for it, the buffer of before is gone
  const place = room(numbers.length);
  new Float64Array(memory.buffer, place, numbers.length).set(numbers);
  const points = engine[sum]();
  if (points === 0) return undefined;
  const written = room(points * 2);
  return new Float64Array(memory.buffer, written, points * 2).slice();
}

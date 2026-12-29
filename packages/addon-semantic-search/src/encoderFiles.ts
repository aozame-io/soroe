/** The five files that make the encoder, from wherever `bytes` gets them. */
import type { ModelFiles } from './encoder';
import { read, Words } from './model/values';

export async function readModelFiles(
  bytes: (kind: string) => Promise<Uint8Array<ArrayBuffer>>,
): Promise<ModelFiles> {
  const [runtime, encoder, words, steps, list] = await Promise.all([
    bytes('runtime'),
    bytes('encoder'),
    bytes('words'),
    bytes('steps'),
    bytes('names'),
  ]);
  const names = read(Words, new TextDecoder().decode(list).split('\n'));
  if (names === undefined) throw new Error('the words of the search model cannot be read');
  return { runtime, encoder, words, steps: new Float32Array(steps.buffer), names };
}

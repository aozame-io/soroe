/** コミットしてあるモデル（scripts/searchModel.ts が作る）を読む。ビルドと試験が使う */
import { join } from 'node:path';

import { read } from '../../src/model/read';
import type { ModelFiles } from './encoder';
import { WORD_NAMES } from './files';

const model = (name: string): Bun.BunFile => Bun.file(join(import.meta.dir, 'model', name));

export async function readModel(): Promise<ModelFiles> {
  const wasm = import.meta.resolve('onnxruntime-web/ort-wasm-simd-threaded.wasm');
  const [runtime, encoder, words, steps, list] = await Promise.all([
    Bun.file(Bun.fileURLToPath(wasm)).bytes(),
    model('encoder.onnx').bytes(),
    model('words.bin').bytes(),
    model('steps.bin').arrayBuffer(),
    model('words.txt').text(),
  ]);
  const names = read(WORD_NAMES, list.split('\n'));
  if (names === undefined) throw new Error('site/search/model/words.txt が読めない');
  return { runtime, encoder, words, steps: new Float32Array(steps), names };
}

/** Reads the committed model (scripts/site/searchModel.ts makes it). Used by builds and tests. */
import { join } from 'node:path';

import type { ModelFiles } from './encoder';
import { readModelFiles } from './encoderFiles';

const model = (name: string): Bun.BunFile => Bun.file(join(import.meta.dir, '../model', name));

/** The files of the model by kind, as `encoderFiles.ts` reads them in the browser. */
export function modelSources(): Record<string, Bun.BunFile> {
  const wasm = import.meta.resolve('onnxruntime-web/ort-wasm-simd-threaded.wasm');
  return {
    runtime: Bun.file(Bun.fileURLToPath(wasm)),
    encoder: model('encoder.onnx'),
    words: model('words.bin'),
    steps: model('steps.bin'),
    names: model('words.txt'),
  };
}

export const readModel = (): Promise<ModelFiles> => {
  const sources = modelSources();
  return readModelFiles(async (kind) => (await sources[kind]?.bytes()) ?? new Uint8Array());
};

/** ビルドのとき、節の文をベクトルにする（site/search/build.ts が CPU の数だけ起こす） */
import { createEncoder } from './encoder';
import { readModel } from './modelFiles';

async function embedAll(texts: readonly string[]): Promise<Float32Array[]> {
  const embed = await createEncoder(await readModel());
  const vectors: Float32Array[] = [];
  // oxlint-disable-next-line no-restricted-syntax -- 1 つのモデルは 1 文ずつしか計算できない
  for (const text of texts) {
    // oxlint-disable-next-line no-await-in-loop -- 同上
    vectors.push(await embed(text));
  }
  return vectors;
}

async function answer(texts: readonly string[]): Promise<void> {
  // oxlint-disable-next-line unicorn/require-post-message-target-origin -- worker の postMessage には宛先が無い
  globalThis.postMessage(await embedAll(texts));
}
globalThis.addEventListener('message', ({ data }: MessageEvent<string[]>) => {
  void answer(data);
});

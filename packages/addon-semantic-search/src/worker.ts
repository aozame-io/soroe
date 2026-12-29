/**
 * Finds what is near in meaning, in a thread of its own, so that typing never waits for it. The model
 * is downloaded for the first question, and the browser keeps it.
 */
import { openFiles } from './fileStore';
import { componentOf } from './findings';
import { Findings } from './model/values';
import { nearest } from './nearest';
import type { Answer, Ask } from './shared';

/** More than are shown: the sidebar's filters may hide some. */
const COUNT = 30;

const send = (message: Answer): void => {
  // oxlint-disable-next-line unicorn/require-post-message-target-origin -- worker の postMessage には宛先が無い
  globalThis.postMessage(message);
};

async function load() {
  const files = await openFiles(new URL('./', globalThis.location.href), 'soroe-semantic-search');
  const [embed, vectors, findings] = await Promise.all([
    files.encoder(),
    files.bytes('vectors'),
    files.json(Findings, 'findings'),
  ]);
  await files.tidy();
  return { embed, vectors: new Int8Array(vectors.buffer), findings };
}

let loading: ReturnType<typeof load> | undefined;
let latest = 0;

async function answer({ id, query }: Ask): Promise<void> {
  latest = id;
  try {
    loading ??= load();
    const { embed, vectors, findings } = await loading;
    // Something else was typed in the meantime: only that is answered
    if (id !== latest) return;
    const near = nearest(await embed(query), vectors, findings, {
      count: COUNT,
      groupOf: (finding) => componentOf(finding.id),
    });
    send({ id, findings: near });
  } catch (error) {
    loading = undefined;
    send({ id, error: String(error) });
  }
}
globalThis.addEventListener('message', ({ data }: MessageEvent<Ask>) => {
  void answer(data);
});

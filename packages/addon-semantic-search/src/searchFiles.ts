/** Makes the files of the search by meaning: the model, the vectors of the catalog and a worker that reads them. */
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

import { packVectors } from './embedAll';
import { type Finding, findingsOf } from './findings';
import { modelSources } from './modelFiles';
import { FILE_LIST, fileList, named, pack, type Packed } from './pack';
import { WORKER_FILE } from './shared';
import { cachedVectors } from './vectorCache';

export type SearchOptions = {
  parts: readonly Finding[];
  index: {
    entries: Record<
      string,
      { id: string; type: string; title: string; name: string; subtype?: unknown }
    >;
  };
  root: string;
};

/** Compressing the model takes seconds, and it is the same every time. */
function packedModel(dir: string): Promise<Packed[]> {
  return Promise.all(
    Object.entries(modelSources()).map(async ([kind, file]) => {
      const source = await file.bytes();
      const kept = Bun.file(join(dir, `${kind}-${Bun.hash(source).toString(36)}`));
      if (await kept.exists()) return named(kind, await kept.bytes());
      const packed = await pack(kind, source);
      await Bun.write(kept, packed.bytes);
      return packed;
    }),
  );
}

async function worker(): Promise<string> {
  const built = await Bun.build({
    entrypoints: [Bun.fileURLToPath(import.meta.resolve('./worker.ts'))],
    target: 'browser',
    format: 'esm',
    minify: true,
  });
  const script = built.outputs.find(({ kind }) => kind === 'entry-point');
  if (script === undefined) throw new Error('the worker of the search was not built');
  return script.text();
}

export async function makeSearchFiles({
  parts,
  index,
  root,
}: SearchOptions): Promise<Record<string, Uint8Array | string>> {
  const dir = join(root, 'node_modules', '.cache', 'soroe-semantic-search');
  await mkdir(dir, { recursive: true });
  const found = findingsOf(parts, Object.values(index.entries));
  const [model, vectors, script] = await Promise.all([
    packedModel(dir),
    cachedVectors(
      found.map(({ meaning }) => meaning),
      dir,
    ),
    worker(),
  ]);
  const own = await Promise.all([
    pack('vectors', new Uint8Array(packVectors(vectors).buffer)),
    pack('findings', JSON.stringify(found.map(({ finding }) => finding))),
  ]);
  const files = [...model, ...own];
  return {
    ...Object.fromEntries(files.map(({ name, bytes }) => [name, bytes])),
    [FILE_LIST]: fileList(files),
    [WORKER_FILE]: script,
  };
}

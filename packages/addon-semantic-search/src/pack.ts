/** The files a built page downloads, compressed: hosts do not compress kinds they do not know. */
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';

const compress = promisify(gzip);

/** The list of the files. The only one that is asked for again: the others change their name with their content. */
export const FILE_LIST = 'index.json';

export type Packed = { kind: string; name: string; bytes: Uint8Array<ArrayBuffer> };

/** Not `.gz`: some hosts would send that as compressed text, and the browser would unpack it before we do. */
export function named(kind: string, bytes: Uint8Array<ArrayBuffer>): Packed {
  const hash = new Bun.CryptoHasher('sha256').update(bytes).digest('hex').slice(0, 12);
  return { kind, name: `${kind}-${hash}.bin`, bytes };
}

export const pack = async (kind: string, content: Uint8Array | string): Promise<Packed> =>
  named(kind, new Uint8Array(await compress(content, { level: 9 })));

export const fileList = (files: readonly Packed[]): string =>
  JSON.stringify(Object.fromEntries(files.map(({ kind, name }) => [kind, name])));

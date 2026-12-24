/** Fetches a model and tells what it is. */
import { ModelError, type ModelFile, type ModelSource } from './engine';
import { formatOf } from './format';

/** Equal for the same file, also when the app makes a new `URL` or a new view of its bytes each time it draws. */
export function sameAs(
  source: ModelSource,
): readonly [where: unknown, from: number, length: number] {
  if (source instanceof URL) return [source.href, 0, 0];
  if (source instanceof Uint8Array) return [source.buffer, source.byteOffset, source.byteLength];
  return [source, 0, 0];
}

async function fetched(address: string, signal: AbortSignal): Promise<Uint8Array<ArrayBuffer>> {
  let answer: Response;
  try {
    answer = await fetch(address, { signal });
  } catch (error) {
    throw new ModelError('network', error);
  }
  if (!answer.ok)
    throw new ModelError(
      answer.status === 404 || answer.status === 410 ? 'missing' : 'network',
      `The server answered ${answer.status}`,
    );
  try {
    return new Uint8Array(await answer.arrayBuffer());
  } catch (error) {
    throw new ModelError('network', error);
  }
}

export async function loadModel(source: ModelSource, signal: AbortSignal): Promise<ModelFile> {
  let [bytes, base]: [Uint8Array<ArrayBuffer>, string | undefined] = [new Uint8Array(), undefined];
  if (typeof source === 'string' || source instanceof URL) {
    base = new URL(source, document.baseURI).href;
    bytes = await fetched(base, signal);
  } else if (source instanceof Blob) bytes = new Uint8Array(await source.arrayBuffer());
  // A copy: what reads the file may keep or change the bytes it gets
  else bytes = new Uint8Array(source instanceof Uint8Array ? source : new Uint8Array(source));
  const format = formatOf(bytes);
  if (format === undefined) throw new ModelError('invalid', 'Not a model of a known format');
  return { bytes, format, base };
}

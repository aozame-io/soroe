/** Gets the bytes of a file, wherever it is. */
import { OfficeError } from './errors';

/** Where the file is: an address, or the bytes of the file. */
export type OfficeSource = string | URL | Uint8Array | ArrayBuffer | Blob;

/** More than this is not read: the browser would hold it several times over. */
export const LARGEST = 100_000_000;

export type LoadOptions = {
  signal: AbortSignal;
  withCredentials?: boolean | undefined;
};

const checked = (size: number): void => {
  if (size > LARGEST) throw new OfficeError('large', `the file is ${size} bytes`);
};

async function fetched(
  address: string | URL,
  { signal, withCredentials = false }: LoadOptions,
): Promise<ArrayBuffer> {
  let response: Response;
  try {
    response = await fetch(address, {
      signal,
      credentials: withCredentials ? 'include' : 'same-origin',
    });
    if (response.ok) {
      checked(Number(response.headers.get('content-length') ?? 0));
      return await response.arrayBuffer();
    }
  } catch (error) {
    throw error instanceof OfficeError
      ? error
      : new OfficeError('network', 'the file could not be fetched', error);
  }
  const { status } = response;
  throw new OfficeError(
    status === 404 || status === 410 ? 'missing' : 'network',
    `the server answered ${status}`,
  );
}

export async function bytesOf(
  source: OfficeSource,
  options: LoadOptions,
): Promise<Uint8Array<ArrayBuffer>> {
  if (source instanceof Uint8Array) {
    checked(source.byteLength);
    // Bytes that the app may write over while they are read here
    return new Uint8Array(source);
  }
  if (source instanceof ArrayBuffer) {
    checked(source.byteLength);
    return new Uint8Array(source);
  }
  if (source instanceof Blob) {
    checked(source.size);
    return new Uint8Array(await source.arrayBuffer());
  }
  const whole = await fetched(source, options);
  checked(whole.byteLength);
  return new Uint8Array(whole);
}

/**
 * Equal for the same file. An app often makes the source anew every time it draws, such as `new URL(…)`
 * or `new Uint8Array(buffer)` over bytes it keeps, and that must not open the file again.
 */
export function sameAs(
  source: OfficeSource,
): readonly [where: unknown, from: number, size: number] {
  if (source instanceof URL) return [source.href, 0, 0];
  if (source instanceof Uint8Array) return [source.buffer, source.byteOffset, source.byteLength];
  return [source, 0, 0];
}

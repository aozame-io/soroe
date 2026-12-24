import { useEffect, useState } from '#jsx';

/** Turns a file the browser could not show into one it can: an address, or the bytes of a PNG, a JPEG or a WebP. */
export type ImageDecode = (src: string) => Promise<string | Blob>;

type Decoded =
  | { src: string; is: 'decoding' | 'failed' }
  | { src: string; is: 'done'; url: string };

/** Only while the same file is still asked for: another `src` has its own try. */
const over =
  (next: Decoded) =>
  (last: Decoded | undefined): Decoded | undefined =>
    last?.src === next.src ? next : last;

/**
 * The app's own decoder for a file the browser cannot show, asked only after the browser failed.
 * `fail()` is for the picture's error: it says whether the decoder took the file over.
 */
export function useDecoded(src: string, decode: ImageDecode | undefined) {
  const [state, setState] = useState<Decoded | undefined>(undefined);
  const now = state?.src === src ? state : undefined;
  const url = now?.is === 'done' ? now.url : undefined;
  // The bytes it gave are held under an address of this page: let go of them with the picture
  useEffect(() => {
    if (url === undefined || !url.startsWith('blob:')) return undefined;
    return () => URL.revokeObjectURL(url);
  }, [url]);
  const ask = async (decoder: ImageDecode): Promise<void> => {
    try {
      const made = await decoder(src);
      const shown = typeof made === 'string' ? made : URL.createObjectURL(made);
      setState(over({ src, is: 'done', url: shown }));
    } catch {
      setState(over({ src, is: 'failed' }));
    }
  };
  const fail = (): boolean => {
    if (decode === undefined || now !== undefined) return false;
    setState({ src, is: 'decoding' });
    void ask(decode);
    return true;
  };
  return {
    url,
    asked: now !== undefined,
    decoding: now?.is === 'decoding',
    failed: now?.is === 'failed',
    fail,
    again: () => setState(undefined),
  };
}

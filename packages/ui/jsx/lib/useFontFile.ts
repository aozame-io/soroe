/** Fetches a font, hands it to the browser and looks into it. */
import { useEffect, useRef, useState } from '#jsx';

import { readFont, type FontInfo, type Unpack } from './fontFile';

/** Where the font is: an address, or the bytes of the file. */
export type FontSource = string | URL | Uint8Array | ArrayBuffer | Blob;

/** Why a font could not be shown. */
export type FontErrorKind = 'missing' | 'network' | 'invalid';

export type FontFileState =
  | { status: 'loading' }
  | { status: 'failed'; error: FontErrorKind }
  /** `family` is the name the browser knows it by, on this page and for this viewer alone. */
  | { status: 'ready'; family: string; info: FontInfo; size: number };

const LOADING: FontFileState = { status: 'loading' };

/** Equal for the same file, also when the app makes a new `URL` or a new view of its bytes each time it draws. */
function sameAs(src: FontSource): readonly [where: unknown, from: number, length: number] {
  if (src instanceof URL) return [src.href, 0, 0];
  if (src instanceof Uint8Array) return [src.buffer, src.byteOffset, src.byteLength];
  return [src, 0, 0];
}

type Fetched = { bytes: Uint8Array<ArrayBuffer> } | { error: FontErrorKind };

async function bytesOf(src: FontSource, signal: AbortSignal): Promise<Fetched> {
  if (src instanceof Uint8Array || src instanceof ArrayBuffer)
    return { bytes: new Uint8Array(src) };
  try {
    if (src instanceof Blob) return { bytes: new Uint8Array(await src.arrayBuffer()) };
    const answer = await fetch(src, { signal });
    if (!answer.ok)
      return { error: answer.status === 404 || answer.status === 410 ? 'missing' : 'network' };
    return { bytes: new Uint8Array(await answer.arrayBuffer()) };
  } catch {
    return { error: 'network' };
  }
}

let count = 0;

async function open(
  src: FontSource,
  options: { locale: string; unpack: Unpack | undefined; signal: AbortSignal },
): Promise<{ state: FontFileState; face?: FontFace }> {
  const fetched = await bytesOf(src, options.signal);
  if ('error' in fetched) return { state: { status: 'failed', error: fetched.error } };
  const { bytes } = fetched;
  const info = await readFont(bytes, options);
  if (info === undefined) return { state: { status: 'failed', error: 'invalid' } };
  count += 1;
  const family = `soroe-font-${String(count)}`;
  try {
    const face = await new FontFace(family, bytes).load();
    return { state: { status: 'ready', family, info, size: bytes.byteLength }, face };
  } catch {
    // The browser checks every table before it draws with one
    return { state: { status: 'failed', error: 'invalid' } };
  }
}

export type FontFileOptions = {
  locale: string;
  unpack: Unpack | undefined;
  onLoad: ((info: FontInfo) => void) | undefined;
  onError: ((error: FontErrorKind) => void) | undefined;
};

/** The font of a viewer. It is on the page for as long as the viewer is. */
export function useFontFile(src: FontSource, options: FontFileOptions) {
  const [state, setState] = useState<FontFileState>(LOADING);
  const [tries, setTries] = useState(0);
  const latestRef = useRef({ src, options });
  useEffect(() => {
    latestRef.current = { src, options };
  });
  const [where, from, length] = sameAs(src);
  const { locale } = options;
  useEffect(() => {
    const stop = new AbortController();
    let added: FontFace | undefined;
    const start = async (): Promise<void> => {
      const now = latestRef.current;
      const { state: next, face } = await open(now.src, {
        locale,
        unpack: now.options.unpack,
        signal: stop.signal,
      });
      if (stop.signal.aborted) return;
      if (face !== undefined) document.fonts.add(face);
      added = face;
      setState(next);
      const { onLoad, onError } = latestRef.current.options;
      if (next.status === 'ready') onLoad?.(next.info);
      if (next.status === 'failed') onError?.(next.error);
    };
    setState(LOADING);
    void start();
    return () => {
      stop.abort();
      if (added !== undefined) document.fonts.delete(added);
    };
  }, [where, from, length, locale, tries]);
  return { state, retry: () => setTries((before) => before + 1) };
}

/** Copying as state: for `CopyButton`, and for an app that draws its own. */
import { useEffect, useRef, useState } from '#jsx';

import { copyErrorOf, writeClipboard, type CopyContent, type CopyError } from './clipboard';

/** How long it says that it copied, in milliseconds. */
const SAID = 3000;

export type CopyOptions = {
  /** Told when it is on the clipboard. */
  onCopy?: (() => void) | undefined;
  /** Told what the browser said when nothing was copied, and what that means. */
  onError?: ((error: unknown, reason: CopyError) => void) | undefined;
};

export type CopyState = {
  /** `copied` for 3 seconds after it is done. */
  state: 'idle' | 'copying' | 'copied';
  /** Why nothing was copied, until the next try. */
  error: CopyError | undefined;
  /** Copies a text, a picture or both. Call it from a press: browsers allow it only then. */
  copy: (content: string | CopyContent) => void;
};

type Live = Pick<CopyState, 'error' | 'state'>;

/** The clipboard as state and one call. It only writes: what is on the clipboard is never read. */
export function useCopy(options: CopyOptions = {}): CopyState {
  const [live, setLive] = useState<Live>({ state: 'idle', error: undefined });
  /** Counts the presses, so that only the last one is told about. */
  const runRef = useRef(0);
  // The call reads what is drawn last
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  });
  useEffect(
    () => () => {
      runRef.current += 1;
    },
    [],
  );
  useEffect(() => {
    if (live.state !== 'copied') return undefined;
    const timer = setTimeout(() => setLive({ state: 'idle', error: undefined }), SAID);
    return () => clearTimeout(timer);
  }, [live.state]);

  const write = async (content: CopyContent, run: number): Promise<void> => {
    let failure: { error: unknown; reason: CopyError } | undefined;
    try {
      await writeClipboard(content);
    } catch (error) {
      failure = { error, reason: copyErrorOf(error) };
    }
    if (run !== runRef.current) return;
    setLive({ state: failure === undefined ? 'copied' : 'idle', error: failure?.reason });
    if (failure === undefined) optionsRef.current.onCopy?.();
    else optionsRef.current.onError?.(failure.error, failure.reason);
  };
  const copy = (content: string | CopyContent): void => {
    runRef.current += 1;
    setLive({ state: 'copying', error: undefined });
    void write(typeof content === 'string' ? { text: content } : content, runRef.current);
  };
  return { ...live, copy };
}

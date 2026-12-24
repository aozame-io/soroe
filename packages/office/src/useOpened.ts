/** Loads a file and opens it, for as long as the viewer shows it. */
import { useEffect, useRef, useState } from '#jsx';

import { officeError, type OfficeError, type OfficeErrorKind } from './errors';
import { bytesOf, sameAs, type OfficeSource } from './load';

export type Opened<T> =
  | { status: 'loading' }
  | { status: 'ready'; file: T; bytes: Uint8Array<ArrayBuffer> }
  | { status: 'error'; kind: OfficeErrorKind };

export type OpenOptions<T> = {
  src: OfficeSource;
  withCredentials: boolean | undefined;
  /** Reads the bytes. The same function on every draw. */
  open: (bytes: Uint8Array<ArrayBuffer>, signal: AbortSignal) => Promise<T>;
  /** Gives back what an open file holds. The same function on every draw. */
  close?: (file: T) => void;
  onOpen: (file: T) => void;
  onError: ((error: OfficeError) => void) | undefined;
};

export function useOpened<T>(options: OpenOptions<T>): { state: Opened<T>; retry: () => void } {
  const { src, withCredentials, open, close } = options;
  const [state, setState] = useState<Opened<T>>({ status: 'loading' });
  const [tries, setTries] = useState(0);
  // What is called later is what the app passes now
  const latestRef = useRef(options);
  useEffect(() => {
    latestRef.current = options;
  });
  const [where, from, size] = sameAs(src);
  useEffect(() => {
    const giveUp = new AbortController();
    const { signal } = giveUp;
    let file: T | undefined;
    const run = async (): Promise<void> => {
      setState({ status: 'loading' });
      try {
        const bytes = await bytesOf(latestRef.current.src, { signal, withCredentials });
        const opened = await open(bytes, signal);
        if (signal.aborted) {
          close?.(opened);
          return;
        }
        file = opened;
        setState({ status: 'ready', file: opened, bytes });
        latestRef.current.onOpen(opened);
      } catch (error) {
        if (signal.aborted) return;
        const failure = officeError(error);
        setState({ status: 'error', kind: failure.kind });
        latestRef.current.onError?.(failure);
      }
    };
    void run();
    return () => {
      giveUp.abort();
      if (file !== undefined) close?.(file);
    };
  }, [where, from, size, withCredentials, open, close, tries]);
  return {
    state,
    retry: () => {
      setTries(tries + 1);
    },
  };
}

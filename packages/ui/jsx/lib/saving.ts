/** Work that the app may do elsewhere, such as saving a comment: whether it is going on, and whether it failed. */
import { useRef, useState } from '#jsx';

export type Saving = {
  isBusy: boolean;
  hasFailed: boolean;
  /** Does the work, waits where it returns a promise, and goes on with `done` when it went well. */
  run: (work: () => unknown, done?: () => void) => void;
  /** Forgets the failure. */
  reset: () => void;
};

export function useSaving(): Saving {
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle');
  // A second press can come before the first is drawn
  const isBusyRef = useRef(false);
  const go = async (work: () => unknown, done: (() => void) | undefined): Promise<void> => {
    isBusyRef.current = true;
    setState('busy');
    try {
      await work();
      isBusyRef.current = false;
      setState('idle');
    } catch {
      isBusyRef.current = false;
      setState('failed');
      return;
    }
    done?.();
  };
  return {
    isBusy: state === 'busy',
    hasFailed: state === 'failed',
    run(work, done) {
      if (!isBusyRef.current) void go(work, done);
    },
    reset() {
      if (!isBusyRef.current) setState('idle');
    },
  };
}

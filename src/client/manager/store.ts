/**
 * UI preferences in localStorage (`wc:<key>`), read back as `unknown` and narrowed by the caller.
 * Needs no DOM, so any module can use it.
 */
export const store = {
  get: (k: string): unknown => {
    try {
      const v = localStorage.getItem(`wc:${k}`);
      return v === null ? undefined : (JSON.parse(v) as unknown);
    } catch {
      return undefined;
    }
  },
  set: (k: string, v: unknown): void => {
    try {
      localStorage.setItem(`wc:${k}`, JSON.stringify(v));
    } catch {
      // Storage is full or disabled (private mode): preferences just won't persist.
    }
  },
};

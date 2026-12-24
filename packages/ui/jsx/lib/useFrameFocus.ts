import { useEffect, useState } from '#jsx';

/** How long after a Tab key the focus may arrive in the frame and still count as brought by the key. */
const KEY_TIME = 500;

/**
 * Whether the Tab key took the focus into the frame. No CSS selector says so (`:focus` and
 * `:focus-within` never hold for an `<iframe>`), and without a line a keyboard user cannot see where the
 * focus went when the page inside shows none. A click inside draws no line.
 */
export function useFrameFocus(frameRef: { readonly current: HTMLIFrameElement | null }): boolean {
  const [isFocused, setIsFocused] = useState(false);
  useEffect(() => {
    let lastTab = -KEY_TIME;
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Tab') lastTab = event.timeStamp;
    };
    // The window loses the focus when it goes into a frame, and has it back when it comes out
    const onBlur = (event: FocusEvent): void => {
      const isInside = frameRef.current !== null && document.activeElement === frameRef.current;
      setIsFocused(isInside && event.timeStamp - lastTab < KEY_TIME);
    };
    const onFocus = (): void => setIsFocused(false);
    globalThis.addEventListener('keydown', onKey, true);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    return () => {
      globalThis.removeEventListener('keydown', onKey, true);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
    };
  }, [frameRef]);
  return isFocused;
}

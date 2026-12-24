/** One menu for all files of a list: it opens for the one that was asked. For FileBrowser. */
import { useEffect, useRef, useState } from '#jsx';

type Asked = { id: string; x: number; y: number };

/**
 * `ContextMenu` opens at once, and a menu for each of a thousand files would be a thousand menus. So
 * the first event only says which file it is; once its actions are drawn, a second one opens them.
 */
export function useFileMenu(onAsk: ((id: string) => void) | undefined) {
  const listRef = useRef<HTMLDivElement>(null);
  const [asked, setAsked] = useState<Asked | undefined>(undefined);
  const askRef = useRef(onAsk);
  const isOpeningRef = useRef(false);
  const rowOf = (id: string): HTMLElement | undefined =>
    [...(listRef.current?.querySelectorAll<HTMLElement>('[data-file]') ?? [])].find(
      (row) => row.dataset['file'] === id,
    );
  useEffect(() => {
    askRef.current = onAsk;
  }, [onAsk]);
  const ask = (id: string, x: number, y: number): void => {
    askRef.current?.(id);
    setAsked({ id, x, y });
  };
  useEffect(() => {
    const list = listRef.current;
    if (list === null) return undefined;
    // On the element: React hears events at the root of the page, after `ContextMenu` did
    const onMenu = (e: MouseEvent): void => {
      if (isOpeningRef.current) return;
      e.stopPropagation();
      const target = e.target instanceof Element ? e.target : null;
      const row = target?.closest<HTMLElement>('[data-file]');
      const id = row?.dataset['file'];
      // Beside the files, and in the field of a new name, the browser's own menu
      if (askRef.current === undefined || row === null || row === undefined || id === undefined)
        return;
      if (target?.closest('input[type="text"], input:not([type])') !== null) return;
      e.preventDefault();
      // The keyboard says no point: at the file then
      const isByKey = e.button !== 2 && e.clientX === 0 && e.clientY === 0;
      const { left, top, height } = row.getBoundingClientRect();
      if (isByKey) ask(id, left + height / 2, top + height / 2);
      else ask(id, e.clientX, e.clientY);
    };
    list.addEventListener('contextmenu', onMenu);
    return () => list.removeEventListener('contextmenu', onMenu);
  }, []);
  useEffect(() => {
    if (asked === undefined) return;
    isOpeningRef.current = true;
    const { id, x, y } = asked;
    const at = { clientX: x, clientY: y, button: 2, bubbles: true, cancelable: true };
    rowOf(id)?.dispatchEvent(new MouseEvent('contextmenu', at));
    isOpeningRef.current = false;
  }, [asked]);
  return { listRef, rowOf, askedFor: asked?.id, ask };
}

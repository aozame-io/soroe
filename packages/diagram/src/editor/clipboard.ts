/** Copy, cut and paste. The events of the browser need no permission, unlike asking for the clipboard. */
import type { Commands } from './commands';
import type { Editor } from './editor';
import { isBeside } from './panelKeys';

export type ClipboardOptions = {
  editor: Editor;
  commands: Commands;
  onPictures: (files: readonly Blob[]) => void;
  /** The whole editor, with the panels. */
  whole: HTMLElement | null;
  signal: AbortSignal;
};

export function holdClipboard(
  host: HTMLElement,
  { editor, commands, onPictures, whole, signal }: ClipboardOptions,
): void {
  const page = host.ownerDocument;
  const paste = async (text: string): Promise<void> => {
    try {
      await commands.paste(text);
    } catch {
      // It began like a drawing and was none: nothing is pasted
    }
  };
  const act = (event: ClipboardEvent): void => {
    const { activeElement } = page;
    // A text that is marked in a panel is copied as the text it is
    const isBesideIt =
      isBeside(host, whole, activeElement) && page.getSelection()?.isCollapsed !== false;
    if ((activeElement !== host && !isBesideIt) || event.clipboardData === null) return;
    const isFixed = editor.state().fixed;
    if (event.type === 'paste') {
      const text = event.clipboardData.getData('text/plain');
      // A text comes first: a table is copied with a picture of itself
      const files = text === '' ? [...event.clipboardData.files] : [];
      if (isFixed || (text === '' && files.length === 0)) return;
      event.preventDefault();
      if (files.length > 0) onPictures(files);
      else void paste(text);
      return;
    }
    const text = commands.copied();
    if (text === undefined) return;
    event.clipboardData.setData('text/plain', text);
    event.preventDefault();
    if (event.type === 'cut' && !isFixed) commands.remove();
  };
  // Only the page as a whole is sure to get them
  for (const name of ['copy', 'cut', 'paste'] as const)
    page.addEventListener(name, act, { signal });
}

/** Copy, cut and paste. The events of the browser need no permission, unlike asking for the clipboard. */
import type { Commands } from './commands';
import type { Editor } from './editor';

export function holdClipboard(
  host: HTMLElement,
  { editor, commands, signal }: { editor: Editor; commands: Commands; signal: AbortSignal },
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
    if (page.activeElement !== host || event.clipboardData === null) return;
    const isFixed = editor.state().fixed;
    if (event.type === 'paste') {
      const text = event.clipboardData.getData('text/plain');
      if (isFixed || text === '') return;
      event.preventDefault();
      void paste(text);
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

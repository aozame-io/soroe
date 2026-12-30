/**
 * What the reader wrote in the Code tab, by story. It is kept while the page is open, so that going to
 * another story and back loses nothing. It is not in the address, nor stored: a link that carried code
 * would run it for whoever opens it.
 */
import type { App } from '../app';
import { state } from '../state';

type Edit = { code: string; error?: string | undefined };
const edits = new Map<string, Edit>();

/** Long enough to type a word without drawing half of it. */
const PAUSE_MS = 300;
let pause: ReturnType<typeof setTimeout> | undefined;

/** The code written for a story; `undefined`: it is as its file has it. */
export const editOf = (id: string | undefined): Edit | undefined =>
  id === undefined ? undefined : edits.get(id);

/** Takes `code` for the story, and draws it once the reader stops typing. The story's own code ends the edit. */
export function editCode(app: App, id: string, code: string, own: string): void {
  const back = code === own;
  if (back) edits.delete(id);
  else edits.set(id, { code, error: edits.get(id)?.error });
  clearTimeout(pause);
  pause = setTimeout(
    () => {
      app.post({ type: 'editCode', id, code: edits.get(id)?.code });
    },
    back ? 0 : PAUSE_MS,
  );
  app.renderPanel();
}

/** The preview tried the code: it is on screen, or `error` says why not. */
export function codeChecked(id: string, error: string | undefined): void {
  const edit = edits.get(id);
  if (edit !== undefined) edits.set(id, { ...edit, error });
}

/** Whether the canvas shows what the reader wrote, and not the story of the file. */
export const isEdited = (): boolean => editOf(state.selectedId) !== undefined;

/** What is in the hand of someone who draws, and what can be done with the drawing. No DOM but the event of a key. */

/** `none` leaves the page to the user, with the drawing over it. */
export type Tool =
  | 'none'
  | 'laser'
  | 'pen'
  | 'line'
  | 'arrow'
  | 'rectangle'
  | 'ellipse'
  | 'text'
  | 'eraser';

export type Pen = { tool: Tool; color: string; width: number };
/** What the buttons for the whole drawing do. */
export type Act = 'undo' | 'redo' | 'clear';
/** Which of them have something to do now. */
export type Can = { undo: boolean; redo: boolean; clear: boolean };

/** The usual keys: Ctrl/⌘+Z, with Shift for redo, and Ctrl+Y. */
export function historyKey(
  e: Pick<KeyboardEvent, 'altKey' | 'ctrlKey' | 'key' | 'metaKey' | 'shiftKey'>,
): 'undo' | 'redo' | undefined {
  if (!(e.ctrlKey || e.metaKey) || e.altKey) return undefined;
  const key = e.key.toLowerCase();
  if (key === 'z') return e.shiftKey ? 'redo' : 'undo';
  return key === 'y' && !e.shiftKey ? 'redo' : undefined;
}

/** What only the editor needs from hono/jsx (`editing.react.ts`). */
export { useId, useRef, useState } from 'hono/jsx';
export { useEffect } from '../../ui/jsx/runtime.honoEffects';

/**
 * The text of a `<textarea>`. On a server hono/jsx writes `value` as an attribute, which a
 * `<textarea>` does not read: the text has to stand between the tags as well.
 */
export const typedText = (text: string): { value: string; children?: string } => ({
  value: text,
  children: text,
});

/** What only the editor needs from Preact (`editing.react.ts`). */
export { useEffect, useId, useRef, useState } from 'preact/hooks';

/** The text of a `<textarea>`. */
export const typedText = (text: string): { value: string; children?: string } => ({ value: text });

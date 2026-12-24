/** What only the editor needs from React: state and effects, which `Markdown` must not bring to a server component. */
export { useEffect, useId, useRef, useState } from 'react';

/** The text of a `<textarea>`: React writes `value` between the tags on a server. */
export const typedText = (text: string): { value: string; children?: string } => ({ value: text });

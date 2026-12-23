/**
 * The addon's canvas half: a page whose file is named `*.slides.mdx` is shown one slide at a time.
 * The deck's code is loaded only on such a page.
 */
import { onDocsRendered, onStoryRendered } from '@soroe/soroe/preview-api';

import { isDeck } from './slides';

let leave: (() => void) | undefined;
/** Closes the speaker's window; there is none before a deck was shown. */
let closeNotes: (() => void) | undefined;

/** The deck's keys and marks go when something else is opened. */
function close(): void {
  leave?.();
  leave = undefined;
}

/** `parameters.slides` of the preview, when it is an object. */
function settings(parameters: Record<string, unknown>): Record<string, unknown> {
  const { slides } = parameters;
  return typeof slides === 'object' && slides !== null && !Array.isArray(slides)
    ? { ...slides }
    : {};
}

onDocsRendered(async (page, parameters) => {
  close();
  if (!isDeck(page.importPath)) {
    closeNotes?.();
    return;
  }
  const deck = await import('./deck');
  close();
  ({ closeNotes } = deck);
  leave = deck.showDeck(page.id, { theme: settings(parameters)['theme'] });
});

onStoryRendered(() => {
  close();
  closeNotes?.();
});

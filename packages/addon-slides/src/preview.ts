/**
 * The addon's canvas half: a page whose file is named `*.slides.mdx` is shown one slide at a time.
 * The deck's code is loaded only on such a page.
 */
import { onDocsRendered, onStoryRendered } from '@soroe/soroe/preview-api';

import { isDeck } from './slides';

let leave: (() => void) | undefined;

/** The deck's keys and marks go when something else is opened. */
function close(): void {
  leave?.();
  leave = undefined;
}

onDocsRendered(async (page) => {
  close();
  if (!isDeck(page.importPath)) return;
  const { showDeck } = await import('./deck');
  close();
  leave = showDeck(page.id);
});

onStoryRendered(close);

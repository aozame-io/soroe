/**
 * The SvelteKit framework's preview annotations (loaded through ./preset.ts before the project's
 * addons and preview, as Storybook's framework annotations are): before every story, the `$app/*`
 * mocks go back to their defaults and link clicks go to the `link` spy, as in Storybook's
 * `@storybook/sveltekit` (src/preview.ts, src/mocks/link-clicks.ts).
 */
import type { StoryContext } from '../../../shared/types';
import { beginDocsStory, resetMocks } from './mocks/docsIsolation';
import { link, setAfterNavigate } from './mocks/navigation';
import { pageDefaultsChanged, resetAppState } from './mocks/state.svelte';

const SAME_WINDOW = new Set(['', '_self', '_parent', '_top']);

/**
 * SvelteKit's router turns link clicks into client-side navigations; the catalog has none, so a
 * click goes to `link` instead. Like SvelteKit, clicks that open another window or download, use
 * another button or a modifier key, or were already handled are left to the browser.
 */
function onClick(event: MouseEvent): void {
  if (event.defaultPrevented || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const anchor = event
    .composedPath()
    .find((el): el is Element => el instanceof Element && el.localName === 'a');
  const href = anchor?.getAttribute('href');
  if (anchor === undefined || href === null || href === undefined) return;
  const target = anchor.getAttribute('target')?.toLowerCase() ?? '';
  if (!SAME_WINDOW.has(target) || anchor.hasAttribute('download')) return;
  event.preventDefault();
  link(href, event);
}

/** In docs mode several stories share the page: each handles only the clicks in its own canvas. */
function interceptLinkClicks(canvasElement: HTMLElement, viewMode: string): () => void {
  const listener = (event: MouseEvent): void => {
    if (viewMode === 'docs' && !event.composedPath().includes(canvasElement)) return;
    onClick(event);
  };
  const doc = canvasElement.ownerDocument;
  doc.addEventListener('click', listener);
  return () => {
    doc.removeEventListener('click', listener);
  };
}

/** Thrown for the parameters that Storybook 11 (and soroe) replaced with `beforeEach`. */
class SvelteKitMockParametersRemovedError extends Error {
  constructor(key: string) {
    super(
      `parameters.${key} was removed. Set the $app/* mocks in beforeEach instead, as in Storybook 11: ` +
        "`page.url = new URL(...)` (from '$app/state'), `formAction.mockResolvedValue(...)` " +
        "(from '@soroe/soroe/sveltekit/forms.mock'), `mocked(goto).mockImplementation(...)`.",
    );
    this.name = 'SvelteKitMockParametersRemovedError';
  }
}

export function beforeEach({
  id,
  parameters,
  canvasElement,
  viewMode,
}: Pick<StoryContext, 'id' | 'parameters' | 'canvasElement' | 'viewMode'>): () => void {
  ['sveltekit_experimental', 'sveltekit'].forEach((key) => {
    if (parameters[key] !== undefined) throw new SvelteKitMockParametersRemovedError(key);
  });
  const endDocsStory =
    viewMode === 'docs' ? beginDocsStory(id, canvasElement, pageDefaultsChanged()) : undefined;
  resetMocks(() => {
    resetAppState();
    setAfterNavigate({});
  });
  const stopLinkClicks = interceptLinkClicks(canvasElement, viewMode);
  return () => {
    stopLinkClicks();
    endDocsStory?.();
  };
}

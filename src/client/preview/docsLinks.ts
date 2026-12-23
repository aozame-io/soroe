/**
 * Links on docs pages to other pages of the catalog, written as in Storybook:
 * `[Button](?path=/docs/components-button--docs)`. The address belongs to the manager, and the docs
 * page is in its iframe, where the browser would open it inside the canvas.
 */
const CATALOG_URL = /^(?:\.?\/)?(?<search>\?(?:.*&)?path=.*)$/u;
const ENTRY_PATH = /^\/(?:docs|story)\/(?<id>.+)$/u;

/**
 * Finds a catalog link of the page itself (a story's own links stay the story's) and points it at
 * the manager's own address, for a new tab or a page without the manager around it.
 */
function catalogLink(target: EventTarget | null): { a: Element; search: string } | undefined {
  const a = target instanceof Element ? target.closest('a[href]') : null;
  if (a?.closest('.docs-story') !== null) return undefined;
  const search = CATALOG_URL.exec(a.getAttribute('href') ?? '')?.groups?.['search'];
  if (search === undefined) return undefined;
  a.setAttribute('href', `./${search}`);
  return { a, search };
}

const pointAtManager = (e: Event): void => {
  catalogLink(e.target);
};

/** Opens such links in the manager, when there is one around the page. */
export function followCatalogLinks(
  root: HTMLElement,
  post: (msg: { type: 'navigate'; id: string }) => void,
  embedded = globalThis.parent !== globalThis.window,
): void {
  root.addEventListener('auxclick', pointAtManager);
  root.addEventListener('contextmenu', pointAtManager);
  root.addEventListener('click', (e) => {
    const link = catalogLink(e.target);
    if (link === undefined || !embedded || e.defaultPrevented) return;
    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    // A link with a target of its own (`_blank`, `_top`) is the browser's: it keeps the whole address
    if (!['', '_self'].includes(link.a.getAttribute('target') ?? '')) return;
    const path = new URLSearchParams(link.search).get('path') ?? '';
    const id = ENTRY_PATH.exec(path)?.groups?.['id'];
    if (id === undefined) return;
    e.preventDefault();
    post({ type: 'navigate', id });
  });
}

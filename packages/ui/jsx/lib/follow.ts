/** Which clicks on a link an app may take from the browser, to change the page without loading it. */

/** What is used of a click, which each framework types in its own way. */
export type LinkClick = Pick<
  MouseEvent,
  'altKey' | 'button' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'target'
>;

/** The link that a click follows in this window. With a key held it opens elsewhere. */
export function linkOf(e: LinkClick): HTMLAnchorElement | undefined {
  if (e.button !== 0 || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return undefined;
  const link = e.target instanceof Element ? e.target.closest('a[href]') : null;
  if (!(link instanceof HTMLAnchorElement) || link.hasAttribute('download')) return undefined;
  return link.target === '' || link.target === '_self' ? link : undefined;
}

/** The address as it is written on the link, if it is another page of the same site. */
export function pageOf(link: HTMLAnchorElement): string | undefined {
  if (link.relList.contains('external') || link.origin !== location.origin) return undefined;
  const isHere = link.pathname === location.pathname && link.search === location.search;
  // Only to another place in this page: the browser goes there
  if (isHere && link.href.includes('#')) return undefined;
  return link.getAttribute('href') ?? undefined;
}

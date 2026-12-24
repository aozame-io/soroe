/**
 * The links of a page: a place over the page for each, which leads to an address or to a page of the
 * file. A PDF can name any address, also one that runs a script: only the kinds below become links.
 */
import type { PdfLink } from './engine';

/** What an address in a PDF may start with. `javascript:`, `data:`, `file:` and the rest lead nowhere. */
const ALLOWED = new Set(['http:', 'https:', 'mailto:']);

/** The address as a link may have it, or nothing where it is of another kind or no address at all. */
export function safeAddress(url: string): string | undefined {
  // Relative to nothing: an address in a PDF is whole, and a part of one would lead into the app
  if (!URL.canParse(url)) return undefined;
  const parsed = new URL(url);
  return ALLOWED.has(parsed.protocol) ? parsed.href : undefined;
}

export type LinkOptions = {
  classes: { links: string; link: string };
  scale: number;
  /** How many pages the file has: a link to a page past the end leads nowhere. */
  pages: number;
  /** The id of the box of a page: a link to a page is a link to that element, as a link in a page is. */
  idOf: (page: number) => string;
  /** The name of a link to a page for screen readers: `Go to page 3`. */
  label: (page: number) => string;
  onPage: (page: number) => void;
};

function linkOf(doc: Document, link: PdfLink, options: LinkOptions): HTMLAnchorElement | undefined {
  const anchor = doc.createElement('a');
  const address = link.url === undefined ? undefined : safeAddress(link.url);
  if (address !== undefined) {
    anchor.href = address;
    // Another tab, which gets no hold of this one and is not told where the reader came from
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    // The words of the link are in the text of the page, under it: its name is where it leads
    anchor.setAttribute('aria-label', address);
  } else if (link.page !== undefined && link.page >= 1 && link.page <= options.pages) {
    const to = link.page;
    anchor.href = `#${options.idOf(to)}`;
    anchor.dataset['to'] = String(to);
    anchor.setAttribute('aria-label', options.label(to));
    anchor.addEventListener('click', (event) => {
      event.preventDefault();
      options.onPage(to);
    });
  } else return undefined;
  anchor.className = options.classes.link;
  const { scale } = options;
  anchor.style.left = `${link.left * scale}px`;
  anchor.style.top = `${link.top * scale}px`;
  anchor.style.width = `${link.width * scale}px`;
  anchor.style.height = `${link.height * scale}px`;
  return anchor;
}

/** The links over a page, or nothing where the page has none that lead somewhere. */
export function linksLayer(
  doc: Document,
  links: readonly PdfLink[],
  options: LinkOptions,
): HTMLElement | undefined {
  const anchors = links.flatMap((link) => linkOf(doc, link, options) ?? []);
  if (anchors.length === 0) return undefined;
  const layer = doc.createElement('div');
  layer.className = options.classes.links;
  layer.append(...anchors);
  return layer;
}

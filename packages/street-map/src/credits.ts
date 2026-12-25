/** Whom the map names in its corner. The licence of the data asks for it, so there is always somebody. */
import type { MapCredit, MapPicture } from './engine';

/** What the licence of OpenStreetMap asks for: the name, and a way to the licence. */
export const OPENSTREETMAP: MapCredit = {
  text: '© OpenStreetMap',
  href: 'https://www.openstreetmap.org/copyright',
};

const isList = (credit: MapCredit | readonly MapCredit[]): credit is readonly MapCredit[] =>
  Array.isArray(credit);

export function givenCredits({ credit }: MapPicture): readonly MapCredit[] {
  if (credit === undefined) return [];
  return isList(credit) ? credit : [credit];
}

/** An address that may be a link: nothing that would run. */
function safeHref(href: string | null | undefined): string | undefined {
  if (href === null || href === undefined || !URL.canParse(href)) return undefined;
  return /^https?:$/u.test(new URL(href).protocol) ? href : undefined;
}

/** The app's own first, then those of the map data, each once. OpenStreetMap when nobody is named. */
export function creditsOf(given: readonly MapCredit[], ofData: readonly MapCredit[]): MapCredit[] {
  const named = new Map<string, MapCredit>();
  [...given, ...ofData].forEach(({ text, href }) => {
    const name = text.trim();
    const link = safeHref(href);
    if (name !== '' && !named.has(name))
      named.set(name, link === undefined ? { text: name } : { text: name, href: link });
  });
  return named.size === 0 ? [OPENSTREETMAP] : [...named.values()];
}

/**
 * The credits in a piece of HTML, as styles and tile servers write them. Only its texts and the addresses
 * of its links are taken: the HTML itself, which comes from elsewhere, never gets onto the page.
 */
export function readCredits(html: string): MapCredit[] {
  const { body } = new DOMParser().parseFromString(html, 'text/html');
  const found: MapCredit[] = [];
  let loose = '';
  const end = (): void => {
    const text = loose.replaceAll(/\s+/gu, ' ').trim();
    // Only what stood between two links: `|`, `,`, `·`
    if (/[\p{L}\p{N}]/u.test(text)) found.push({ text });
    loose = '';
  };
  const read = (node: Node): void => {
    if (node instanceof Element && /^(?:script|style|template)$/iu.test(node.tagName)) return;
    if (node instanceof Element && node.tagName === 'A') {
      const before = loose.trim();
      const text = node.textContent.replaceAll(/\s+/gu, ' ').trim();
      const href = safeHref(node.getAttribute('href'));
      // `© <a>OpenStreetMap</a>`: the sign belongs to the name after it
      const sign = before.endsWith('©') ? '© ' : '';
      if (sign !== '') loose = before.slice(0, -1);
      end();
      if (text !== '')
        found.push(href === undefined ? { text: sign + text } : { text: sign + text, href });
      return;
    }
    if (node.childNodes.length === 0) loose += node.nodeType === 3 ? (node.textContent ?? '') : '';
    node.childNodes.forEach((child) => {
      read(child);
    });
  };
  read(body);
  end();
  return found;
}

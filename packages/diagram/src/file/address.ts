/** Where a link on a thing goes. Files come from anybody, so only few kinds of addresses are ever opened. */

/** Another page of the drawing, or an address outside of it. */
export type Target = { readonly page: string } | { readonly address: string };

/** In a file, a link to a page is this and the id of the page. */
const PAGE = 'data:page/id,';
export const toPage = (id: string): string => `${PAGE}${id}`;

const SAFE = new Set(['http:', 'https:', 'mailto:']);
const WITH_SCHEME = /^(?:https?:\/\/|mailto:)/iu;
/** `example.com/way`, as it is often typed. */
const BARE = /^(?:localhost|[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+)(?::\d+)?(?:[/?#]|$)/iu;

/** What the link opens; nothing for one that may not be opened, such as `javascript:`. */
export function targetOf(link: string | undefined): Target | undefined {
  const text = (link ?? '').trim();
  if (text.startsWith(PAGE)) return { page: text.slice(PAGE.length) };
  const whole = WITH_SCHEME.test(text) ? text : BARE.test(text) ? `https://${text}` : undefined;
  if (whole === undefined || !URL.canParse(whole)) return undefined;
  const { protocol, href } = new URL(whole);
  return SAFE.has(protocol) ? { address: href } : undefined;
}
/** The address outside of the drawing that the link opens. */
export function addressOf(link: string | undefined): string | undefined {
  const target = targetOf(link);
  return target !== undefined && 'address' in target ? target.address : undefined;
}

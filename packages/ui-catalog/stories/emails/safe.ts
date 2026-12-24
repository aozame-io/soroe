/**
 * What keeps a value from outside (a name, an address, a link) from changing the mail it is put in.
 * Every text goes through `plain`, every text in HTML through `escapeHtml`, and every link through
 * `safeUrl`.
 */

/**
 * Line ends and other control characters, and the marks that turn the direction of a text around.
 * A line end in a subject would start a new header of the mail; a turned text can show
 * `gpj.exe` as `exe.jpg`.
 */
const UNSEEN = /[\p{Cc}\u061C\u200E\u200F\u2028-\u202E\u2066-\u2069]+/gu;

/** One line of text for people: no control characters, and no longer than `max` letters. */
export function plain(value: string, max = 200): string {
  const line = value.replaceAll(UNSEEN, ' ').replaceAll(/\s+/gu, ' ').trim();
  // What a reader counts as one letter: a family of four people is one, made of seven
  const letters = Array.from(new Intl.Segmenter().segment(line), ({ segment }) => segment);
  return letters.length > max ? `${letters.slice(0, max - 1).join('')}…` : line;
}

const ENTITIES: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/** A text as HTML shows it, between tags or in an attribute in quotes. */
export const escapeHtml = (text: string): string =>
  text.replaceAll(/[&<>"']/gu, (letter) => ENTITIES[letter] ?? letter);

/**
 * The link as a mail may hold it: `https`, without a name or a password before the host, and, when
 * `hosts` is given, on one of those hosts only. Anything else throws, so that a mail with a wrong
 * link is not sent at all.
 */
export function safeUrl(value: string, hosts?: readonly string[]): string {
  const url = URL.canParse(value) ? new URL(value) : undefined;
  if (url?.protocol !== 'https:' || url.username !== '' || url.password !== '')
    throw new TypeError(`Not a link for a mail: ${plain(value, 80)}`);
  if (hosts !== undefined && !hosts.includes(url.hostname))
    throw new TypeError(`A link to a host that is not ours: ${url.hostname}`);
  return url.href;
}

/**
 * The words with their `{names}` filled in. Each value is made one plain line first. A value is
 * never read again, so `{link}` inside a name stays those six letters. A name without a value
 * throws: a mail that says "Hello {name}" must not be sent.
 */
export function fill(words: string, values: Readonly<Record<string, string>> = {}): string {
  return words.replaceAll(/\{(?<name>\w+)\}/gu, (_, name: string) => {
    const value = values[name];
    if (value === undefined) throw new TypeError(`No value for {${name}}`);
    return plain(value);
  });
}

/** `aoi@example.com` as `a••@example.com`: enough to know it again, not enough to learn it. */
export function maskEmail(address: string): string {
  const at = address.lastIndexOf('@');
  if (at < 1) return '•••';
  const first = String.fromCodePoint(address.codePointAt(0) ?? 0);
  return `${first}••${address.slice(at)}`;
}

/** Where a link may lead, and where a picture may come from: nothing that runs as a script. */
const ALLOWED = {
  link: new Set(['http', 'https', 'mailto', 'tel']),
  picture: new Set(['http', 'https']),
} as const;

/**
 * What a browser drops before it reads an address, in its order: first spaces and controls at the
 * ends, then tabs and line ends anywhere.
 */
const ENDS = /^[\0-\u0020]+|[\0-\u0020]+$/gu;
const BREAKS = /[\t\n\r]/gu;

/**
 * The address as the browser will read it, when it is one a text from anybody may have: on the web
 * (`https:`, `http:`), a mail or a phone number for a link, or a path on this site. Anything else, such
 * as `javascript:` or `data:`, is `undefined`, also in capitals or with tabs inside.
 */
export function safeUrl(url: string, kind: keyof typeof ALLOWED): string | undefined {
  const read = url.replaceAll(ENDS, '').replaceAll(BREAKS, '');
  const scheme = /^(?<name>[A-Za-z][\d+.A-Za-z-]*):/u.exec(read)?.groups?.['name'];
  if (scheme === undefined) return read;
  return ALLOWED[kind].has(scheme.toLowerCase()) ? read : undefined;
}

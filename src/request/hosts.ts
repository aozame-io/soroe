/**
 * Who the dev server answers (and `soroe preview`, which only reads). It reads the project's sources and runs tests, so a
 * website open in the same browser must not reach it:
 *
 * - the `Host` of every request must be this machine, an address, the `--host` name or one of
 *   `core.allowedHosts`. That stops DNS rebinding, where a website points its own name at this
 *   machine and so becomes "the same origin" as the catalog;
 * - a request that changes something, and the dev socket, must come from the catalog's own page;
 * - files other catalogs compose (`index.json`, the manifests) are readable by pages of this machine
 *   and of the allowed hosts, not by every website.
 *
 * As in Storybook (`core.allowedHosts`), this does not keep out other machines when `--host` opens
 * the server to a network: whoever can reach it there can do what the catalog's page can.
 */

/** Which names the dev server goes by. */
export type HostRules = {
  /** The name given to `--host`. */
  host?: string | undefined;
  /** `core.allowedHosts`: more names (`.example.com` also covers its subdomains); `true` allows any. */
  allowed: readonly string[] | true;
};

/** A hostname as `URL` writes it is an address when it is IPv6 in brackets or dotted numbers. */
export const isAddress = (host: string): boolean => host.startsWith('[') || /^[\d.]+$/u.test(host);

export const isLoopback = (host: string): boolean =>
  host === 'localhost' ||
  host.endsWith('.localhost') ||
  host === '[::1]' ||
  (isAddress(host) && host.startsWith('127.'));

/** `Example.COM.` and `example.com` are one name. */
const normal = (name: string): string => name.toLowerCase().replace(/\.$/u, '');

function isListed(name: string, allowed: readonly string[]): boolean {
  return allowed.some((entry) => {
    const rule = normal(entry);
    return rule.startsWith('.') ? name === rule.slice(1) || name.endsWith(rule) : name === rule;
  });
}

/** A name the user gave the server: `--host` or `core.allowedHosts`. */
function isNamed(name: string, rules: HostRules): boolean {
  if (rules.host !== undefined && name === normal(rules.host)) return true;
  return rules.allowed !== true && isListed(name, rules.allowed);
}

/**
 * Whether `hostname` (of a `Host` header) may be this server. A name can be pointed at any address
 * by whoever owns it; an address cannot, so every address is accepted.
 */
export function isAllowedHost(hostname: string, rules: HostRules): boolean {
  if (rules.allowed === true) return true;
  const name = normal(hostname);
  return isLoopback(name) || isAddress(name) || isNamed(name, rules);
}

/** The `Host` header as a URL sees it (`hostname` in lower case, IPv4 in dotted numbers). */
function hostOf(req: Request): URL | null | undefined {
  const host = req.headers.get('host');
  return host === null ? undefined : URL.parse(`http://${host}`);
}

/** Where the request was sent: its `Host`, or without one (not a browser) the URL it was made for. */
const targetOf = (req: Request): string | undefined => (hostOf(req) ?? URL.parse(req.url))?.host;

function originOf(req: Request): URL | null | undefined {
  const origin = req.headers.get('origin');
  return origin === null ? undefined : URL.parse(origin);
}

/**
 * Whether the request comes from the catalog's own page, or from no page at all (a command line
 * tool sends no `Origin`). A proxy may change the `Host`, so the names of `core.allowedHosts` and
 * `--host` count as the catalog's own too. The scheme is not compared: a proxy may add TLS.
 */
export function isOwnOrigin(req: Request, rules: HostRules): boolean {
  const origin = originOf(req);
  if (origin === undefined) return true;
  if (origin === null) return false; // `Origin: null`: a sandboxed frame, a file
  if (origin.host === targetOf(req)) return true;
  return isNamed(normal(origin.hostname), rules);
}

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

const refused = (message: string): Response =>
  new Response(message, {
    status: 403,
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
  });

/**
 * Why the dev server does not answer a request, if so. `own` says when the request must come from
 * the catalog's own page: when it changes something (`writes`), even when it only reads (`always`,
 * the dev socket), or `never` (the MCP endpoint, which has a rule of its own).
 */
export function hostRefusal(
  req: Request,
  rules: HostRules,
  own: 'writes' | 'always' | 'never' = 'writes',
): Response | undefined {
  const host = hostOf(req);
  // no `Host` at all is not a browser
  if (host !== undefined && (host === null || !isAllowedHost(host.hostname, rules)))
    return refused(
      'This host is not allowed to reach this server. Add it to `core.allowedHosts` in the config, or start the server with `--host <name>`.',
    );
  const checked = own === 'always' || (own === 'writes' && !SAFE_METHODS.has(req.method));
  if (checked && !isOwnOrigin(req, rules))
    return refused('Only the catalog itself may send this request.');
  return undefined;
}

/**
 * Headers that let the asking page read the answer, when it is a page of this machine (another
 * catalog composing this one, a tool) or of a host the user named. Other websites get none.
 */
export function readableBy(req: Request, rules: HostRules): Record<string, string> {
  const origin = originOf(req);
  const vary = { vary: 'Origin' };
  if (origin === undefined || origin === null) return vary;
  const name = normal(origin.hostname);
  const known =
    rules.allowed === true ||
    isLoopback(name) ||
    origin.host === targetOf(req) ||
    isNamed(name, rules);
  return known ? { ...vary, 'access-control-allow-origin': origin.origin } : vary;
}

/** Only names of this machine, as when nothing is configured. */
export const LOCAL_ONLY: HostRules = { allowed: [] };

/**
 * Whether a request is JSON from the catalog's own page: a page of another site cannot send
 * `content-type: application/json` without a CORS preflight, which the dev server never allows.
 */
export function isOwnJsonRequest(req: Request, rules: HostRules = LOCAL_ONLY): boolean {
  const type = (req.headers.get('content-type') ?? '').split(';')[0]?.trim().toLowerCase();
  return type === 'application/json' && isOwnOrigin(req, rules);
}

/** What the `Frame` component works out without drawing. */

/** What a sandbox can be asked to let the page inside do. */
export type FrameSandbox =
  | 'allow-downloads'
  | 'allow-forms'
  | 'allow-modals'
  | 'allow-orientation-lock'
  | 'allow-pointer-lock'
  | 'allow-popups'
  | 'allow-popups-to-escape-sandbox'
  | 'allow-presentation'
  | 'allow-same-origin'
  | 'allow-scripts'
  | 'allow-storage-access-by-user-activation'
  | 'allow-top-navigation'
  | 'allow-top-navigation-by-user-activation'
  | 'allow-top-navigation-to-custom-protocols';

/**
 * For an address of another origin: the page runs as itself (its scripts, its own origin with its
 * cookies and storage, its forms), and cannot take the page around it elsewhere, open windows, start
 * downloads or show dialogs. Without its own origin most pages do not work: the browser then refuses
 * even their own scripts and requests.
 */
const DEFAULT_SANDBOX: readonly FrameSandbox[] = [
  'allow-scripts',
  'allow-same-origin',
  'allow-forms',
];

/**
 * For an address of the app's own origin: with its own origin too, the page could reach the page
 * around it and take the sandbox off, so a sandbox that looks strict would do nothing. An app that
 * trusts the page says so (`sandbox={false}`, or its own list).
 */
const OWN_SANDBOX: readonly FrameSandbox[] = ['allow-scripts', 'allow-forms'];

/**
 * Whether an address is of the origin of the page around it. An address without a host always is. One
 * with a host is compared in a browser; a server does not know its own origin, and takes it for another.
 */
export function isOwnPage(src: string | undefined): boolean {
  if (src === undefined) return false;
  const here = (globalThis as { location?: Location }).location;
  try {
    if (here !== undefined && here.origin !== 'null')
      return new URL(src, here.href).origin === here.origin;
  } catch {
    // Not an address a browser can read: it is treated as it is written
  }
  return !/^([a-z][a-z\d+.-]*:|\/\/)/iu.test(src.trim());
}

/** The `sandbox` attribute, or none. */
export function sandboxOf(
  sandbox: readonly FrameSandbox[] | false | undefined,
  isHtml: boolean,
  fit: boolean,
  isOwn = false,
): string | undefined {
  if (sandbox === false) return undefined;
  const byDefault = isOwn ? OWN_SANDBOX : DEFAULT_SANDBOX;
  const allowed = sandbox ?? (isHtml ? [] : byDefault);
  // To measure HTML the page around has to reach it. Without scripts, the HTML cannot reach back.
  const measured = isHtml && fit && !allowed.includes('allow-scripts') ? ['allow-same-origin'] : [];
  return [...new Set([...allowed, ...measured])].join(' ');
}

/** The document in an iframe, where the page around may read it. */
export function documentIn(frame: HTMLIFrameElement): Document | undefined {
  try {
    return frame.contentDocument ?? undefined;
  } catch {
    return undefined;
  }
}

/** The page in an iframe, where the page around may read it and it has its root element yet. */
export function pageIn(frame: HTMLIFrameElement): Document | undefined {
  const page = documentIn(frame);
  // A document that is being replaced has no root for a moment, whatever its type says
  const root: Element | null | undefined = page?.documentElement;
  return root ? page : undefined;
}

/** Whether the page was there before anything listened: an iframe that a server drew. */
export function isThere(frame: HTMLIFrameElement, src: string | undefined): boolean {
  const inside = documentIn(frame);
  if (inside?.readyState === 'complete' && inside.URL !== 'about:blank') return true;
  if (src === undefined) return false;
  try {
    // The browser notes what it has fetched for an iframe, also from another origin
    return performance.getEntriesByName(new URL(src, location.href).href).length > 0;
  } catch {
    return false;
  }
}

export const isWeb = (src: string | undefined): src is string =>
  src !== undefined && /^(?:https?:)?\/\//iu.test(src);

/**
 * Query parameters of the manager URL besides `path` / `args` / `globals`, as Storybook reads them:
 * the layout ones (`full`, `nav`, `panel`, `addonPanel`, `shortcuts`) set the starting layout and
 * are dropped from the URL afterwards; any other ("custom") parameter stays in the URL and is
 * passed on to the preview iframe.
 */

const MANAGED = new Set([
  'path',
  'args',
  'globals',
  'tags',
  'statuses',
  'compare',
  'compareWith',
  'full',
  'panel',
  'nav',
  'shortcuts',
  'addonPanel',
  'tabs',
  // the preview's own parameters (standalone mode): never passed through
  'id',
  'viewMode',
]);

/** `key=value` pairs as written (encoding kept), in order. */
function rawPairs(search: string): [string, string][] {
  return search
    .replace(/^\?/u, '')
    .split('&')
    .filter((p) => p !== '')
    .map((p) => {
      const i = p.indexOf('=');
      return i === -1 ? [p, ''] : [p.slice(0, i), p.slice(i + 1)];
    });
}

function keyOf(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

/** The custom parameters, as `key=value` strings. */
export function customParams(search: string): string[] {
  return rawPairs(search)
    .filter(([k]) => !MANAGED.has(keyOf(k)))
    .map(([k, v]) => `${k}=${v}`);
}

/** `iframe.html` with the custom parameters, so stories can read them as in Storybook. */
export function previewSrc(search: string): string {
  const custom = customParams(search);
  return custom.length === 0 ? 'iframe.html' : `iframe.html?${custom.join('&')}`;
}

export type LayoutParams = {
  full?: boolean | undefined;
  nav?: boolean | undefined;
  panel?: false | 'right' | 'bottom' | undefined;
  shortcuts?: boolean | undefined;
  addonPanel?: string | undefined;
};

function parseBoolean(value: string | null): boolean | undefined {
  if (value === 'true' || value === '1') return true;
  if (value === 'false' || value === '0') return false;
  return undefined;
}

export function layoutParams(search: string): LayoutParams {
  const params = new URLSearchParams(search);
  const panel = params.get('panel');
  const addonPanel = params.get('addonPanel') ?? '';
  return {
    full: parseBoolean(params.get('full')),
    nav: parseBoolean(params.get('nav')),
    panel:
      panel === 'right' || panel === 'bottom'
        ? panel
        : parseBoolean(panel) === false
          ? false
          : undefined,
    shortcuts: parseBoolean(params.get('shortcuts')),
    addonPanel: addonPanel === '' ? undefined : addonPanel,
  };
}

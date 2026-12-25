/** Shared by the browser and the server: how an Astro render request is named. */
import { isRecord } from '../../guards';

/** Marks the browser-side stand-in of an `.astro` file (see `./plugin`). */
export const ASTRO_MARK = '__soroeAstro';

export type AstroStub = { [ASTRO_MARK]: true; id: string; name: string };

export type AstroRequest = {
  id: string;
  props: Record<string, unknown>;
  slots: Record<string, string>;
};

export function isAstroStub(v: unknown): v is AstroStub {
  return isRecord(v) && v[ASTRO_MARK] === true && typeof v['id'] === 'string';
}

/** JSON with sorted keys and without functions, so equal props give equal keys. */
export function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map((v) => stableJson(v) || 'null').join(',')}]`;
  if (isRecord(value)) {
    const entries = Object.keys(value)
      .toSorted()
      .flatMap((k) => {
        const v = stableJson(value[k]);
        return v === '' ? [] : [`${JSON.stringify(k)}:${v}`];
      });
    return `{${entries.join(',')}}`;
  }
  if (typeof value === 'function' || value === undefined || typeof value === 'symbol') return '';
  return JSON.stringify(value);
}

/** Splits story args into component props and slot HTML (`args.slots`). */
export function toRequest(id: string, args: Record<string, unknown>): AstroRequest {
  const { slots, ...props } = args;
  const slotEntries = isRecord(slots)
    ? Object.entries(slots).filter((e): e is [string, string] => typeof e[1] === 'string')
    : [];
  const plain: unknown = JSON.parse(stableJson(props) || '{}');
  return { id, props: isRecord(plain) ? plain : {}, slots: Object.fromEntries(slotEntries) };
}

/** FNV-1a (32 bit) of the request: the file name of a prerendered result in a static build. */
export function requestKey(req: AstroRequest): string {
  let hash = 0x81_1c_9d_c5;
  // oxlint-disable-next-line no-restricted-syntax -- speed: runs for every sign of what a request was given
  for (const ch of stableJson(req)) {
    hash ^= ch.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 0x01_00_01_93) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

export const RENDER_ENDPOINT = '/__soroe/astro';
export const STATIC_DIR = 'astro';
/** In a static build: why the stories of some files could not be read (one text per file). */
export const UNREAD_FILE = 'unread.json';
/** Name of the global count of stand-in modules that ran (see element.ts). */
export const SAVES = 'soroe.astro.saves';

export type AstroResult = { html: string; css: string[] };

/** In a static build, in place of the HTML of a story that threw while the build drew it. */
export type AstroFailure = { error: string };

export function isAstroResult(v: unknown): v is AstroResult {
  return isRecord(v) && typeof v['html'] === 'string' && Array.isArray(v['css']);
}

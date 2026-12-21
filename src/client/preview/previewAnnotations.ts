import { i18nConfigOf } from '../../addons/i18n/shared';
/** Reads the user's preview file (global decorators, parameters, toolbar globals) without trusting its shape. */
import { isRecord } from '../../guards';
import type { Globals, GlobalType } from '../../types';

function isGlobalType(v: unknown): v is GlobalType {
  return (
    isRecord(v) &&
    (v['toolbar'] === undefined || (isRecord(v['toolbar']) && Array.isArray(v['toolbar']['items'])))
  );
}

export function globalTypesOf(preview: unknown): Record<string, GlobalType> {
  const raw = isRecord(preview) && isRecord(preview['globalTypes']) ? preview['globalTypes'] : {};
  return Object.fromEntries(
    Object.entries(raw).filter((entry): entry is [string, GlobalType] => isGlobalType(entry[1])),
  );
}

export function initialGlobalsOf(preview: unknown): Globals {
  const defaults = Object.fromEntries(
    Object.entries(globalTypesOf(preview))
      .filter(([, g]) => g.defaultValue !== undefined)
      .map(([k, g]): [string, unknown] => [k, g.defaultValue]),
  );
  const initial =
    isRecord(preview) && isRecord(preview['initialGlobals']) ? preview['initialGlobals'] : {};
  // `parameters.i18n.defaultLocale` seeds `globals.locale` (the i18n addon's toolbar menu changes it).
  const locale = i18nConfigOf(preview)?.defaultLocale;
  return { ...(locale === undefined ? {} : { locale }), ...defaults, ...initial };
}

export function parseJsonParam(v: string | null): Record<string, unknown> | undefined {
  if (v === null || v === '') return undefined;
  try {
    const parsed: unknown = JSON.parse(v);
    return isRecord(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
}

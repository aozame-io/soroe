/** Reads the user's preview file (global decorators, parameters, toolbar globals) without trusting its shape. */
import { unwrapFactory } from '../../shared/csf/factoryTags';
import { isRecord } from '../../shared/guards';
import type { Globals, GlobalType } from '../../shared/types';
import { i18nConfigOf } from '../../ui/addons/i18n/shared';

function isGlobalType(v: unknown): v is GlobalType {
  return (
    isRecord(v) &&
    (v['toolbar'] === undefined || (isRecord(v['toolbar']) && Array.isArray(v['toolbar']['items'])))
  );
}

export function globalTypesOf(value: unknown): Record<string, GlobalType> {
  const preview = unwrapFactory(value);
  const raw = isRecord(preview) && isRecord(preview['globalTypes']) ? preview['globalTypes'] : {};
  return Object.fromEntries(
    Object.entries(raw).filter((entry): entry is [string, GlobalType] => isGlobalType(entry[1])),
  );
}

export function initialGlobalsOf(value: unknown): Globals {
  const preview = unwrapFactory(value);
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

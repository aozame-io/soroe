/** The part of web-features that a catalog needs, as `manifests/baseline.json` holds it. */
import type { BaselineManifest, Entry, Status } from './shared';

type Support = { baseline?: unknown; baseline_low_date?: string | undefined };
type Feature = {
  kind: string;
  name?: string;
  status?: Support & { by_compat_key?: Record<string, Support> | undefined };
};

const PAGE = /^(?:css|html|svg)\./u;
/**
 * Values of `cursor` count as limited only because phones have no pointer. The Baseline rule of
 * Stylelint leaves them out too.
 */
const SKIPPED = 'css.properties.cursor.';
/** Years before this one cannot be told apart as a target: everything older is just "widely available". */
const FIRST_YEAR = 2018;

const STATUS: Record<string, Status> = { high: 2, low: 1 };

const entryOf = (support: Support, feature: number): Entry => [
  STATUS[String(support.baseline)] ?? 0,
  feature,
  // `≤2020-01-15`: by then at the latest
  (support.baseline_low_date ?? '').replace('≤', ''),
];

const isOld = ([status, , since]: Entry): boolean =>
  status === 2 && Number(since.slice(0, 4)) < FIRST_YEAR;

/** Every compat key worth reporting, with its feature. `api.*` and `javascript.*` are for the JS scan. */
export function compatKeys(
  features: Record<string, Feature>,
): Pick<BaselineManifest, 'features' | 'keys'> {
  const names: BaselineManifest['features'] = [];
  const keys: Record<string, Entry> = {};
  for (const [id, feature] of Object.entries(features)) {
    if (feature.kind !== 'feature') continue;
    const entries = Object.entries(feature.status?.by_compat_key ?? {})
      .filter(([key]) => !key.startsWith(SKIPPED))
      .map(([key, support]) => [key, entryOf(support, names.length)] as const)
      .filter(([, entry]) => !isOld(entry));
    if (entries.length === 0) continue;
    names.push([id, feature.name ?? id]);
    for (const [key, entry] of entries) keys[key] = entry;
  }
  return { features: names, keys };
}

/** Leaves out the API keys that no file of the project uses. */
export const usedKeys = (
  keys: Record<string, Entry>,
  used: ReadonlySet<string>,
): Record<string, Entry> =>
  Object.fromEntries(Object.entries(keys).filter(([key]) => PAGE.test(key) || used.has(key)));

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

/** Every compat key of HTML, CSS and SVG worth reporting, with its feature. */
export function compatKeys(
  features: Record<string, Feature>,
): Pick<BaselineManifest, 'features' | 'keys'> {
  const names: BaselineManifest['features'] = [];
  const keys: Record<string, Entry> = {};
  Object.entries(features).forEach(([id, feature]) => {
    if (feature.kind !== 'feature') return;
    const entries = Object.entries(feature.status?.by_compat_key ?? {})
      .filter(([key]) => PAGE.test(key) && !key.startsWith(SKIPPED))
      .map(([key, support]) => [key, entryOf(support, names.length)] as const)
      .filter(([, entry]) => !isOld(entry));
    if (entries.length === 0) return;
    names.push([id, feature.name ?? id]);
    entries.forEach(([key, entry]) => {
      keys[key] = entry;
    });
  });
  return { features: names, keys };
}

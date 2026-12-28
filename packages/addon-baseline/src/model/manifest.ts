/** `manifests/baseline.json` as the canvas gets it. The preset of the same version wrote it. */
import { array, literal, object, picklist, record, tuple } from 'valibot';

import type { BaselineManifest } from '../shared';
import { amount, read, text } from './values';

const CompatKey = text('CompatKey', { max: 500 });
const FeatureIndex = amount('FeatureIndex', { min: 0, max: 100_000 });
/** `2024-05-13`, or empty while the feature is not in Baseline. */
const Since = text('Since', { min: 0, max: 20 });

const Manifest = object({
  v: literal(1),
  features: array(tuple([text('FeatureId', { max: 500 }), text('FeatureName', { max: 1000 })])),
  keys: record(CompatKey, tuple([picklist([0, 1, 2]), FeatureIndex, Since])),
});

export async function readManifest(response: Response): Promise<BaselineManifest | undefined> {
  return read(Manifest, await response.json());
}

/** `manifests/baseline.json`: the Baseline data the canvas checks a story with. */
import { features } from 'web-features';

import { compatKeys } from './keys';
import type { BaselineManifest } from './shared';

export const baselineManifest = (): BaselineManifest => ({ v: 1, ...compatKeys(features) });

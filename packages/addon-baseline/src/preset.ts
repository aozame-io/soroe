/** The addon's preset, read by soroe when `addons` lists '@soroe/addon-baseline'. */
import type { Options } from './manifest';

/** Adds `manifests/baseline.json`. The data (5 MB) and the JS parser are read only when it is made. */
export async function experimental_manifests(
  existing: Record<string, unknown>,
  options: Options,
): Promise<Record<string, unknown>> {
  const { baselineManifest } = await import('./manifest');
  return { ...existing, baseline: await baselineManifest(options) };
}

/** The addon's preset, read by soroe when `addons` lists '@soroe/addon-baseline'. */

/** Adds `manifests/baseline.json`. The data (5 MB) is read only when it is made. */
export async function experimental_manifests(
  existing: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  const { baselineManifest } = await import('./manifest');
  return { ...existing, baseline: baselineManifest() };
}

/** The addon's preset, read by soroe when `addons` lists '@soroe/addon-semantic-search'. */
import type { SearchOptions } from './searchFiles';

/** Adds the files of the search by meaning. The model is loaded only when they are made. */
export async function experimental_searchFiles(
  existing: Record<string, unknown>,
  options: SearchOptions,
): Promise<Record<string, unknown>> {
  const { makeSearchFiles } = await import('./searchFiles');
  return { ...existing, ...(await makeSearchFiles(options)) };
}

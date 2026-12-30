/**
 * `experimental_manifests(existing, options)` of an addon's preset, as in Storybook 11: gets the
 * manifests so far by name (`components`, `docs`) and returns all of them. Each is written to
 * `manifests/<name>.json`, and served by the dev server.
 */
import { isRecord } from '../../shared/guards';
import { log } from '../../shared/log';
import { Table } from '../../shared/model/lists';
import { readJson } from '../../shared/model/read';
import type { IndexEntry, StoryIndex } from '../../shared/types';
import type { ResolvedConfig } from '../config/resolvedConfig';
import type { ManifestFiles } from './files';

type ManifestOptions = {
  /** The stories and docs pages with the `manifest` tag (Storybook's option). */
  manifestEntries: IndexEntry[];
  /** The whole story index, and the folder its `importPath`s start at. */
  index: StoryIndex;
  root: string;
};

export type ManifestsHook = (
  existing: Record<string, unknown>,
  options: ManifestOptions,
) => Promise<Record<string, unknown>>;

/** The hook a preset exports, as part of its resolved addon. */
export function manifestsHook(
  value: unknown,
  options: Record<string, unknown>,
): { manifests?: ManifestsHook } {
  if (typeof value !== 'function') return {};
  const manifests: ManifestsHook = async (existing, given) => {
    const out: unknown = await Reflect.apply(value, undefined, [
      existing,
      { ...options, ...given },
    ]);
    return isRecord(out) ? out : existing;
  };
  return { manifests };
}

const PATH = /^manifests\/(?<name>[\w-]+)\.json$/u;
const NAME = /^[\w-]+$/u;

/** Runs the presets' hooks one after another and puts what they returned into `files`. */
export async function addAddonManifests(
  files: ManifestFiles,
  config: ResolvedConfig,
  index: StoryIndex,
): Promise<void> {
  const hooks = config.addons.flatMap((a) =>
    a.manifests === undefined ? [] : [{ id: a.id, hook: a.manifests }],
  );
  if (hooks.length === 0) return;
  let manifests: Record<string, unknown> = {};
  files.forEach((text, path) => {
    const name = PATH.exec(path)?.groups?.['name'];
    const manifest = name === undefined ? undefined : readJson(Table, text);
    if (name !== undefined && manifest !== undefined) manifests[name] = manifest;
  });
  const options: ManifestOptions = {
    manifestEntries: Object.values(index.entries).filter((e) => e.tags.includes('manifest')),
    index,
    root: config.root,
  };
  // oxlint-disable-next-line no-restricted-syntax -- each preset gets what the one before it returned
  for (const { id, hook } of hooks) {
    try {
      // oxlint-disable-next-line no-await-in-loop -- as above
      manifests = await hook(manifests, options);
    } catch (error) {
      // As in Storybook, a manifest that cannot be made does not stop the build
      log.error(`addon "${id}": experimental_manifests failed: ${String(error)}`);
    }
  }
  Object.entries(manifests).forEach(([name, manifest]) => {
    if (NAME.test(name) && manifest !== undefined)
      files.set(`manifests/${name}.json`, JSON.stringify(manifest, null, 2));
  });
}

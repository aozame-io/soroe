/**
 * The manifest files, in the version-1 layout Storybook 11.0.7 writes: `manifests/components.json`
 * and `manifests/docs.json` point with `$ref` to the details under `services/` (each component's
 * docgen, its stories' snippets, the source of its MDX pages).
 */
import type { ResolvedConfig } from '../config';
import type { StoryIndex } from '../types';
import { collectManifest, type Collected, type DocPage } from './build';
import { addAddonManifests } from './hook';
import { componentsHtml } from './html';

export const COMPONENTS_MANIFEST = 'manifests/components.json';
export const DOCS_MANIFEST = 'manifests/docs.json';
export const MANIFEST_DEBUGGER = 'manifests/components.html';

/** Output path (from the catalog's root) → file contents. */
export type ManifestFiles = Map<string, string>;

/** Pretty-printed as Storybook does; properties set to `undefined` are left out. */
const json = (value: unknown): string => JSON.stringify(value, null, 2);

const ref = (dir: string, key: string, pointer = ''): { $ref: string } => ({
  $ref: `../services/${dir}/${key}.json#/components/${key}${pointer}`,
});

/** An entry of `docs` in a manifest: an attached page goes without its title (the component's). */
const docPointer = (p: DocPage, key: string): Record<string, unknown> => ({
  id: p.id,
  name: p.name,
  mdx: ref('addon-docs/mdx', key, `/docs/${p.id}`),
  title: p.attachedTo === undefined ? p.title : undefined,
  summary: p.summary,
});

/** `services/addon-docs/mdx/<key>.json`: the source of the pages of a component, or of one page. */
const mdxFile = (key: string, pages: DocPage[]): string =>
  json({
    components: {
      [key]: {
        id: key,
        name: key,
        docs: Object.fromEntries(
          pages.map((p) => [
            p.id,
            {
              id: p.id,
              name: p.name,
              path: p.path,
              title: p.title,
              content: p.content,
              summary: p.summary,
            },
          ]),
        ),
      },
    },
  });

/** Storybook 11's own manifests: components, docs, their details and the page to look at them. */
async function coreManifests(collected: Promise<Collected>): Promise<ManifestFiles> {
  const t0 = performance.now();
  const { components, docs } = await collected;
  const files: ManifestFiles = new Map();
  const entries: Record<string, unknown> = {};
  for (const c of components) {
    const hasDocgen =
      c.reactDocgenTypescript !== undefined ||
      c.apiDescription !== undefined ||
      c.subcomponents !== undefined;
    files.set(
      `services/core/docgen/${c.id}.json`,
      json({
        components: {
          [c.id]: {
            id: c.id,
            path: c.path,
            name: c.name,
            description: c.description,
            summary: c.summary,
            jsDocTags: c.jsDocTags,
            reactDocgenTypescript: c.reactDocgenTypescript,
            apiDescription: c.apiDescription,
            renderer: c.renderer,
            subcomponents: c.subcomponents,
            error: c.error,
          },
        },
      }),
    );
    files.set(
      `services/core/story-docs/${c.id}.json`,
      json({
        components: {
          [c.id]: {
            id: c.id,
            name: c.name,
            path: c.path,
            import: c.import,
            stories: Object.fromEntries(c.stories.map((s) => [s.id, s])),
          },
        },
      }),
    );
    if (c.docs.length > 0) files.set(`services/addon-docs/mdx/${c.id}.json`, mdxFile(c.id, c.docs));
    entries[c.id] = {
      id: c.id,
      name: c.name,
      description: c.description,
      summary: c.summary,
      error: c.error,
      // soroe's own: `docs list` names them without reading each component's docgen
      subcomponentNames: c.subcomponents === undefined ? undefined : Object.keys(c.subcomponents),
      ...(hasDocgen || c.error !== undefined ? { docgen: ref('core/docgen', c.id) } : {}),
      stories: ref('core/story-docs', c.id),
      ...(c.docs.length > 0
        ? { docs: Object.fromEntries(c.docs.map((d) => [d.id, docPointer(d, c.id)])) }
        : {}),
    };
  }
  for (const d of docs) files.set(`services/addon-docs/mdx/${d.id}.json`, mdxFile(d.id, [d]));

  const usesDocgen = components.some((c) => c.reactDocgenTypescript !== undefined);
  files.set(
    COMPONENTS_MANIFEST,
    json({
      v: 1,
      components: entries,
      ...(usesDocgen
        ? {
            meta: {
              docgen: 'react-docgen-typescript',
              durationMs: Math.round(performance.now() - t0),
            },
          }
        : {}),
    }),
  );
  files.set(
    DOCS_MANIFEST,
    json({ v: 1, docs: Object.fromEntries(docs.map((d) => [d.id, docPointer(d, d.id)])) }),
  );
  files.set(MANIFEST_DEBUGGER, componentsHtml(components, docs));
  return files;
}

/**
 * The manifest files, as Storybook 11 writes them into a build (and serves them in dev): its own
 * (unless `features.componentsManifest` is `false`), then those of the addons' presets.
 */
export async function buildManifests(
  config: ResolvedConfig,
  index: StoryIndex,
  collected?: Promise<Collected>,
): Promise<ManifestFiles> {
  const files: ManifestFiles =
    config.features.componentsManifest === false
      ? new Map()
      : await coreManifests(collected ?? collectManifest(config, index));
  await addAddonManifests(files, config, index);
  return files;
}

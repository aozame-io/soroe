/**
 * What the tools read, made once and only when a tool asks for it: the catalog (from the
 * manifests) and the project (story index and import graph).
 */
import { loadCatalog } from '../../shared/published/load';
import type { StoryIndex } from '../../shared/types';
import type { ResolvedConfig } from '../config/resolvedConfig';
import { buildManifests, type ManifestFiles } from '../manifest/files';
import { storyGraph } from '../project/graph';
import { storyUsage } from '../project/listChanged';
import type { Project, ToolContext } from './toolset';

type Loaded = {
  config: ResolvedConfig;
  index: StoryIndex;
  errors?: string[] | undefined;
  runTests?: Project['runTests'];
};

function once<T>(make: () => Promise<T>): () => Promise<T> {
  let value: Promise<T> | undefined;
  return () => (value ??= make());
}

/** The sources of one state of the project; `files` reuses manifests made elsewhere. */
export function toolSources(
  load: () => Promise<Loaded>,
  files?: () => Promise<ManifestFiles>,
): Pick<ToolContext, 'catalog' | 'project' | 'refs'> {
  const loaded = once(load);
  const manifests =
    files ??
    once(async () => {
      const { config, index } = await loaded();
      return buildManifests(config, index);
    });
  const project = once(async (): Promise<Project> => {
    const { config, index, errors = [], runTests } = await loaded();
    return {
      root: config.root,
      configDir: config.configDir,
      index,
      unreadable: errors,
      graph: once(() => storyGraph(config.root, index)),
      usage: once(() => storyUsage(config.root, index)),
      configFiles: [config.configFile, config.preview].filter((f) => f !== undefined),
      a11y: config.features.a11y !== false,
      port: config.port,
      runTests,
    };
  });
  const catalog = once(async () => {
    const all = await manifests();
    return loadCatalog((path) => Promise.resolve(all.get(path)));
  });
  const refs = once(async () => {
    const { config } = await loaded();
    return config.refs;
  });
  return { catalog, project, refs };
}

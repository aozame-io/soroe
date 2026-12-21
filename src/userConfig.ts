/** Reads `web-catalog.config.*` without trusting its shape: unknown keys and wrong types are dropped. */
import { toAddons, toFeatures } from './addonResolve';
import type { UserConfig, VisualConfig } from './define';
import { isRecord, stringArray, stringOr, stringRecord } from './guards';
import { isLogLevel } from './log';
import { toMockSpecs } from './mocking/modules';
import { toRefs } from './refs';
import { toStaticDirEntries } from './staticDirs';
import { toStoriesEntries } from './storiesSpec';
import type { StorySort, StorySortOrder } from './storySort';
import { toTagsOptions } from './tagsOptions';
import { toVisualSettings } from './visualSettings';

export function toUserConfig(value: unknown): UserConfig {
  if (!isRecord(value)) return {};
  return {
    stories: toStoriesEntries(value['stories']),
    docs: stringArray(value['docs']),
    renderer: stringOr(value['renderer']),
    preview: stringOr(value['preview']),
    manager: stringOr(value['manager']),
    staticDirs: toStaticDirEntries(value['staticDirs']),
    outDir: stringOr(value['outDir']),
    title: stringOr(value['title']),
    port: typeof value['port'] === 'number' ? value['port'] : undefined,
    previewHead: stringOr(value['previewHead']),
    define: stringRecord(value['define']),
    storySort: toStorySort(value['storySort']),
    mocks: toMockSpecs(value['mocks']),
    addons: toAddons(value['addons']),
    framework: toAddons([value['framework']])?.[0],
    features: toFeatures(value['features']),
    tags: toTagsOptions(value['tags']),
    typescript:
      isRecord(value['typescript']) && value['typescript']['reactDocgen'] === false
        ? { reactDocgen: false }
        : undefined,
    managerMode:
      value['managerMode'] === 'react' || value['managerMode'] === 'light'
        ? value['managerMode']
        : undefined,
    refs: isRecord(value['refs'])
      ? Object.fromEntries(toRefs(value['refs']).map((r) => [r.id, r]))
      : undefined,
    visual: toVisualConfig(value['visual']),
    logLevel: isLogLevel(value['logLevel']) ? value['logLevel'] : undefined,
  };
}

function toVisualConfig(value: unknown): VisualConfig | undefined {
  if (value === undefined) return undefined;
  const dir = isRecord(value) ? stringOr(value['dir']) : undefined;
  const reportDir = isRecord(value) ? stringOr(value['reportDir']) : undefined;
  return {
    ...toVisualSettings(value),
    ...(dir === undefined ? {} : { dir }),
    ...(reportDir === undefined ? {} : { reportDir }),
  };
}

function isOrder(value: unknown): value is StorySortOrder {
  return Array.isArray(value) && value.every((v) => typeof v === 'string' || isOrder(v));
}

function toStorySort(value: unknown): StorySort | undefined {
  if (typeof value === 'function') return (a, b) => Number(Reflect.apply(value, undefined, [a, b]));
  if (!isRecord(value)) return undefined;
  const { order, method } = value;
  return {
    ...(isOrder(order) ? { order } : {}),
    ...(method === 'alphabetical' || method === 'configure' ? { method } : {}),
  };
}

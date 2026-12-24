import type { StorySort, StorySortOrder } from '../csf/storySort';
import { publicEnv } from '../frameworks/env';
import { isRecord, stringArray, stringOr, stringRecord } from '../guards';
import { applyIndexers, toIndexerHook } from '../indexer/customIndexer';
import { toStoriesEntries } from '../indexer/storiesSpec';
import { isLogLevel } from '../log';
import { toMockSpecs } from '../mocking/modules';
import type { HtmlOption, UserConfig, VisualConfig } from '../options/define';
import { type CompareConfig, toRefConfigs } from '../options/refs';
import { toShare } from '../options/share';
import { toTagsOptions } from '../options/tagsOptions';
import { toVisualSettings } from '../visual/visualSettings';
/** Reads `soroe.config.*` without trusting its shape: unknown keys and wrong types are dropped. */
import { toAddons, toFeatures } from './addonResolve';
import { toStaticDirEntries } from './staticDirs';

export function toUserConfig(value: unknown): UserConfig {
  if (!isRecord(value)) return {};
  return {
    stories: toStoriesEntries(value['stories']),
    docs: toDocs(value['docs']),
    renderer: stringOr(value['renderer']),
    preview: stringOr(value['preview']),
    manager: stringOr(value['manager']),
    staticDirs: toStaticDirEntries(value['staticDirs']),
    outDir: stringOr(value['outDir']),
    title: stringOr(value['title']),
    port: typeof value['port'] === 'number' ? value['port'] : undefined,
    previewHead: toHtmlOption(value['previewHead']),
    previewBody: toHtmlOption(value['previewBody']),
    managerHead: toHtmlOption(value['managerHead']),
    env: toEnv(value['env']),
    define: stringRecord(value['define']),
    viteConfigPath: value['viteConfigPath'] === false ? false : stringOr(value['viteConfigPath']),
    viteFinal: toViteFinal(value['viteFinal']),
    storySorts: toStorySorts(value['storySort'], value['storySorts']),
    mocks: toMockSpecs(value['mocks']),
    addons: toAddons(value['addons']),
    experimental_indexers: toIndexers(value['experimental_indexers']),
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
    refs: toRefConfigs(value['refs']),
    compare: toCompare(value['compare']),
    share: toShare(value['share']),
    security: toSecurity(value['security']),
    core: toCore(value['core']),
    visual: toVisualConfig(value['visual']),
    logLevel: isLogLevel(value['logLevel']) ? value['logLevel'] : undefined,
    build: toBuild(value['build']),
  };
}

function toCompareOne(value: unknown): string | CompareConfig | undefined {
  if (!isRecord(value)) return stringOr(value);
  const url = stringOr(value['url']);
  return url === undefined
    ? undefined
    : { url, title: stringOr(value['title']), ref: stringOr(value['ref']) };
}

function toCompare(value: unknown): UserConfig['compare'] {
  if (!Array.isArray(value)) return toCompareOne(value);
  return value.map(toCompareOne).filter((one) => one !== undefined);
}

function toIndexers(value: unknown): UserConfig['experimental_indexers'] {
  const hook = toIndexerHook(value);
  return hook === undefined ? undefined : (existing) => applyIndexers(existing, [hook]);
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
  // Storybook also takes the order array on its own
  if (isOrder(value)) return { order: value };
  if (!isRecord(value)) return undefined;
  const { order, method, includeNames, locales } = value;
  return {
    ...(isOrder(order) ? { order } : {}),
    ...(method === 'alphabetical' || method === 'configure' ? { method } : {}),
    ...(typeof includeNames === 'boolean' ? { includeNames } : {}),
    ...(typeof locales === 'string' ? { locales } : {}),
  };
}

/** `storySort` first, then `storySorts` (a function is given the sorters so far, as Storybook's presets are). */
function toStorySorts(one: unknown, more: unknown): StorySort[] {
  const first = toStorySort(one);
  const existing = first === undefined ? [] : [first];
  const list: unknown =
    typeof more === 'function' ? Reflect.apply(more, undefined, [[...existing]]) : more;
  if (!Array.isArray(list)) return existing;
  const sorters = list.map(toStorySort).filter((s) => s !== undefined);
  return typeof more === 'function' ? sorters : [...existing, ...sorters];
}

function toHtmlOption(value: unknown): HtmlOption | undefined {
  if (typeof value !== 'function') return stringOr(value);
  return (html) => String(Reflect.apply(value, undefined, [html]));
}

function toEnv(value: unknown): UserConfig['env'] {
  if (typeof value !== 'function') return stringRecord(value);
  return (env) => stringRecord(Reflect.apply(value, undefined, [env])) ?? {};
}

function toViteFinal(value: unknown): UserConfig['viteFinal'] {
  if (typeof value !== 'function') return undefined;
  return (config, options): unknown => Reflect.apply(value, undefined, [config, options]);
}

function toDocs(value: unknown): UserConfig['docs'] {
  if (Array.isArray(value)) return stringArray(value);
  if (!isRecord(value)) return undefined;
  return {
    defaultName: stringOr(value['defaultName']),
    docsMode: typeof value['docsMode'] === 'boolean' ? value['docsMode'] : undefined,
  };
}

/** Runs a `previewHead` / `previewBody` / `managerHead` option on the HTML so far. */
export function resolveHtml(option: HtmlOption | undefined, html = ''): string {
  if (option === undefined) return html;
  return typeof option === 'function' ? option(html) : option;
}

/**
 * `define` entries for Storybook's `env`: the `STORYBOOK_*` variables (shell and `.env` files),
 * then the `env` option, each as `process.env.NAME`.
 */
export function envDefines(root: string, option: UserConfig['env']): Record<string, string> {
  const base = Object.fromEntries(
    Object.entries(publicEnv(root, 'STORYBOOK_', (k) => k)).map(([k, v]) => [
      k,
      String(JSON.parse(v)),
    ]),
  );
  const env = typeof option === 'function' ? option(base) : { ...base, ...option };
  return Object.fromEntries(
    Object.entries(env).map(([k, v]) => [`process.env.${k}`, JSON.stringify(v)]),
  );
}

function toSecurity(value: unknown): UserConfig['security'] {
  if (!isRecord(value)) return undefined;
  return { insecureRemoteIframeEmbed: value['insecureRemoteIframeEmbed'] === true };
}

function toCore(value: unknown): UserConfig['core'] {
  if (!isRecord(value)) return undefined;
  const allowed = value['allowedHosts'];
  const hosts = Array.isArray(allowed)
    ? allowed.filter((v): v is string => typeof v === 'string' && v !== '')
    : undefined;
  return {
    allowedHosts: allowed === true ? true : hosts,
    crossOriginIsolated: value['crossOriginIsolated'] === true,
  };
}

function toBuild(value: unknown): UserConfig['build'] {
  const test = isRecord(value) ? value['test'] : undefined;
  if (!isRecord(test)) return undefined;
  const flag = (key: string): boolean | undefined =>
    typeof test[key] === 'boolean' ? test[key] : undefined;
  return {
    test: {
      disableMDXEntries: flag('disableMDXEntries'),
      disableAutoDocs: flag('disableAutoDocs'),
      disableDocgen: flag('disableDocgen'),
      disabledAddons: stringArray(test['disabledAddons']),
    },
  };
}

/** Reads `soroe.config.*` without trusting its shape (src/shared/options/configModels.ts). */
import { pipe, transform, type InferOutput } from '#vendor/valibot.js';

import { publicVars } from '../../compile/frameworks/env';
import { applyIndexers, toIndexerHook } from '../../compile/indexer/customIndexer';
import type { StorySort } from '../../shared/csf/storySort';
import { fieldsOf, kept, itemsOf, Table } from '../../shared/model/lists';
import { at } from '../../shared/model/notes';
import { read } from '../../shared/model/read';
import { EnvTable, Html, PLAIN_FIELDS, Sorter } from '../../shared/options/configModels';
import type { HtmlOption, UserConfig } from '../../shared/options/define';
import { toRefConfigs } from '../../shared/options/refs';
import { VisualFolders, VisualModel } from '../visual/visualModel';
import { noteUnknownOptions } from './unknownOptions';

const ConfigModel = fieldsOf({
  ...PLAIN_FIELDS,
  refs: pipe(
    Table,
    transform((refs) => toRefConfigs(refs)),
  ),
  visual: VisualModel,
});
type Checked = InferOutput<typeof ConfigModel>;

export function toUserConfig(value: unknown): UserConfig {
  noteUnknownOptions(value);
  const found = read(ConfigModel, value);
  if (found === undefined) return {};
  return {
    ...found,
    previewHead: toHtmlOption(found.previewHead),
    previewBody: toHtmlOption(found.previewBody),
    managerHead: toHtmlOption(found.managerHead),
    env: toEnv(found.env),
    viteFinal: toViteFinal(found.viteFinal),
    storySort: undefined,
    storySorts: toStorySorts(found.storySort, found.storySorts),
    experimental_indexers: toIndexers(found.experimental_indexers),
    visual: found.visual === undefined ? undefined : { ...found.visual, ...folders(value) },
    // Required in the type, so that nobody leaves it out by mistake
    share: found.share === undefined ? undefined : { ...found.share, url: found.share.url },
    typescript: found.typescript?.reactDocgen === false ? { reactDocgen: false } : undefined,
  };
}

/** `visual.dir` and `visual.reportDir`, which only the config has. */
const folders = (config: unknown): InferOutput<typeof VisualFolders> =>
  read(fieldsOf({ visual: VisualFolders }), config)?.visual ?? {};

function toIndexers(value: Checked['experimental_indexers']): UserConfig['experimental_indexers'] {
  const hook = toIndexerHook(value);
  return hook === undefined ? undefined : (existing) => applyIndexers(existing, [hook]);
}

const toSorter = (sorter: InferOutput<typeof Sorter>): StorySort =>
  typeof sorter === 'function'
    ? (a, b) => Number(Reflect.apply(sorter, undefined, [a, b]))
    : sorter;

/** `storySort` first, then `storySorts` (a function is given the sorters so far, as Storybook's presets are). */
function toStorySorts(one: Checked['storySort'], more: Checked['storySorts']): StorySort[] {
  const existing = one === undefined ? [] : [toSorter(one)];
  if (typeof more !== 'function') return [...existing, ...(more ?? []).map(toSorter)];
  const given: unknown = Reflect.apply(more, undefined, [[...existing]]);
  const [sorters] = at('storySorts', () => kept(itemsOf(Sorter), '()', given));
  return sorters?.map(toSorter) ?? existing;
}

/** What a function of the config returns is from outside too: a wrong value changes nothing. */
function toHtmlOption(option: Checked['previewHead']): HtmlOption | undefined {
  if (typeof option !== 'function') return option;
  return (html) => kept(Html, '()', Reflect.apply(option, undefined, [html]))[0] ?? html;
}

function toEnv(option: Checked['env']): UserConfig['env'] {
  if (typeof option !== 'function') return option;
  return (env) => kept(EnvTable, '()', Reflect.apply(option, undefined, [env]))[0] ?? {};
}

function toViteFinal(option: Checked['viteFinal']): UserConfig['viteFinal'] {
  if (option === undefined) return undefined;
  return (config, options): unknown => Reflect.apply(option, undefined, [config, options]);
}

type HtmlName = 'previewHead' | 'previewBody' | 'managerHead';

/** Runs one of the HTML options on the HTML so far. */
export function resolveHtml(name: HtmlName, option: HtmlOption | undefined, html = ''): string {
  if (option === undefined) return html;
  return typeof option === 'function' ? at(name, () => option(html)) : option;
}

/**
 * `define` entries for Storybook's `env`: the `STORYBOOK_*` variables (shell and `.env` files),
 * then the `env` option, each as `process.env.NAME`.
 */
export function envDefines(root: string, option: UserConfig['env']): Record<string, string> {
  const base = publicVars(root, 'STORYBOOK_');
  const env = typeof option === 'function' ? at('env', () => option(base)) : { ...base, ...option };
  return Object.fromEntries(
    Object.entries(env).map(([k, v]) => [`process.env.${k}`, JSON.stringify(v)]),
  );
}

/**
 * The args table of a docs page, as Storybook's `<ArgTypes>` block: `parameters.docs.argTypes`
 * (`include`, `exclude`, `sort`) and one tab per `subcomponents` entry next to the component.
 * A subcomponent's rows come from its docgen (`parameters.docs.extractArgTypes`, else the renderer's).
 */
import { tabList, toggleClass } from '#ui';
import tabStyles from '#ui/styles/tabs';

import { filterArgTypes, sortArgTypes, toSort } from '../../csf/argTypes';
import { csfMeta, unwrapFactory } from '../../csf/factoryTags';
import { isRecord } from '../../guards';
import { componentName } from '../../renderers/componentName';
import type { PreparedStory } from '../../story/compose';
import type { ArgTypes, Args, Parameters, RendererModule } from '../../types';
import { t, uiLang } from '../i18n';
import { argsTable, h } from './docsParts';

import s from './argsTable.module.css';

type Descriptor = string[] | RegExp | undefined;

function descriptor(value: unknown): Descriptor {
  if (value instanceof RegExp) return value;
  return Array.isArray(value) ? value.filter((x): x is string => typeof x === 'string') : undefined;
}

/**
 * Storybook's getComponentName: `displayName`, then `name`; a custom element is named by its tag. In a
 * built catalog `name` is a letter, so the name of the source (from docgen) comes before it.
 */
function tabName(component: unknown): string | undefined {
  if (typeof component === 'string') return component.includes('-') ? component : undefined;
  return componentName(component);
}

type Extract = RendererModule['extractArgTypes'];

function extracted(parameters: Parameters, component: unknown, renderer: Extract): ArgTypes {
  const docs = isRecord(parameters['docs']) ? parameters['docs'] : {};
  const extract = docs['extractArgTypes'] ?? renderer;
  if (typeof extract !== 'function') return {};
  const out: unknown = Reflect.apply(extract, undefined, [component]);
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- extractArgTypes は argTypes を返す約束（Storybook と同じ）
  return isRecord(out) ? (out as ArgTypes) : {};
}

/** `include`, `exclude` and `sort` of Storybook's `<ArgTypes>` and `<Controls>`. */
export type TableSettings = { include?: unknown; exclude?: unknown; sort?: unknown };
/** With `parameters.docs.lang`, the language the descriptions are written in. */
type Resolved = TableSettings & { lang?: unknown };

/** A block's props, else `parameters.docs.argTypes` / `parameters.docs.controls`. */
export function tableSettings(
  parameters: Parameters,
  block: 'argTypes' | 'controls',
  given: TableSettings,
): Resolved {
  const docs = isRecord(parameters['docs']) ? parameters['docs'] : {};
  const own: TableSettings = isRecord(docs[block]) ? docs[block] : {};
  return {
    include: given.include ?? own.include,
    exclude: given.exclude ?? own.exclude,
    sort: given.sort ?? own.sort,
    lang: docs['lang'],
  };
}

export function rowsOf(argTypes: ArgTypes, settings: TableSettings): ArgTypes {
  const rows = filterArgTypes(argTypes, descriptor(settings.include), descriptor(settings.exclude));
  return Object.fromEntries(sortArgTypes(Object.entries(rows), toSort(settings.sort)));
}

export const noInputs = (): HTMLElement =>
  h('p', { class: s['args-empty'], ...uiLang() }, t('No inputs found for this component.'));

function table(argTypes: ArgTypes, args: Args, settings: Resolved): HTMLElement {
  const out = argsTable(rowsOf(argTypes, settings), args, settings.lang);
  return out.childElementCount === 0 ? noInputs() : out;
}

/** Which tab a key of the tab list goes to, as the ARIA guide has it: the ends meet. */
function tabForKey(key: string, at: number, count: number): number | undefined {
  if (key === 'ArrowRight') return (at + 1) % count;
  if (key === 'ArrowLeft') return (at + count - 1) % count;
  if (key === 'Home') return 0;
  return key === 'End' ? count - 1 : undefined;
}

function tabs(panels: [string, HTMLElement][]): HTMLElement {
  const buttons = panels.map(([name]) =>
    h('button', { type: 'button', role: 'tab', class: tabStyles.tab }, name),
  );
  const show = (chosen: number): void => {
    buttons.forEach((tab, i) => {
      const isChosen = i === chosen;
      toggleClass(tab, tabStyles['is-active'], isChosen);
      tab.setAttribute('aria-selected', String(isChosen));
      tab.tabIndex = isChosen ? 0 : -1;
    });
    panels.forEach(([, panel], i) => {
      panel.hidden = i !== chosen;
    });
  };
  buttons.forEach((tab, i) => {
    tab.addEventListener('click', () => {
      show(i);
    });
    tab.addEventListener('keydown', (e) => {
      const next = tabForKey(e.key, i, buttons.length);
      if (next === undefined) return;
      e.preventDefault();
      show(next);
      buttons[next]?.focus();
    });
  });
  panels.forEach(([name, panel]) => {
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-label', name);
  });
  show(0);
  const list = tabList(
    { class: s['args-tabs'], 'aria-label': t('Components'), ...uiLang() },
    buttons,
  );
  return h('div', {}, list, ...panels.map(([, panel]) => panel));
}

/** `main` next to a tab for each of the meta's `subcomponents` (only `main` when there are none). */
export function argTypesTabs(
  prepared: Pick<PreparedStory, 'component' | 'parameters'>,
  mod: Record<string, unknown>,
  settings: Resolved,
  main: HTMLElement,
  extractArgTypes?: Extract,
): HTMLElement {
  const meta = unwrapFactory(csfMeta(mod));
  const subcomponents = isRecord(meta) ? meta['subcomponents'] : undefined;
  const subs = isRecord(subcomponents) ? Object.entries(subcomponents) : [];
  if (subs.length === 0) return main;
  return tabs([
    [tabName(prepared.component) ?? t('Main'), main],
    ...subs.map(([name, c]): [string, HTMLElement] => [
      name,
      table(extracted(prepared.parameters, c, extractArgTypes), {}, settings),
    ]),
  ]);
}

/** The read-only table for a prepared story of a CSF module (subcomponents come from its meta). */
export function storyArgTypes(
  prepared: Pick<PreparedStory, 'argTypes' | 'initialArgs' | 'component' | 'parameters'>,
  mod: Record<string, unknown>,
  extractArgTypes?: Extract,
  given: TableSettings = {},
): HTMLElement {
  const settings = tableSettings(prepared.parameters, 'argTypes', given);
  const main = table(prepared.argTypes, prepared.initialArgs, settings);
  return argTypesTabs(prepared, mod, settings, main, extractArgTypes);
}

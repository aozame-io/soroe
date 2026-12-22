/**
 * The args table of a docs page, as Storybook's `<ArgTypes>` block: `parameters.docs.argTypes`
 * (`include`, `exclude`, `sort`) and one tab per `subcomponents` entry next to the component.
 * A subcomponent's rows come from its docgen (`parameters.docs.extractArgTypes`, else the renderer's).
 */
import { filterArgTypes, sortArgTypes, toSort } from '../../argTypes';
import type { PreparedStory } from '../../compose';
import { csfMeta, unwrapFactory } from '../../factoryTags';
import { isRecord } from '../../guards';
import type { ArgType, ArgTypes, Args, Parameters, RendererModule } from '../../types';
import { t } from '../i18n';
import { argsTable, h } from './docsParts';

type Descriptor = string[] | RegExp | undefined;

function descriptor(value: unknown): Descriptor {
  if (value instanceof RegExp) return value;
  return Array.isArray(value) ? value.filter((x): x is string => typeof x === 'string') : undefined;
}

/** Storybook's getComponentName: `displayName`, then `name`; a custom element is named by its tag. */
function componentName(component: unknown): string | undefined {
  if (typeof component === 'string' && component.includes('-')) return component;
  if (typeof component !== 'function' && !isRecord(component)) return undefined;
  const { displayName, name } = component as { displayName?: unknown; name?: unknown };
  if (typeof displayName === 'string' && displayName !== '') return displayName;
  return typeof name === 'string' && name !== '' ? name : undefined;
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

function table(argTypes: ArgTypes, args: Args, settings: Record<string, unknown>): HTMLElement {
  const rows = filterArgTypes(
    argTypes,
    descriptor(settings['include']),
    descriptor(settings['exclude']),
  );
  const sorted = sortArgTypes(Object.entries(rows), toSort(settings['sort']));
  const ordered: Record<string, ArgType> = Object.fromEntries(sorted);
  const out = argsTable(ordered, args);
  return out.childElementCount === 0
    ? h('p', { class: 'soroe-docs-empty' }, t('No inputs found for this component.'))
    : out;
}

function tabs(panels: [string, HTMLElement][]): HTMLElement {
  const list = h('div', { class: 'soroe-args-tabs', role: 'tablist' });
  const wrap = h('div', { class: 'soroe-args-tabbed' }, list);
  panels.forEach(([name, panel], i) => {
    const tab = h(
      'button',
      { type: 'button', role: 'tab', 'aria-selected': String(i === 0), class: 'soroe-args-tab' },
      name,
    );
    panel.setAttribute('role', 'tabpanel');
    panel.hidden = i !== 0;
    tab.addEventListener('click', () => {
      for (const other of list.children) other.setAttribute('aria-selected', String(other === tab));
      panels.forEach(([, p], j) => {
        p.hidden = j !== i;
      });
    });
    list.append(tab);
    wrap.append(panel);
  });
  return wrap;
}

export function docsArgTypes(o: {
  argTypes: ArgTypes;
  args: Args;
  parameters: Parameters;
  component: unknown;
  subcomponents: unknown;
  extractArgTypes?: Extract;
}): HTMLElement {
  const docs = isRecord(o.parameters['docs']) ? o.parameters['docs'] : {};
  const settings = isRecord(docs['argTypes']) ? docs['argTypes'] : {};
  const main = table(o.argTypes, o.args, settings);
  const subs = isRecord(o.subcomponents) ? Object.entries(o.subcomponents) : [];
  if (subs.length === 0) return main;
  return tabs([
    [componentName(o.component) ?? t('Main'), main],
    ...subs.map(([name, c]): [string, HTMLElement] => [
      name,
      table(extracted(o.parameters, c, o.extractArgTypes), {}, settings),
    ]),
  ]);
}

/** The table for a prepared story of a CSF module (subcomponents come from its meta). */
export function storyArgTypes(
  prepared: PreparedStory,
  mod: Record<string, unknown>,
  extractArgTypes?: Extract,
): HTMLElement {
  const meta = unwrapFactory(csfMeta(mod));
  return docsArgTypes({
    argTypes: prepared.argTypes,
    args: prepared.initialArgs,
    parameters: prepared.parameters,
    component: prepared.component,
    subcomponents: isRecord(meta) ? meta['subcomponents'] : undefined,
    extractArgTypes,
  });
}

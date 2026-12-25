/** DOM building blocks for the auto-generated docs page. */
import { groupByCategory, groupBySubcategory, includeConditionalArg } from '../../csf/argTypes';
import type { ArgType, Args } from '../../types';
import { t, uiLang } from '../i18n';
import { inline } from '../inlineMarkdown';

import a from './argsTable.module.css';
import s from './docs.module.css';

type Child = Node | string | null | undefined;

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | undefined> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (v !== undefined) el.setAttribute(k, v);
  });
  children.forEach((c) => {
    if (c !== null && c !== undefined) el.append(c);
  });
  return el;
}

/** HTML produced at index time by Bun.markdown (GFM tag filter on) from the project's own source comments. */
export function rendered(html: string): HTMLElement {
  const wrap = h('div', { 'data-part': 'description' });
  wrap.innerHTML = html;
  return wrap;
}

function typeSummary(at: ArgType): string | undefined {
  const summary = at.table?.type?.summary;
  if (summary !== undefined) return summary;
  if (at.options !== undefined) return at.options.map((o) => JSON.stringify(o)).join(' | ');
  if (typeof at.type === 'string') return at.type;
  return at.type?.name;
}

/** The component's own default. An arg of the story is not one, so without a summary there is none (Storybook). */
const defaultSummary = (at: ArgType): string => at.table?.defaultValue?.summary ?? '-';

function isRequired(at: ArgType): boolean {
  return typeof at.type === 'object' && at.type.required === true;
}

export function argsTable(
  argTypes: Record<string, ArgType>,
  args: Args,
  lang?: unknown,
): HTMLElement {
  // As the Controls panel: hidden rows and unmet `if` conditions are left out
  const rows = Object.entries(argTypes).filter(
    ([, at]) => at.table?.disable !== true && includeConditionalArg(at, args, {}),
  );
  if (rows.length === 0) return h('div');
  const head = h(
    'tr',
    {},
    h('th', uiLang(), t('Name')),
    h('th', uiLang(), t('Description')),
    h('th', uiLang(), t('Default')),
  );
  const bodies = [...groupByCategory(rows)].map(([category, items]) => {
    const body = h('tbody');
    if (category !== '')
      body.append(h('tr', { class: a['args-category'] }, h('td', { colspan: '3' }, category)));
    groupBySubcategory(items).forEach((rowsOfSub, sub) => {
      if (sub !== '')
        body.append(h('tr', { class: a['args-subcategory'] }, h('td', { colspan: '3' }, sub)));
      rowsOfSub.forEach(([key, at]) => {
        body.append(argRow(key, at, lang));
      });
    });
    return body;
  });
  return h(
    'div',
    { class: a['args-wrap'] },
    h('table', { class: a['args-table'] }, h('thead', {}, head), ...bodies),
  );
}

function argRow(key: string, at: ArgType, lang: unknown): HTMLElement {
  const type = typeSummary(at);
  return h(
    'tr',
    {},
    h(
      'td',
      {},
      h('code', {}, at.name ?? key),
      isRequired(at) ? h('span', { class: a['args-required'] }, '*') : null,
    ),
    h(
      'td',
      {},
      // `parameters.docs.lang`: only the description is the project's own words
      h('span', typeof lang === 'string' && lang !== '' ? { lang } : {}, at.description ?? ''),
      type === undefined ? null : h('div', { class: a['args-type'] }, h('code', {}, type)),
    ),
    h('td', { 'data-label': t('Default') }, h('code', {}, defaultSummary(at))),
  );
}

/** Tiny safe markdown for runtime strings: paragraphs, `- ` lists, `code`, **bold**, [links](https://...). */
export function markdownish(text: string): HTMLElement {
  const wrap = h('div', { 'data-part': 'description' });
  text
    .trim()
    .split(/\n{2,}/u)
    .forEach((para) => {
      const items = para.split(/^[-*] /mu);
      wrap.append(
        items.length > 1 && items[0] === ''
          ? h('ul', {}, ...items.slice(1).map((item) => inline(h('li'), item.trimEnd())))
          : inline(h('p'), para),
      );
    });
  return wrap;
}

/** A "Copy" button for code (Storybook's source blocks have one). */
export function copyButton(code: string, label = t('Copy')): HTMLButtonElement {
  const button = h('button', { type: 'button', class: s['docs-copy'], ...uiLang() }, label);
  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(code);
      button.textContent = t('Copied');
    } catch {
      // No clipboard (an insecure page, or permission denied): nothing to show
    }
  };
  button.addEventListener('click', () => {
    void copy();
  });
  return button;
}

/** A button under a story (Storybook's `<Canvas additionalActions>`). */
export type CanvasAction = { title: string; onClick: () => void };

/** The buttons under a story, if it has any. */
export function actionBar(actions: readonly CanvasAction[] | undefined): HTMLElement | null {
  if (actions === undefined || actions.length === 0) return null;
  const bar = h('div', { class: s['docs-actions'] });
  actions.forEach((action) => {
    const button = h('button', { type: 'button' }, action.title);
    button.addEventListener('click', () => {
      action.onClick();
    });
    bar.append(button);
  });
  return bar;
}

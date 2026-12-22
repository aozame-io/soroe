/** DOM building blocks for the auto-generated docs page. */
import { groupByCategory } from '../../argTypes';
import type { ArgType, Args } from '../../types';
import { t, uiLang } from '../i18n';

import a from './argsTable.module.css';
import s from './docs.module.css';

type Child = Node | string | null | undefined;

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | undefined> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined) el.setAttribute(k, v);
  for (const c of children) if (c !== null && c !== undefined) el.append(c);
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

function defaultSummary(at: ArgType, value: unknown): string {
  const summary = at.table?.defaultValue?.summary;
  if (summary !== undefined) return summary;
  if (value === undefined) return '—';
  if (typeof value === 'function') return 'fn()';
  return JSON.stringify(value);
}

function isRequired(at: ArgType): boolean {
  return typeof at.type === 'object' && at.type.required === true;
}

export function argsTable(argTypes: Record<string, ArgType>, args: Args): HTMLElement {
  const rows = Object.entries(argTypes).filter(([, at]) => at.table?.disable !== true);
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
    for (const [key, at] of items) {
      const type = typeSummary(at);
      body.append(
        h(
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
            at.description ?? '',
            type === undefined ? null : h('div', { class: a['args-type'] }, h('code', {}, type)),
          ),
          h('td', { 'data-label': t('Default') }, h('code', {}, defaultSummary(at, args[key]))),
        ),
      );
    }
    return body;
  });
  return h(
    'div',
    { class: a['args-wrap'] },
    h('table', { class: a['args-table'] }, h('thead', {}, head), ...bodies),
  );
}

const INLINE = /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^)]+\))/gu;
const LINK = /^\[(?<label>[^\]]+)\]\((?<href>[^)]+)\)$/u;

function inlineNode(tok: string): Node | string {
  if (tok.startsWith('`')) return h('code', {}, tok.slice(1, -1));
  if (tok.startsWith('**')) return h('strong', {}, tok.slice(2, -2));
  const groups = LINK.exec(tok)?.groups;
  const label = groups?.['label'];
  const href = groups?.['href'];
  if (label === undefined || href === undefined) return tok;
  return h('a', { href, target: '_blank', rel: 'noopener' }, label);
}

/** Tiny safe markdown for runtime strings: paragraphs, `code`, **bold**, [links](https://...). */
export function markdownish(text: string): HTMLElement {
  const wrap = h('div', { 'data-part': 'description' });
  for (const para of text.trim().split(/\n{2,}/u)) {
    const p = h('p');
    let last = 0;
    for (const m of para.matchAll(INLINE)) {
      p.append(para.slice(last, m.index), inlineNode(m[0]));
      last = m.index + m[0].length;
    }
    p.append(para.slice(last));
    wrap.append(p);
  }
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
  for (const action of actions) {
    const button = h('button', { type: 'button' }, action.title);
    button.addEventListener('click', () => {
      action.onClick();
    });
    bar.append(button);
  }
  return bar;
}

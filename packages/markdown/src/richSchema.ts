/** What a rich text may hold: the blocks and marks of Markdown that the editor writes by itself. */
import { cx } from './cx';
import { Schema, type MarkSpec, type NodeSpec } from './pm';
import { safeUrl } from './url';

import s from './markdown.module.css';

/** The look of the viewer: what is written looks as it will be read. */
const look = (...names: (string | undefined)[]): { class: string } | Record<string, never> => {
  const className = cx(...names);
  return className === undefined || className === '' ? {} : { class: className };
};

const nodes = {
  doc: { content: 'block+' },
  paragraph: {
    group: 'block',
    content: 'inline*',
    parseDOM: [{ tag: 'p' }],
    toDOM: () => ['p', 0],
  },
  heading: {
    group: 'block',
    content: 'inline*',
    attrs: { level: { default: 2, validate: 'number' } },
    defining: true,
    parseDOM: [1, 2, 3, 4, 5, 6].map((level) => ({ tag: `h${level}`, attrs: { level } })),
    toDOM: (node) => [
      `h${node.attrs['level']}`,
      look(s['heading'], s[`is-${Math.min(Number(node.attrs['level']), 4)}`]),
      0,
    ],
  },
  blockquote: {
    group: 'block',
    content: 'block+',
    defining: true,
    parseDOM: [{ tag: 'blockquote' }],
    toDOM: () => ['blockquote', look(s['quote']), 0],
  },
  code_block: {
    group: 'block',
    content: 'text*',
    marks: '',
    code: true,
    defining: true,
    attrs: { language: { default: '', validate: 'string' } },
    parseDOM: [
      {
        tag: 'pre',
        preserveWhitespace: 'full',
        // The language as the viewer and most pages write it: a class of the `code` inside
        getAttrs: (dom) => ({
          language:
            /(?:^|\s)language-(?<name>[^\s`]+)/u.exec(
              dom.querySelector('code')?.getAttribute('class') ?? '',
            )?.groups?.['name'] ?? '',
        }),
      },
    ],
    toDOM: (node) => {
      const language = String(node.attrs['language']).split(/\s/u)[0] ?? '';
      return [
        'pre',
        look(s['block']),
        ['code', { dir: 'ltr', ...(language === '' ? {} : { class: `language-${language}` }) }, 0],
      ];
    },
  },
  /**
   * Markdown the editor does not write by itself (a table, HTML, a picture on its own line...): kept
   * as its source, letter for letter, and shown as such. Nothing in it is lost, and nothing in it runs.
   */
  source: {
    group: 'block',
    content: 'text*',
    marks: '',
    code: true,
    defining: true,
    parseDOM: [{ tag: 'pre[data-source]', preserveWhitespace: 'full', priority: 60 }],
    toDOM: () => ['pre', { 'data-source': '', dir: 'ltr', ...look(s['block']) }, 0],
  },
  horizontal_rule: {
    group: 'block',
    parseDOM: [{ tag: 'hr' }],
    toDOM: () => ['hr', look(s['rule'])],
  },
  bullet_list: {
    group: 'block',
    content: 'list_item+',
    parseDOM: [{ tag: 'ul' }],
    toDOM: () => ['ul', look(s['list']), 0],
  },
  ordered_list: {
    group: 'block',
    content: 'list_item+',
    attrs: { start: { default: 1, validate: 'number' } },
    parseDOM: [
      {
        tag: 'ol',
        getAttrs: (dom) => {
          const start = Math.trunc(Number(dom.getAttribute('start') ?? 1));
          // Markdown has no list that counts down from below zero
          return { start: Number.isNaN(start) ? 1 : Math.max(0, start) };
        },
      },
    ],
    toDOM: (node) => [
      'ol',
      {
        ...look(s['list']),
        ...(node.attrs['start'] === 1 ? {} : { start: Number(node.attrs['start']) }),
      },
      0,
    ],
  },
  list_item: {
    content: 'paragraph block*',
    defining: true,
    /** `null`: an item as any other. `true` or `false`: a task, done or not. */
    attrs: { checked: { default: null, validate: 'boolean|null' } },
    parseDOM: [
      {
        tag: 'li',
        getAttrs: (dom) => {
          const state = dom.dataset['checked'];
          return { checked: state === undefined ? null : state === 'true' };
        },
      },
    ],
    toDOM: (node) =>
      node.attrs['checked'] === null
        ? ['li', 0]
        : ['li', { 'data-checked': String(node.attrs['checked']) }, 0],
  },
  text: { group: 'inline' },
  /** A piece inside a line that the editor does not write by itself (a picture, HTML): its source, as it was. */
  inline_source: {
    group: 'inline',
    inline: true,
    atom: true,
    attrs: { text: { validate: 'string' } },
    parseDOM: [
      {
        tag: 'code[data-source]',
        getAttrs: (dom) => ({ text: dom.textContent }),
        priority: 60,
      },
    ],
    toDOM: (node) => [
      'code',
      { 'data-source': '', dir: 'ltr', ...look(s['code']) },
      node.attrs['text'],
    ],
  },
  hard_break: {
    group: 'inline',
    inline: true,
    selectable: false,
    parseDOM: [{ tag: 'br' }],
    toDOM: () => ['br'],
  },
} satisfies Record<string, NodeSpec>;

const marks = {
  link: {
    attrs: { href: { validate: 'string' }, title: { default: '', validate: 'string' } },
    inclusive: false,
    parseDOM: [
      {
        tag: 'a[href]',
        // What is pasted is a text from anybody: a link that would run a script is no link
        getAttrs: (dom) => {
          const href = safeUrl(dom.getAttribute('href') ?? '', 'link');
          return href === undefined || href === ''
            ? false
            : { href, title: dom.getAttribute('title') ?? '' };
        },
      },
    ],
    // No `href` for an address the viewer would not follow either
    toDOM: (mark) => {
      const href = safeUrl(String(mark.attrs['href']), 'link');
      const title = String(mark.attrs['title']);
      return [
        'a',
        {
          ...look(s['link']),
          ...(href === undefined ? {} : { href }),
          ...(title === '' ? {} : { title }),
        },
        0,
      ];
    },
  },
  strong: {
    parseDOM: [
      { tag: 'strong' },
      { tag: 'b', getAttrs: (dom) => dom.style.fontWeight !== 'normal' && null },
      {
        style: 'font-weight',
        getAttrs: (value) => /^(?:bold(?:er)?|[5-9]\d{2,})$/u.test(value) && null,
      },
    ],
    toDOM: () => ['strong', 0],
  },
  em: {
    parseDOM: [
      { tag: 'em' },
      { tag: 'i', getAttrs: (dom) => dom.style.fontStyle !== 'normal' && null },
      { style: 'font-style=italic' },
    ],
    toDOM: () => ['em', 0],
  },
  strike: {
    parseDOM: [
      { tag: 's' },
      { tag: 'del' },
      { tag: 'strike' },
      { style: 'text-decoration-line=line-through' },
    ],
    toDOM: () => ['del', 0],
  },
  code: {
    parseDOM: [{ tag: 'code' }],
    toDOM: () => ['code', { dir: 'ltr', ...look(s['code']) }, 0],
  },
} satisfies Record<string, MarkSpec>;

export const schema = new Schema({ nodes, marks });

/**
 * The control of an object or array arg, as in Storybook: a tree whose values are edited in place,
 * with buttons that add and remove entries, and a button that switches to the JSON text.
 */
import { h, toggleClass } from '#ui/dom';
import { textField } from '#ui/field';
import { icon } from '#ui/icons';

import { t, uiLang } from '../i18n';
import {
  addAt,
  entriesOf,
  isContainer,
  parseText,
  removeAt,
  setAt,
  textOf,
  type Container,
  type Path,
} from './objectPaths';
import type { Input } from './pickers';

import b from '#ui/button.module.css';
import s from './objectTree.module.css';

/** What stays when the table is drawn again after a change: by the id of the control. */
type View = { raw: boolean; closed: Set<string>; focus?: string | undefined };
const views = new Map<string, View>();

const at = (path: Path, part: string): string => `${JSON.stringify(path)} ${part}`;

type Tree = {
  input: Input;
  view: View;
  /** The value on screen, which is ahead of `input.value` after a change. */
  value: () => unknown;
  change: (next: unknown, focus: string) => void;
  redraw: (focus?: string) => void;
};

function iconButton(
  label: string,
  name: 'plus' | 'clear',
  key: string,
  onClick: () => void,
): HTMLElement {
  return h(
    'button',
    {
      type: 'button',
      class: b['icon-btn'],
      title: label,
      'aria-label': label,
      'data-at': key,
      onClick,
    },
    icon(name, 's'),
  );
}

/** A field in place of `shown`: Enter or leaving it applies, Escape gives up. */
function editInPlace(
  shown: HTMLElement,
  label: string,
  text: string,
  done: (text: string) => void,
) {
  const field = textField({ 'aria-label': label, value: text });
  toggleClass(field, s['edit'], true);
  let open = true;
  const close = (apply: boolean): void => {
    if (!open) return;
    open = false;
    if (apply && field.value !== text) done(field.value);
    else {
      field.replaceWith(shown);
      if (!apply) shown.focus();
    }
  };
  field.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== 'Escape') return;
    // The focus moves to a button: without this, the same key press would press that button
    e.preventDefault();
    close(e.key === 'Enter');
  });
  field.addEventListener('blur', () => {
    close(true);
  });
  shown.replaceWith(field);
  field.focus();
  field.select();
}

/** The fields that take a new entry: its name (in an object) and its value. */
function addForm(tree: Tree, path: Path, isArray: boolean): HTMLElement {
  const key = isArray ? undefined : textField({ 'aria-label': t('Property name'), value: '' });
  const value = textField({ 'aria-label': t('Value'), value: '' });
  [key, value].forEach((field) => {
    if (field !== undefined) toggleClass(field, s['edit'], true);
  });
  const give = (): void => {
    if (key?.value === '') {
      key.focus();
      return;
    }
    const next = value.value === '' ? null : parseText(value.value);
    tree.change(addAt(tree.value(), path, key?.value ?? '', next), at(path, 'add'));
  };
  const form = h(
    'div',
    { class: s['add'], role: 'group', 'aria-label': t('New entry'), ...uiLang() },
    key,
    value,
    h('button', { type: 'button', class: b['btn'], onClick: give }, t('Add')),
    h(
      'button',
      {
        type: 'button',
        class: b['btn'],
        onClick: () => {
          tree.redraw(at(path, 'add'));
        },
      },
      t('Cancel'),
    ),
  );
  form.addEventListener('keydown', (e) => {
    if (!(e.target instanceof HTMLInputElement) || (e.key !== 'Enter' && e.key !== 'Escape'))
      return;
    e.preventDefault();
    if (e.key === 'Enter') give();
    else tree.redraw(at(path, 'add'));
  });
  return form;
}

function removeButton(tree: Tree, path: Path, name: string): HTMLElement {
  return iconButton(t('Remove {name}', { name }), 'clear', at(path, 'remove'), () => {
    tree.change(removeAt(tree.value(), path), at(path.slice(0, -1), 'toggle'));
  });
}

function leaf(tree: Tree, path: Path, name: string, value: unknown): HTMLElement {
  const label = t('Edit {name}', { name });
  const shown = h(
    'button',
    { type: 'button', class: s['value'], 'aria-label': label, 'data-at': at(path, 'value') },
    textOf(value),
  );
  shown.addEventListener('click', () => {
    editInPlace(shown, label, textOf(value), (text) => {
      tree.change(setAt(tree.value(), path, parseText(text)), at(path, 'value'));
    });
  });
  return h(
    'li',
    { class: s['row'] },
    h('span', { class: s['key'] }, `${name} :`),
    shown,
    removeButton(tree, path, name),
  );
}

function branch(tree: Tree, path: Path, name: string, value: Container): HTMLElement {
  const id = JSON.stringify(path);
  const isArray = Array.isArray(value);
  const isOpen = !tree.view.closed.has(id);
  const [first, last] = isArray ? ['[', ']'] : ['{', '}'];
  const entries = entriesOf(value);
  const toggle = h(
    'button',
    {
      type: 'button',
      class: s['toggle'],
      'aria-expanded': String(isOpen),
      'data-at': at(path, 'toggle'),
    },
    h('span', { class: s['arrow'] }, icon('chevron', 's')),
    isOpen ? `${name} : ${first}` : `${name} : ${first}…${last} ${String(entries.length)}`,
  );
  toggle.addEventListener('click', () => {
    if (isOpen) tree.view.closed.add(id);
    else tree.view.closed.delete(id);
    tree.redraw(at(path, 'toggle'));
  });
  const list = h('ul', { class: s['list'] });
  const add = iconButton(
    t(isArray ? 'Add an item to {name}' : 'Add a property to {name}', { name }),
    'plus',
    at(path, 'add'),
    () => {
      const form = addForm(tree, path, isArray);
      list.append(h('li', null, form));
      form.querySelector('input')?.focus();
    },
  );
  const head = h(
    'div',
    { class: s['row'] },
    toggle,
    isOpen ? add : null,
    path.length === 0 ? null : removeButton(tree, path, name),
  );
  if (!isOpen) return h('li', null, head);
  list.append(...entries.map(([key, child]) => node(tree, [...path, key], String(key), child)));
  return h('li', null, head, list, h('div', { class: s['close'] }, last));
}

function node(tree: Tree, path: Path, name: string, value: unknown): HTMLElement {
  return isContainer(value) ? branch(tree, path, name, value) : leaf(tree, path, name, value);
}

/** The control: `raw` builds the JSON text field, which is also what a plain value gets. */
export function objectTree(input: Input, raw: (input: Input) => HTMLElement): HTMLElement {
  if (!isContainer(input.value)) return raw(input);
  const view = views.get(input.id) ?? { raw: false, closed: new Set<string>() };
  views.set(input.id, view);
  let value: unknown = input.value;
  const box = h('div', {
    class: s['object'],
    role: 'group',
    'aria-label': input.name,
    ...uiLang(),
  });
  const focus = (key: string | undefined): void => {
    if (key === undefined) return;
    const el = [...box.querySelectorAll<HTMLElement>('[data-at]')].find(
      (one) => one.dataset['at'] === key,
    );
    el?.focus();
  };
  const tree: Tree = {
    input,
    view,
    value: () => value,
    change: (next, key) => {
      value = next;
      // The table is drawn again with the new args: the control it then builds takes the focus
      view.focus = key;
      tree.redraw(key);
      input.set(next);
    },
    redraw: (key) => {
      const label = t('Edit {name} as JSON', { name: input.name });
      const mode = h(
        'button',
        {
          type: 'button',
          class: b['icon-btn'],
          title: label,
          'aria-label': label,
          'aria-pressed': String(view.raw),
          'data-at': 'mode',
        },
        icon('editor', 's'),
      );
      mode.addEventListener('click', () => {
        view.raw = !view.raw;
        tree.redraw('mode');
      });
      const body =
        view.raw || !isContainer(value)
          ? raw({ ...input, value })
          : h('ul', { class: s['tree'] }, node(tree, [], input.name, value));
      box.replaceChildren(h('div', { class: s['body'] }, body), mode);
      focus(key);
    },
  };
  tree.redraw();
  if (view.focus !== undefined) {
    const key = view.focus;
    view.focus = undefined;
    // Once the new table is on the page
    queueMicrotask(() => {
      // Only where the focus was lost with the old table: not while the user is somewhere else
      if (document.activeElement === document.body) focus(key);
    });
  }
  return box;
}

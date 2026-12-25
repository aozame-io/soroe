/** The Compose panel: the parts to add, what is on the screen, the props of the selected part, and the code. */
import { h } from '@soroe/soroe/manager';

import { type PropsView, propsView } from './fields';
import { writeScreen } from './file';
import { layers, palette, sortLayers } from './lists';
import { fieldsOf, holds, isSaved, selected, type State } from './state';
import { t, type Text } from './texts';
import type { ScreenNode, Step } from './tree';
import { button, type ButtonProps, redraw, section } from './widgets';

import s from './panel.module.css';

export type Actions = {
  add: (part: ScreenNode['part']) => void;
  select: (id: string) => void;
  step: (step: Step) => void;
  /** To a place among the other parts of `parent`. Left out, to its end. */
  place: (id: string, parent: string, index?: number) => void;
  remove: () => void;
  /** `undefined` gives the prop its value of the story back. */
  setProp: (name: string, value: unknown) => void;
  undo: () => void;
  redo: () => void;
  save: () => void;
  saveAs: (title: string) => void;
  copied: () => void;
};

export type Model = {
  state: State | undefined;
  /** The catalog runs on the dev server, which writes the files. */
  canSave: boolean;
  message: { text: string; bad?: boolean } | undefined;
};

export type View = { el: HTMLElement; update: (model: Model) => void };

async function copy(text: string, done: () => void): Promise<void> {
  await navigator.clipboard.writeText(text);
  done();
}

function named(input: HTMLInputElement, text: Text): void {
  input.placeholder = t(text);
  input.setAttribute('aria-label', t(text));
}

export function createPanel(actions: Actions): View {
  let model: Model = { state: undefined, canSave: false, message: undefined };
  let props: PropsView | undefined;
  /** What the list of the screen was last drawn from. */
  let listedBefore = '';

  const search = h('input', { type: 'search', class: s['input'] });
  const parts = h('div', { class: s['scroll'] });
  const tree = h('div', { class: s['scroll'] });
  sortLayers(tree, actions);
  const fields = h('div', { class: s['scroll'] });
  const code = h('pre', { class: s['code'], tabindex: '0' });
  const head = h('div', { class: s['head'] });
  const status = h('p', { class: s['status'], role: 'status' });
  const name = h('input', { type: 'text', class: s['input'], 'data-at': 'name' });
  const waiting = h('p', { class: s['note'] });
  const sections: [Text, HTMLElement][] = [
    ['Parts', section(search, parts)],
    ['On the screen', section(tree)],
    ['Props', section(fields)],
    ['Code', section(code)],
  ];
  const body = h(
    'div',
    { class: s['body'] },
    sections.map(([, el]) => el),
  );
  const el = h('div', { class: s['panel'] }, head, status, waiting, body);

  /** The language of the catalog can change while the panel is there. */
  function label(): void {
    sections.forEach(([text, part]) => {
      part.setAttribute('aria-label', t(text));
      const heading = part.querySelector('h3');
      if (heading !== null) heading.textContent = t(text);
    });
    named(search, 'Find a component');
    named(name, 'Name of the new screen');
    waiting.textContent = t('Drawing the screen…');
  }

  const saveAs = (): void => {
    if (name.value.trim() !== '') actions.saveAs(name.value.trim());
  };
  name.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') saveAs();
  });
  search.addEventListener('input', () => {
    if (model.state !== undefined) redraw(parts, palette(model.state, search.value, actions));
  });
  // Not in a field, where the keys undo the typing
  el.addEventListener('keydown', (event) => {
    const inField =
      event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement;
    if (inField || !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'z') return;
    event.preventDefault();
    if (event.shiftKey) actions.redo();
    else actions.undo();
  });

  function drawHead(state: State, { canSave }: Model): void {
    const screen = (): string => writeScreen({ title: state.title, root: state.root });
    const tools: [string, Text, ButtonProps][] = [
      ['undo', 'Undo', { disabled: state.past.length === 0, onClick: actions.undo }],
      ['redo', 'Redo', { disabled: state.future.length === 0, onClick: actions.redo }],
      ['copy', 'Copy the code', { onClick: () => void copy(state.code, actions.copied) }],
      canSave
        ? ['save', 'Save', { disabled: isSaved(state), onClick: actions.save }]
        : ['file', 'Copy the screen file', { onClick: () => void copy(screen(), actions.copied) }],
    ];
    redraw(head, [
      ...tools.map(([at, text, options]) => {
        const tool = button(t(text), options);
        tool.dataset['at'] = at;
        return tool;
      }),
      canSave
        ? h(
            'span',
            { class: s['as'] },
            name,
            button(t('Save as a new screen'), { onClick: saveAs }),
          )
        : null,
    ]);
  }

  return {
    el,
    update(next) {
      model = next;
      label();
      const { state, canSave, message } = model;
      waiting.hidden = state !== undefined;
      body.hidden = state === undefined;
      head.hidden = state === undefined;
      if (state === undefined) return;
      drawHead(state, model);
      status.className = `${s['status'] ?? ''} ${message?.bad === true ? (s['bad'] ?? '') : ''}`;
      status.textContent =
        message?.text ??
        (canSave
          ? isSaved(state)
            ? ''
            : t('Not saved yet')
          : t('Start the dev server to save screens.'));
      redraw(parts, palette(state, search.value, actions));
      // The canvas tells each time it has drawn. The list stays then: someone may be dragging in it
      const { root, selected: picked, palette: stories } = state;
      // They come in the order of the screen, which a move changes
      const drawable = Object.entries(state.parts).toSorted(([a], [b]) => (a < b ? -1 : 1));
      const listed = JSON.stringify([root, picked, drawable, stories, t('Delete')]);
      if (listed !== listedBefore) redraw(tree, layers(state, actions));
      listedBefore = listed;
      code.textContent = state.code;

      const node = selected(state);
      const { fields: list, values, why } = fieldsOf(state, node);
      const known = 'layout' in node.part || state.parts[node.part.story] !== undefined;
      const key = JSON.stringify([
        state.key,
        node.id,
        node.part,
        known,
        why,
        list,
        holds(state, node),
      ]);
      if (props?.key !== key) {
        props = propsView(state, key, actions);
        fields.replaceChildren(...props.nodes);
      }
      props.rows.forEach((row, field) => {
        row.show(node.props[field] ?? values[field], field in node.props);
      });
    },
  };
}

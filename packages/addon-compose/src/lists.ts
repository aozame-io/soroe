/** Two lists of the panel: the parts to add, and what is on the screen. */
import { h } from '@soroe/soroe/manager';

import { LAYOUTS, type LayoutName } from './layouts';
import type { Actions } from './panel';
import { labelOf, type State, stepTo } from './state';
import { t, type Text } from './texts';
import type { ScreenNode, Step } from './tree';
import { button, dragged } from './widgets';

import s from './panel.module.css';

const LAYOUT_TEXTS: Record<LayoutName, Text> = {
  column: 'Column',
  row: 'Row',
  grid: 'Grid',
  heading: 'Heading',
  text: 'Text',
};
const STEPS: readonly (readonly [Step, Text])[] = [
  ['up', 'Move up'],
  ['down', 'Move down'],
  ['out', 'Move out'],
  ['in', 'Move into the one before'],
];

function paletteButton(text: string, part: ScreenNode['part'], at: string, { add }: Actions) {
  const el = button(text, {
    onClick: () => {
      add(part);
    },
  });
  el.draggable = true;
  el.dataset['at'] = at;
  el.setAttribute('aria-label', t('Add {part}', { part: text }));
  el.addEventListener('dragstart', dragged({ part }));
  return el;
}

export function palette(state: State, query: string, actions: Actions): (Node | null)[] {
  const words = query.toLowerCase().split(/\s+/u).filter(Boolean);
  const found = state.palette.filter(({ title, name }) =>
    words.every((word) => `${title} ${name}`.toLowerCase().includes(word)),
  );
  const groups = Map.groupBy(found, ({ title }) => title);
  return [
    words.length > 0
      ? null
      : h(
          'div',
          { class: s['group'], role: 'group', 'aria-label': t('Layout') },
          h('h4', null, t('Layout')),
          LAYOUTS.map((layout) =>
            paletteButton(t(LAYOUT_TEXTS[layout]), { layout }, `layout:${layout}`, actions),
          ),
        ),
    ...[...groups].map(([title, stories]) =>
      h(
        'div',
        { class: s['group'], role: 'group', 'aria-label': title },
        h('h4', null, title),
        stories.map(({ id, name }) => paletteButton(name, { story: id }, id, actions)),
      ),
    ),
    found.length === 0 && words.length > 0
      ? h('p', { class: s['note'] }, t('No component has this name.'))
      : null,
  ];
}

function layer(state: State, node: ScreenNode, actions: Actions): HTMLElement {
  const name = 'layout' in node.part ? t(LAYOUT_TEXTS[node.part.layout]) : labelOf(state, node);
  const text = typeof node.props['text'] === 'string' ? ` “${node.props['text']}”` : '';
  const el = h(
    'button',
    {
      type: 'button',
      class: s['layer'],
      'data-at': node.id,
      'aria-current': node.id === state.selected ? 'true' : undefined,
      onClick: () => {
        actions.select(node.id);
      },
      onKeydown: (event) => {
        if (!(event instanceof KeyboardEvent) || node.id !== state.selected) return;
        if (event.key === 'Delete' || event.key === 'Backspace') actions.remove();
      },
    },
    `${name ?? ''}${text}`,
  );
  if (node.id !== state.root.id) {
    el.draggable = true;
    el.addEventListener('dragstart', dragged({ node: node.id }));
  }
  return h(
    'li',
    null,
    el,
    node.children.length === 0
      ? null
      : h(
          'ul',
          { class: s['layers'] },
          node.children.map((child) => layer(state, child, actions)),
        ),
  );
}

export function layers(state: State, actions: Actions): Node[] {
  const isRoot = state.selected === state.root.id;
  return [
    h(
      'div',
      { class: s['bar'], role: 'toolbar', 'aria-label': t('On the screen') },
      STEPS.map(([step, text]) => {
        const el = button(t(text), {
          disabled: stepTo(state, step) === undefined,
          onClick: () => {
            actions.step(step);
          },
        });
        el.dataset['at'] = `step:${step}`;
        return el;
      }),
      button(t('Delete'), { disabled: isRoot, onClick: actions.remove }),
    ),
    h('ul', { class: s['layers'] }, layer(state, state.root, actions)),
  ];
}

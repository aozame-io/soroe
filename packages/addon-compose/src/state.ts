/** What the panel keeps of a screen: its tree, what is selected, and the steps to undo. No DOM here. */
import { layoutHolds, layoutOf, type Field } from './layouts';
import type { Drawn, Drop, PaletteStory, PartInfo } from './shared';
import {
  find,
  insert,
  move,
  type Place,
  placeOf,
  type Props,
  remove,
  type ScreenNode,
  setProp,
  type Step,
  stepPlace,
} from './tree';

export type State = {
  key: string;
  title: string | undefined;
  /** As in the file. */
  saved: ScreenNode;
  root: ScreenNode;
  selected: string;
  past: ScreenNode[];
  future: ScreenNode[];
  parts: Record<string, PartInfo>;
  palette: PaletteStory[];
  code: string;
};

/** More steps than anyone goes back. */
const MAX_STEPS = 200;

/** A tree without the ids, which differ between a file and what was put together here. */
const shape = ({ part, props, children }: ScreenNode): unknown => [
  part,
  props,
  children.map((child) => shape(child)),
];

const sameScreen = (a: ScreenNode, b: ScreenNode): boolean =>
  JSON.stringify(shape(a)) === JSON.stringify(shape(b));

export const isSaved = ({ root, saved }: State): boolean => sameScreen(root, saved);

const select = (root: ScreenNode, id: string): string =>
  find(root, id) === undefined ? root.id : id;

/** A step that can be undone. The same tree is no step. */
function change(state: State, root: ScreenNode, selected = state.selected): State {
  if (root === state.root) return { ...state, selected: select(root, selected) };
  return {
    ...state,
    root,
    selected: select(root, selected),
    past: [...state.past, state.root].slice(-MAX_STEPS),
    future: [],
  };
}

/**
 * What the canvas drew. The tree of the panel stays, unless the file changed under it: then the file's
 * is shown, and the one from before is a step back.
 */
export function drawn(before: State | undefined, told: Drawn): State {
  const { key, title, saved, parts, palette, code } = told;
  const news = { key, title, saved, parts, palette, code };
  if (before === undefined)
    return { ...news, root: saved, selected: saved.id, past: [], future: [] };
  if (sameScreen(saved, before.saved) || sameScreen(saved, before.root))
    return { ...before, ...news };
  return { ...change(before, saved, saved.id), ...news };
}

export function undo(state: State): State {
  const root = state.past.at(-1);
  if (root === undefined) return state;
  return {
    ...state,
    root,
    selected: select(root, state.selected),
    past: state.past.slice(0, -1),
    future: [state.root, ...state.future],
  };
}

export function redo(state: State): State {
  const [root, ...future] = state.future;
  if (root === undefined) return state;
  return {
    ...state,
    root,
    selected: select(root, state.selected),
    past: [...state.past, state.root],
    future,
  };
}

export const selected = (state: State): ScreenNode =>
  find(state.root, state.selected) ?? state.root;

export const picked = (state: State, id: string): State => ({
  ...state,
  selected: select(state.root, id),
});

export function holds(state: State, { part }: ScreenNode): boolean {
  if ('layout' in part) return layoutHolds(part.layout);
  return state.parts[part.story]?.holds === true;
}

const fresh = (id: string, part: ScreenNode['part']): ScreenNode => ({
  id,
  part,
  props: {},
  children: [],
});

/** A new part goes to the end of the selected one if that holds parts, and after it if not. */
export function added(state: State, part: ScreenNode['part'], id: string): State {
  const at = selected(state);
  const place: Place = holds(state, at)
    ? { parent: at.id, index: at.children.length }
    : (((own) => own && { ...own, index: own.index + 1 })(placeOf(state.root, at.id)) ?? {
        parent: state.root.id,
        index: state.root.children.length,
      });
  return change(state, insert(state.root, fresh(id, part), place), id);
}

/** A part of the palette or of the screen, dropped at a place on the canvas. */
export function dropped(state: State, { drag, place }: Drop, id: string): State {
  if (find(state.root, place.parent) === undefined) return state;
  if ('node' in drag) {
    const root = move(state.root, drag.node, place);
    return change(state, sameScreen(root, state.root) ? state.root : root, drag.node);
  }
  return change(state, insert(state.root, fresh(id, drag.part), place), id);
}

/** A part goes to another place of the list, where `index` counts the others that are there. */
export function placed(state: State, id: string, parent: string, index = Infinity): State {
  const from = placeOf(state.root, id);
  const at = from?.parent === parent && index > from.index ? index + 1 : index;
  return dropped(state, { drag: { node: id }, place: { parent, index: at } }, '');
}

/** Takes the selected part away. The one that takes its place is selected, else the one around it. */
export function removed(state: State): State {
  const at = placeOf(state.root, state.selected);
  if (at === undefined) return state;
  const root = remove(state.root, state.selected);
  const parent = find(root, at.parent);
  const next = parent?.children[at.index] ?? parent?.children[at.index - 1] ?? parent;
  return change(state, root, next?.id);
}

export const stepTo = (state: State, step: Step): Place | undefined =>
  stepPlace(state.root, state.selected, step, (node) => holds(state, node));

export function stepped(state: State, step: Step): State {
  const to = stepTo(state, step);
  return to === undefined ? state : change(state, move(state.root, state.selected, to));
}

/** `undefined` gives the value of the story back. A value like the story's own is no change either. */
export function propSet(state: State, name: string, value: unknown): State {
  const node = selected(state);
  const own = fieldsOf(state, node).values[name];
  const next = JSON.stringify(value) === JSON.stringify(own) ? undefined : value;
  if (JSON.stringify(node.props[name]) === JSON.stringify(next)) return state;
  return change(state, setProp(state.root, node.id, name, next));
}

export type Fields = {
  fields: Field[];
  /** Without the changes of the screen. */
  values: Props;
  /** Why there is nothing to change. */
  why?: 'custom' | 'missing' | 'none';
};

export function fieldsOf(state: State, { part }: ScreenNode): Fields {
  if ('layout' in part) {
    const { fields, defaults } = layoutOf(part.layout);
    return { fields, values: defaults };
  }
  const info = state.parts[part.story];
  if (info === undefined) {
    const known = state.palette.some(({ id }) => id === part.story);
    return { fields: [], values: {}, ...(known ? {} : { why: 'missing' }) };
  }
  const { fields, values, customRender } = info;
  if (fields.length > 0) return { fields, values };
  return { fields, values, why: customRender ? 'custom' : 'none' };
}

/** The name of a part in the list of what is on the screen. */
export function labelOf(state: State, { part }: ScreenNode): string | undefined {
  if ('layout' in part) return undefined;
  const story = state.palette.find(({ id }) => id === part.story);
  return story === undefined ? part.story : `${story.title.split('/').at(-1) ?? ''}: ${story.name}`;
}

/** What the buttons and keys of the rich text editor do, and what they show as pressed. */
import {
  lift,
  liftListItem,
  setBlockType,
  type EditorState,
  toggleMark,
  wrapIn,
  wrapInList,
  type Command,
  type Node,
  type Transaction,
} from './pm';
import { schema } from './richSchema';

const { nodes, marks } = schema;

export type MarkName = 'strong' | 'em' | 'strike' | 'code' | 'link';
export type ListKind = 'bullet' | 'ordered' | 'task';

/** Whether the selection, or what is typed next at the caret, has the mark. */
function isMarked(state: EditorState, name: MarkName): boolean {
  const type = marks[name];
  const { from, to, empty, $from } = state.selection;
  return empty
    ? type.isInSet(state.storedMarks ?? $from.marks()) !== undefined
    : state.doc.rangeHasMark(from, to, type);
}

/** The block around the caret that is of this kind, the nearest one: its node, place and depth. */
function around(
  state: EditorState,
  test: (node: Node) => boolean,
): { node: Node; pos: number; depth: number } | undefined {
  const { $from } = state.selection;
  for (let { depth } = $from; depth > 0; depth -= 1) {
    const node = $from.node(depth);
    if (test(node)) return { node, pos: $from.before(depth), depth };
  }
  return undefined;
}

const isList = (node: Node): boolean =>
  node.type === nodes.bullet_list || node.type === nodes.ordered_list;

/** The kind of list the caret is in: that of the nearest one. */
export function listKind(state: EditorState): ListKind | undefined {
  const list = around(state, isList);
  if (list === undefined) return undefined;
  if (list.node.type === nodes.ordered_list) return 'ordered';
  const item = around(state, (node) => node.type === nodes.list_item);
  return item !== undefined && item.node.attrs['checked'] !== null ? 'task' : 'bullet';
}

export type Pressed = Record<MarkName | 'heading' | 'quote' | 'codeBlock' | ListKind, boolean>;

/** What the row of buttons shows as pressed for this selection. */
export function pressed(state: EditorState): Pressed {
  const kind = listKind(state);
  const { parent } = state.selection.$from;
  return {
    strong: isMarked(state, 'strong'),
    em: isMarked(state, 'em'),
    strike: isMarked(state, 'strike'),
    code: isMarked(state, 'code'),
    link: isMarked(state, 'link'),
    heading: parent.type === nodes.heading,
    quote: around(state, (node) => node.type === nodes.blockquote) !== undefined,
    codeBlock: parent.type === nodes.code_block,
    bullet: kind === 'bullet',
    ordered: kind === 'ordered',
    task: kind === 'task',
  };
}

export const mark = (name: Exclude<MarkName, 'link'>): Command => toggleMark(marks[name]);

/** A heading of the second level, or a paragraph again. */
export const heading: Command = (state, dispatch) =>
  state.selection.$from.parent.type === nodes.heading
    ? setBlockType(nodes.paragraph)(state, dispatch)
    : setBlockType(nodes.heading, { level: 2 })(state, dispatch);

/** Into a quote, or out of the one around the caret. */
export const quote: Command = (state, dispatch) => {
  const found = around(state, (node) => node.type === nodes.blockquote);
  if (found === undefined) return wrapIn(nodes.blockquote)(state, dispatch);
  const { $from, $to } = state.selection;
  const range = $from.blockRange($to, (node) => node.type === nodes.blockquote);
  if (range === null) return lift(state, dispatch);
  if (dispatch !== undefined) dispatch(state.tr.lift(range, found.depth - 1).scrollIntoView());
  return true;
};

/** Code inside a line for a selection in one line; else the block becomes code, or a paragraph again. */
export const code: Command = (state, dispatch) => {
  const { $from, $to, empty } = state.selection;
  if ($from.parent.type === nodes.code_block) return setBlockType(nodes.paragraph)(state, dispatch);
  if (!empty && $from.sameParent($to)) return toggleMark(marks.code)(state, dispatch);
  return setBlockType(nodes.code_block)(state, dispatch);
};

/** Every item of the list at `pos` becomes a task that is not done, or an item as any other. */
function boxes(tr: Transaction, pos: number, isTask: boolean): Transaction {
  const list = tr.doc.nodeAt(pos);
  if (list === null) return tr;
  let at = pos + 1;
  list.forEach((item) => {
    const checked = isTask ? item.attrs['checked'] === true : null;
    if (item.attrs['checked'] !== checked)
      tr.setNodeMarkup(at, undefined, { ...item.attrs, checked });
    at += item.nodeSize;
  });
  return tr;
}

/** Into a list of this kind; in one of this kind, out of it; in one of another kind, that one changes. */
export const list =
  (kind: ListKind): Command =>
  (state, dispatch) => {
    const type = kind === 'ordered' ? nodes.ordered_list : nodes.bullet_list;
    const now = listKind(state);
    if (now === kind) return liftListItem(nodes.list_item)(state, dispatch);
    const found = around(state, isList);
    if (now !== undefined && found !== undefined) {
      if (dispatch !== undefined) {
        const tr = state.tr.setNodeMarkup(
          found.pos,
          type,
          type === nodes.ordered_list ? { start: 1 } : null,
        );
        dispatch(boxes(tr, found.pos, kind === 'task').scrollIntoView());
      }
      return true;
    }
    return wrapInList(type)(state, (tr) => {
      const made = tr.selection.$from;
      for (let { depth } = made; depth > 0; depth -= 1) {
        if (isList(made.node(depth))) {
          boxes(tr, made.before(depth), kind === 'task');
          break;
        }
      }
      dispatch?.(tr);
    });
  };

/** The task around the caret is done, or not done again. */
export const check: Command = (state, dispatch) => {
  const item = around(state, (node) => node.type === nodes.list_item);
  const checked: unknown = item?.node.attrs['checked'];
  if (item === undefined || typeof checked !== 'boolean') return false;
  dispatch?.(
    state.tr.setNodeMarkup(item.pos, undefined, { ...item.node.attrs, checked: !checked }),
  );
  return true;
};

/** From where to where the link at the caret goes, and its address. */
export function linkAt(state: EditorState): { from: number; to: number; href: string } | undefined {
  const { $from, from, to, empty } = state.selection;
  const type = marks.link;
  if (!empty) {
    const hrefs: string[] = [];
    state.doc.nodesBetween(from, to, (node) => {
      const found = type.isInSet(node.marks);
      if (found !== undefined) hrefs.push(String(found.attrs['href']));
    });
    const [href] = hrefs;
    return href === undefined ? undefined : { from, to, href };
  }
  const here = type.isInSet($from.marks()) ?? type.isInSet($from.nodeAfter?.marks ?? []);
  if (here === undefined) return undefined;
  // The pieces of the line that have this link and touch each other
  const ranges: [from: number, to: number][] = [];
  let at = $from.start();
  $from.parent.forEach((child) => {
    const next = at + child.nodeSize;
    if (here.isInSet(child.marks)) {
      const last = ranges.at(-1);
      if (last?.[1] === at) last[1] = next;
      else ranges.push([at, next]);
    }
    at = next;
  });
  const range = ranges.find(([begin, end]) => begin <= from && from <= end);
  return range === undefined
    ? undefined
    : { from: range[0], to: range[1], href: String(here.attrs['href']) };
}

/**
 * The selection, or the link at the caret, leads to `href`. With nothing selected and no link there,
 * the address is written as its own words.
 */
export const link =
  (href: string): Command =>
  (state, dispatch) => {
    const type = marks.link;
    const found = linkAt(state);
    const { from, to, empty } = state.selection;
    if (dispatch === undefined) return true;
    const made = type.create({ href, title: '' });
    if (empty && found === undefined) {
      const tr = state.tr.insertText(href, from);
      dispatch(tr.addMark(from, from + href.length, made).scrollIntoView());
      return true;
    }
    const range = empty && found !== undefined ? found : { from, to };
    dispatch(
      state.tr
        .removeMark(range.from, range.to, type)
        .addMark(range.from, range.to, made)
        .scrollIntoView(),
    );
    return true;
  };

/** The link at the caret, or the links in the selection, are words again. */
export const unlink: Command = (state, dispatch) => {
  const found = linkAt(state);
  if (found === undefined) return false;
  dispatch?.(state.tr.removeMark(found.from, found.to, marks.link));
  return true;
};

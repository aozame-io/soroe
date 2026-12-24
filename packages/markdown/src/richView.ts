/** The editing surface of the rich text editor: ProseMirror with the keys, rules and parts it needs here. */
import {
  baseKeymap,
  chainCommands,
  Decoration,
  DecorationSet,
  EditorState,
  EditorView,
  exitCode,
  history,
  InputRule,
  inputRules,
  keymap,
  liftListItem,
  type Node,
  type NodeView,
  Plugin,
  redo,
  sinkListItem,
  splitListItem,
  textblockTypeInputRule,
  undo,
  undoInputRule,
  wrappingInputRule,
  type Command,
} from './pm';
import { check, mark } from './richCommands';
import { read } from './richRead';
import { schema } from './richSchema';
import { write } from './richWrite';

import s from './richTextEditor.module.css';

const { nodes } = schema;

export type RichOptions = {
  markdown: string;
  /** Read at every use: what the app says now. */
  now: () => {
    isFixed: boolean;
    placeholder: string;
    /** The name of the box of a task, for screen readers. */
    done: string;
    attributes: Record<string, string>;
  };
  onChange: (markdown: string) => void;
  /** After every change of the text or the selection. */
  onState: (state: EditorState) => void;
  /** Ctrl or ⌘ and K. */
  onLink: () => void;
};

export type Rich = {
  view: EditorView;
  /** Another text from the app. During a composition it waits until that has ended. */
  load: (markdown: string) => void;
  /** After the app's words or switches changed. */
  refresh: () => void;
  run: (command: Command) => void;
  destroy: () => void;
};

/** How many texts given to the app are remembered until the app gives them back. */
const TOLD = 64;

/** `# `, `- `, `1. `, `> `, ` ``` ` and `[ ] ` at the start of a line make the block, as in Markdown. */
const rules = (): Plugin =>
  inputRules({
    rules: [
      textblockTypeInputRule(/^(?<signs>#{1,6})\s$/u, nodes.heading, (match) => ({
        level: match.groups?.['signs']?.length ?? 2,
      })),
      wrappingInputRule(/^\s*>\s$/u, nodes.blockquote),
      wrappingInputRule(/^\s*[-*+]\s$/u, nodes.bullet_list),
      wrappingInputRule(
        /^(?<start>\d{1,9})[.)]\s$/u,
        nodes.ordered_list,
        (match) => ({ start: Number(match.groups?.['start'] ?? 1) }),
        (match, node) =>
          node.childCount + Number(node.attrs['start']) === Number(match.groups?.['start']),
      ),
      textblockTypeInputRule(/^```$/u, nodes.code_block),
      new InputRule(/^\[(?<mark>[ Xx])\]\s$/u, (state, match, start, end) => {
        const $start = state.doc.resolve(start);
        const item = $start.node(-1);
        if (item.type !== nodes.list_item || $start.index(-1) !== 0) return null;
        return state.tr.delete(start, end).setNodeMarkup($start.before(-1), undefined, {
          ...item.attrs,
          checked: match.groups?.['mark'] !== ' ',
        });
      }),
    ],
  });

/** The words shown while nothing is written. */
const hint = (text: () => string): Plugin =>
  new Plugin({
    props: {
      decorations(state) {
        const { doc } = state;
        const first = doc.firstChild;
        const isBlank =
          doc.childCount === 1 &&
          first !== null &&
          first.type === nodes.paragraph &&
          first.childCount === 0;
        if (!isBlank || text() === '') return null;
        return DecorationSet.create(doc, [
          Decoration.node(0, first.nodeSize, { class: s['hint'] ?? '', 'data-hint': text() }),
        ]);
      },
    },
  });

/** A list item; a task has a box in front that can be pressed. */
function listItem(now: RichOptions['now']) {
  return (node: Node, view: EditorView, getPos: () => number | undefined): NodeView => {
    const dom = document.createElement('li');
    const isTask = node.attrs['checked'] !== null;
    if (!isTask)
      return {
        dom,
        contentDOM: dom,
        update: (next) => next.type === node.type && next.attrs['checked'] === null,
      };
    dom.className = s['task'] ?? '';
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.className = s['box'] ?? '';
    box.contentEditable = 'false';
    // The field is one stop for the Tab key, however many tasks it has: Ctrl + Enter checks by keyboard
    box.tabIndex = -1;
    const set = (to: Node): void => {
      box.checked = to.attrs['checked'] === true;
      box.disabled = now().isFixed;
      box.setAttribute('aria-label', now().done);
    };
    set(node);
    box.addEventListener('change', () => {
      const pos = getPos();
      const here = pos === undefined ? null : view.state.doc.nodeAt(pos);
      if (pos === undefined || here === null) return;
      view.dispatch(
        view.state.tr.setNodeMarkup(pos, undefined, { ...here.attrs, checked: box.checked }),
      );
    });
    const contentDOM = document.createElement('div');
    contentDOM.className = s['words'] ?? '';
    dom.append(box, contentDOM);
    return {
      dom,
      contentDOM,
      update(next) {
        if (next.type !== node.type || next.attrs['checked'] === null) return false;
        set(next);
        return true;
      },
      // The box is not text: what happens in it is not for the editor to read
      stopEvent: (event) => event.target === box,
      ignoreMutation: (mutation) => mutation.target === box,
    };
  };
}

const brk: Command = (state, dispatch) => {
  dispatch?.(state.tr.replaceSelectionWith(nodes.hard_break.create()).scrollIntoView());
  return true;
};

/** The editor in `host`. */
export function richView(host: HTMLElement, options: RichOptions): Rich {
  const { now } = options;
  let last = options.markdown;
  // What the app was told and has not given back yet. A framework that draws later than the keys
  // come gives an earlier one back when the text has already gone on: that is no text of the app
  const told: string[] = [];
  let waiting: string | undefined;
  const linkKey: Command = () => {
    options.onLink();
    return true;
  };
  const plugins = [
    rules(),
    keymap({
      'Mod-b': mark('strong'),
      'Mod-i': mark('em'),
      'Mod-e': mark('code'),
      'Mod-Shift-x': mark('strike'),
      'Mod-k': linkKey,
      'Mod-z': undo,
      'Shift-Mod-z': redo,
      'Mod-y': redo,
      Backspace: undoInputRule,
      Enter: splitListItem(nodes.list_item),
      'Shift-Enter': chainCommands(exitCode, brk),
      'Mod-Enter': check,
      // Tab is left alone: it leaves the field, as in every other field
      'Mod-]': sinkListItem(nodes.list_item),
      'Mod-[': liftListItem(nodes.list_item),
    }),
    keymap(baseKeymap),
    history(),
    hint(() => now().placeholder),
  ];
  const stateOf = (markdown: string): EditorState =>
    EditorState.create({ doc: read(markdown), plugins });
  const view: EditorView = new EditorView(host, {
    state: stateOf(options.markdown),
    editable: () => !now().isFixed,
    attributes: () => now().attributes,
    nodeViews: { list_item: listItem(now) },
    dispatchTransaction(tr) {
      const next = view.state.apply(tr);
      view.updateState(next);
      if (tr.docChanged) {
        const markdown = write(next.doc, read);
        if (markdown !== last) {
          last = markdown;
          told.push(markdown);
          if (told.length > TOLD) told.shift();
          options.onChange(markdown);
        }
      }
      options.onState(next);
    },
    handleDOMEvents: {
      compositionend() {
        if (waiting === undefined) return false;
        const markdown = waiting;
        waiting = undefined;
        // After the browser has put the composed text in
        setTimeout(() => load(markdown), 0);
        return false;
      },
    },
  });
  function load(markdown: string): void {
    const echo = told.indexOf(markdown);
    // The one that came back stays: some frameworks give it twice
    if (echo > 0) told.splice(0, echo);
    if (echo !== -1 || markdown === last) return;
    if (view.composing) {
      waiting = markdown;
      return;
    }
    last = markdown;
    told.length = 0;
    const state = stateOf(markdown);
    view.updateState(state);
    options.onState(state);
  }
  return {
    view,
    load,
    refresh() {
      view.setProps({});
    },
    run(command) {
      command(view.state, view.dispatch.bind(view), view);
      view.focus();
    },
    destroy() {
      view.destroy();
    },
  };
}

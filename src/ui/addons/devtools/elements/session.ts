/**
 * The Elements panel's half in the canvas: which element is chosen, what is said about it, and the
 * changes to it. Loaded when the panel is first shown.
 */
import type { StoryContext } from '../../../../shared/types';
import { find, nameOf, selectorOf } from '../../pinNotes/selector';
import type { ElementsAction, ElementsView } from '../shared';
import type { MatchedRule, MatchMedia } from './cascade';
import { createEdits, elementTarget, ruleTarget, type StyleTarget } from './edits';
import { followPage } from './follow';
import { createFrame } from './frame';
import { createLineEdits } from './lineEdits';
import { allRules, isOnPage, parentOf, rulesFor, variablesAt } from './styles';
import { treeOf } from './tree';

/** Changes of the page are told together, at most this often (ms). */
const INTERVAL = 50;

export type SessionOptions = {
  matchMedia: MatchMedia;
  send: (view: ElementsView) => void;
  sendHtml: (node: string, html: string) => void;
  /** The panel follows the pointer, or no longer does. */
  onPinned: () => void;
};

export type Session = {
  watch: (on: boolean) => void;
  /** Whether Inspect is on. */
  inspect: (on: boolean) => void;
  act: (action: ElementsAction) => void;
  rendered: (context: StoryContext) => void;
  leave: () => void;
  isPinned: () => boolean;
};

const px = (n: number): string => String(Math.round(n * 100) / 100);

/** What `el` is in, from the inside out. */
const wayTo = (el: Element | undefined): Element[] => {
  const parent = el === undefined ? undefined : parentOf(el);
  return parent === undefined ? [] : [parent, ...wayTo(parent)];
};

export function createSession({ matchMedia, send, sendHtml, onPinned }: SessionOptions): Session {
  let watched = false;
  let inspecting = false;
  let pinned = false;
  let story: { id: string; name: string } | undefined;
  /** The story went, and what comes in its place is not drawn yet. */
  let away = true;
  let selected: Element | undefined;
  /** Where it is, for when the story draws another in its place. */
  let place: string | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let last = '';
  const frame = createFrame();

  /** The names of nodes and rules in the messages. */
  const ids = new WeakMap<object, string>();
  const nodes = new Map<string, Node>();
  const targets = new Map<string, StyleTarget>();
  const turned = new Map<Node, boolean>();
  let count = 0;
  const idOf = (thing: object): string => {
    const id = ids.get(thing) ?? String((count += 1));
    ids.set(thing, id);
    return id;
  };

  const shown = (): string | undefined => (away ? undefined : story?.name);
  const edits = createEdits(shown);
  const lines = createLineEdits(edits);
  const everyRule = () => allRules(matchMedia);

  const targetId = ({ rule, el }: { rule?: MatchedRule | undefined; el: Element }): string => {
    const id = idOf(rule?.rule ?? el);
    if (!targets.has(id)) {
      const of = story?.name ?? '';
      targets.set(
        id,
        rule === undefined
          ? elementTarget(el, of, () => shown() === of)
          : ruleTarget(rule, everyRule, isOnPage),
      );
    }
    return id;
  };

  const chosen = (): ElementsView['selected'] => {
    if (selected === undefined) return undefined;
    const { width, height } = selected.getBoundingClientRect();
    return {
      node: idOf(selected),
      name: nameOf(selected),
      size: `${px(width)} × ${px(height)}`,
      rules: rulesFor(selected, {
        ruleId: targetId,
        editOf: (style, prop) => edits.of(style, prop)?.id,
        nameOf,
        matchMedia,
      }),
      variables: variablesAt(selected, matchMedia),
    };
  };

  const viewNow = (): ElementsView => {
    const tree =
      watched && !away
        ? treeOf({
            idOf: (node) => {
              const id = idOf(node);
              nodes.set(id, node);
              return id;
            },
            turned,
            way: new Set(wayTo(selected)),
          })
        : { nodes: [], expanded: [] };
    return {
      watched,
      pinned,
      ...tree,
      selected: watched && !away ? chosen() : undefined,
      edits: edits.views(),
    };
  };

  const update = (): void => {
    timer = undefined;
    edits.settle();
    if (!away && selected?.isConnected === false) {
      selected = place === undefined ? undefined : find(place);
      if (selected === undefined) pin(false);
    }
    frame.on(pinned && watched ? selected : undefined);
    const view = viewNow();
    const text = JSON.stringify(view);
    if (text === last) return;
    last = text;
    send(view);
  };
  const later = (): void => {
    timer ??= setTimeout(update, INTERVAL);
  };

  function pin(on: boolean): void {
    if (pinned === on) return;
    pinned = on;
    onPinned();
  }
  const choose = (el: Element | undefined): void => {
    selected = el;
    place = el === undefined ? undefined : selectorOf(el);
    later();
  };

  const isPointing = (): boolean => watched && inspecting && !pinned;

  const page = followPage({
    isPointing,
    over: (el) => {
      if (el !== selected) choose(el);
    },
    chosen: (el) => {
      choose(el);
      pin(true);
    },
    changed: () => {
      if (!away) later();
    },
  });
  /** Nothing to follow while the panel is closed, unless something has to stay changed. */
  const listenIfNeeded = (): void => {
    if (watched || edits.views().length > 0) page.start();
    else page.stop();
  };

  const elementOf = (id: string | undefined): Element | undefined => {
    const node = id === undefined ? undefined : nodes.get(id);
    // A line of text stands for what it is in
    const el = node instanceof Element ? node : node?.parentElement;
    return el?.isConnected === true ? el : undefined;
  };

  const act = (action: ElementsAction): void => {
    switch (action.type) {
      case 'select': {
        const el = elementOf(action.node);
        if (el === undefined) return;
        choose(el);
        pin(true);
        break;
      }
      case 'release': {
        pin(false);
        break;
      }
      case 'point': {
        frame.on(elementOf(action.node) ?? (pinned ? selected : undefined));
        return;
      }
      case 'expand': {
        const node = nodes.get(action.node);
        if (node === undefined) return;
        turned.set(node, action.open);
        // Closed over the chosen element: the reader is done with it
        if (!action.open && selected !== undefined && node !== selected && node.contains(selected))
          choose(node instanceof Element ? node : undefined);
        break;
      }
      case 'setStyle': {
        const target = targets.get(action.rule);
        if (target !== undefined) edits.setStyle(target, action.prop, action.value);
        pin(selected !== undefined);
        break;
      }
      case 'readHtml': {
        const el = elementOf(action.node);
        if (el === undefined) return;
        choose(el);
        sendHtml(action.node, edits.htmlOf(el));
        pin(true);
        break;
      }
      case 'setText':
      case 'setAttr': {
        const el = elementOf(action.node);
        const node = nodes.get(action.node);
        if (el === undefined || node === undefined) return;
        if (action.type === 'setText') lines.setText(el, node, action.text);
        else lines.setAttr(el, action);
        choose(el);
        pin(true);
        break;
      }
      case 'writeHtml': {
        const el = elementOf(action.node);
        if (el === undefined) return;
        const parent = parentOf(el);
        const now = edits.writeHtml(el, action.html);
        // Another element with another tag is still the one that is being written
        if (now !== undefined) {
          ids.set(now, action.node);
          nodes.set(action.node, now);
        }
        choose(now ?? parent);
        pin(true);
        break;
      }
      case 'undo': {
        edits.remove(action.edit);
        break;
      }
      case 'clear': {
        edits.clear();
        break;
      }
    }
    listenIfNeeded();
    later();
  };

  return {
    act,
    isPinned: () => watched && pinned,
    watch: (on) => {
      if (watched === on) return;
      watched = on;
      listenIfNeeded();
      onPinned();
      later();
    },
    inspect: (on) => {
      inspecting = on;
    },
    rendered: ({ id, title, name }) => {
      if (story?.id !== id) {
        selected = undefined;
        place = undefined;
        pin(false);
      }
      away = false;
      story = { id, name: `${title} / ${name}` };
      later();
    },
    leave: () => {
      edits.leave();
      away = true;
      clearTimeout(timer);
      timer = undefined;
      nodes.clear();
      targets.clear();
      turned.clear();
      frame.on(undefined);
    },
  };
}

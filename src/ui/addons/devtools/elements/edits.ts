/**
 * The changes tried out in the Elements panel. They are only on the page, never in the source. A story
 * that is drawn anew, or a style sheet that comes again after a save, gets them once more.
 */
import { find, nameOf, selectorOf } from '../../pinNotes/selector';
import type { Edit, HtmlEdit, StyleEdit } from '../shared';
import type { PlacedRule } from './cascade';
import { isValid, readValue, writeValue } from './declarations';
import { morphNodes, parseAt, type Undo } from './morph';

/** Something with declarations: a rule, or an element for its `style` attribute. */
export type StyleTarget = Pick<StyleEdit, 'where' | 'context' | 'source' | 'story'> & {
  /** Undefined while it is not on the page. */
  style: () => CSSStyleDeclaration | undefined;
  /** After a change was taken back. */
  tidy?: () => void;
};

type LiveStyle = { view: StyleEdit; target: StyleTarget };
type LiveHtml = {
  view: HtmlEdit;
  selector: string;
  /** The nodes as they are after the change, and what they are in. */
  nodes: ChildNode[];
  parent: ParentNode | null;
  undo: Undo[];
};
type Live = LiveStyle | LiveHtml;

const isHtml = (edit: Live): edit is LiveHtml => 'undo' in edit;
const isStyle = (edit: Live): edit is LiveStyle => 'target' in edit;

const takeBack = (edit: LiveHtml): void => {
  edit.undo.toReversed().forEach((step) => step());
  edit.undo = [];
  edit.nodes = [];
  edit.parent = null;
};

const writtenOut = (nodes: readonly ChildNode[]): string =>
  nodes.map((node) => (node instanceof Element ? node.outerHTML : (node.nodeValue ?? ''))).join('');

/** Writes `html` in place of `el`, and of what else this edit put beside it. */
function apply(edit: LiveHtml, el: Element, html: string): void {
  const old = edit.nodes.includes(el) ? edit.nodes : [el];
  const { parentNode } = el;
  const previousSibling = old[0]?.previousSibling ?? null;
  const nextSibling = old.at(-1)?.nextSibling ?? null;
  if (parentNode === null) return;
  edit.undo.push(...morphNodes(parentNode, old, parseAt(el, html), nextSibling));
  const siblings = [...parentNode.childNodes];
  const from = previousSibling === null ? 0 : siblings.indexOf(previousSibling) + 1;
  edit.nodes = siblings.slice(
    from,
    nextSibling === null ? undefined : siblings.indexOf(nextSibling),
  );
  edit.parent = parentNode;
}

/** `story`: the one on screen. */
export function createEdits(story: () => string | undefined) {
  let edits: Live[] = [];
  let count = 0;
  const nextId = (): string => `edit-${String((count += 1))}`;

  const isHere = (edit: Live): boolean =>
    edit.view.story === undefined || edit.view.story === story();
  const html = (): LiveHtml[] => edits.filter(isHtml).filter(isHere);

  /** Brings back what a new drawing of the story or a new style sheet took away. */
  const settle = (): void => {
    edits.filter(isHere).forEach((edit) => {
      if (!isHtml(edit)) {
        const style = edit.target.style();
        const { prop, before, after } = edit.view;
        if (style !== undefined && readValue(style, prop) === before)
          writeValue(style, prop, after);
        return;
      }
      const [first] = edit.nodes;
      const inPlace = first instanceof Element && first.isConnected ? first : undefined;
      // Next to where one was deleted there may be another just like it, which stays
      const isThere =
        edit.nodes.length === 0 ? edit.parent?.isConnected === true : inPlace !== undefined;
      const el = inPlace ?? (isThere ? undefined : find(edit.selector));
      if (el === undefined || el.outerHTML !== edit.view.before) return;
      if (el !== inPlace) edit.undo = [];
      apply(edit, el, edit.view.after);
    });
  };

  const remove = (id: string): void => {
    const edit = edits.find(({ view }) => view.id === id);
    if (edit === undefined) return;
    edits = edits.filter((other) => other !== edit);
    if (!isHtml(edit)) {
      const style = isHere(edit) ? edit.target.style() : undefined;
      if (style !== undefined) writeValue(style, edit.view.prop, edit.view.before);
      edit.target.tidy?.();
      return;
    }
    if (!isHere(edit)) return;
    // A later one can stand on this one: all go back, and those that still fit come again
    [...html(), edit]
      .toSorted((a, b) => b.view.id.localeCompare(a.view.id, undefined, { numeric: true }))
      .forEach(takeBack);
    settle();
    edits = edits.filter((other) => !isHtml(other) || !isHere(other) || other.parent !== null);
  };

  return {
    settle,
    remove,
    views: (): Edit[] => edits.map(({ view }) => view),
    /** The edit of `prop` in `style`. */
    of: (style: CSSStyleDeclaration, prop: string): StyleEdit | undefined =>
      edits
        .filter(isStyle)
        .find(({ target, view }) => view.prop === prop && target.style() === style)?.view,
    clear: (): void => {
      html().toReversed().forEach(takeBack);
      const rest = edits.filter(isStyle);
      rest.forEach(({ view }) => remove(view.id));
      edits = [];
    },
    /** Before the story goes: its framework gets the page as it made it. The edits wait for its return. */
    leave: (): void => {
      html().toReversed().forEach(takeBack);
    },
    setStyle: (target: StyleTarget, prop: string, value: string): void => {
      const style = target.style();
      if (style === undefined || !isValid(prop, value)) return;
      const known = edits
        .filter(isStyle)
        .find((edit) => edit.view.prop === prop && edit.target.style() === style);
      const before = known === undefined ? readValue(style, prop) : known.view.before;
      writeValue(style, prop, value);
      const after = readValue(style, prop);
      if (after === before || after === undefined) {
        if (known !== undefined) edits = edits.filter((edit) => edit !== known);
        target.tidy?.();
        return;
      }
      if (known !== undefined) {
        known.view = { ...known.view, after };
        return;
      }
      const { where, context, source, story: of } = target;
      edits.push({
        target,
        view: {
          kind: 'style',
          id: nextId(),
          where,
          context,
          source,
          prop,
          before,
          after,
          story: of,
        },
      });
    },
    /** What is there to write in: with what an earlier edit put beside `el`. */
    htmlOf: (el: Element): string => writtenOut(knownAt(el)?.nodes ?? [el]),
    /** Returns the element that stands there then. */
    writeHtml: (el: Element, text: string): Element | undefined =>
      change(el, (edit) => apply(edit, el, text)),
    /** A smaller change to `el`, which stays the element it is. */
    changeIn: (el: Element, write: () => Undo[]): void => {
      change(el, (edit) => {
        edit.undo.push(...write());
      });
    },
  };

  function knownAt(el: Element): LiveHtml | undefined {
    return html().find((edit) => edit.nodes.find((node) => node instanceof Element) === el);
  }

  function change(el: Element, write: (edit: LiveHtml) => void): Element | undefined {
    const at = story();
    if (at === undefined || el.parentNode === null) return el;
    const known = knownAt(el);
    const edit: LiveHtml = known ?? {
      view: {
        kind: 'html',
        id: nextId(),
        where: nameOf(el),
        before: el.outerHTML,
        after: '',
        story: at,
      },
      selector: selectorOf(el),
      nodes: [el],
      parent: el.parentNode,
      undo: [],
    };
    write(edit);
    edit.view = { ...edit.view, after: writtenOut(edit.nodes) };
    if (known === undefined) edits.push(edit);
    if (edit.view.after === edit.view.before) {
      takeBack(edit);
      edits = edits.filter((other) => other !== edit);
      return find(edit.selector);
    }
    return edit.nodes.find((node) => node instanceof Element);
  }
}

/** `rules` gives those on the page now: after a save the rule is another object with the same words. */
export function ruleTarget(
  placed: PlacedRule,
  all: () => PlacedRule[],
  isOnPage: (rule: CSSRule) => boolean,
): StyleTarget {
  const alike = (other: PlacedRule): boolean =>
    other.full === placed.full && other.context.join('\n') === placed.context.join('\n');
  const place = all()
    .filter(alike)
    .findIndex(({ rule }) => rule === placed.rule);
  let now: { rule: CSSRule; style: CSSStyleDeclaration } | undefined = placed;
  return {
    where: placed.selector,
    context: placed.context,
    source: placed.source,
    style: () => {
      if (now === undefined || !isOnPage(now.rule)) now = all().filter(alike)[place];
      return now?.style;
    },
  };
}

export function elementTarget(el: Element, story: string, isShown: () => boolean): StyleTarget {
  const selector = selectorOf(el);
  let now: Element | undefined = el;
  const hadStyle = el.hasAttribute('style');
  return {
    where: nameOf(el),
    context: [],
    source: 'style=""',
    story,
    style: () => {
      if (!isShown()) return undefined;
      if (now?.isConnected !== true) now = find(selector);
      return now instanceof HTMLElement || now instanceof SVGElement ? now.style : undefined;
    },
    tidy: () => {
      if (!hadStyle && now?.getAttribute('style') === '') now.removeAttribute('style');
    },
  };
}

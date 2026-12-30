/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** The HTML of the story as a tree. What is typed into a line is on the page at once. */
import { useEffect, useMemo, useRef, useState } from '#preact';
import { Tree, type TreeRow } from '#ui/jsx';

import { t } from '../../../common/i18n';
import type { ElementsAction, ElementsView, HtmlNode } from '../shared';
import { Line } from './htmlLine';
import { keyOf, partsOf } from './htmlParts';
import { type Writing, WritingContext } from './writing';

import s from './elements.module.css';

/** The tree asks for the same function each time, so that it leaves the lines alone. */
const line = (row: TreeRow<HtmlNode>) => <Line {...row} />;

const nodeAt = (target: EventTarget | null): string | undefined => {
  const row = target instanceof Element ? target.closest('[role="treeitem"]') : null;
  return row?.querySelector<HTMLElement>('[data-node]')?.dataset['node'];
};
const partAt = (target: EventTarget | null): string | undefined =>
  target instanceof Element
    ? target.closest<HTMLElement>('[data-part]')?.dataset['part']
    : undefined;
const isWriting = (target: EventTarget | null): boolean =>
  target instanceof Element && target.closest('[data-writing]') !== null;

const findNode = (nodes: readonly HtmlNode[], id: string): HtmlNode | undefined =>
  nodes
    .values()
    .map((node) => (node.id === id ? node : findNode(node.children ?? [], id)))
    .find((node) => node !== undefined);

/** The lines in the element whose HTML is written as a whole are in that text. */
const withoutInside = (nodes: readonly HtmlNode[], id: string): HtmlNode[] =>
  nodes.map(({ children, ...node }) => {
    if (children === undefined || node.id === id) return node;
    return { ...node, children: withoutInside(children, id) };
  });

const focusLine = (box: Element | null): void =>
  box?.querySelector<HTMLElement>('[role="treeitem"][aria-selected="true"]')?.focus();

export function HtmlTree({
  view,
  act,
  whole,
  closeWhole,
}: {
  view: ElementsView;
  act: (action: ElementsAction) => void;
  whole: Writing['whole'];
  closeWhole: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<Writing['at']>();
  const selected = view.selected?.node;
  useEffect(() => {
    box.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [selected]);
  const readWhole = (node: string): void => {
    setAt(undefined);
    act({ type: 'readHtml', node });
  };
  const writeIn = (node: string, wanted?: string): void => {
    const item = findNode(view.nodes, node);
    const parts = item === undefined ? [] : partsOf(item);
    const part = wanted === undefined ? parts[0] : parts.find((one) => keyOf(one) === wanted);
    if (part === undefined) readWhole(node);
    else setAt({ node, part });
  };
  const writing = useMemo(
    (): Writing => ({
      act,
      at,
      goTo: (next, focuses) => {
        setAt(next);
        if (next === undefined && focuses) focusLine(box.current);
      },
      whole,
      closeWhole: () => {
        closeWhole();
        focusLine(box.current);
      },
    }),
    [act, at, whole, closeWhole],
  );
  const items = useMemo(
    () => (whole === undefined ? view.nodes : withoutInside(view.nodes, whole.node)),
    [view.nodes, whole],
  );
  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events -- the tree inside has the role; this only hears what happens in it, the keys with onKeyDownCapture
    <div
      ref={box}
      class={s['tree']}
      // oxlint-disable-next-line jsx-a11y/mouse-events-have-key-events -- onFocusIn is below: in Preact, onFocus hears nothing of what is inside
      onMouseOver={(e) => act({ type: 'point', node: nodeAt(e.target) })}
      onFocusIn={(e) => act({ type: 'point', node: nodeAt(e.target) })}
      onMouseLeave={() => act({ type: 'point' })}
      // Before the tree hears it: a press in a field is not a choice
      onClickCapture={(e) => {
        if (isWriting(e.target)) e.stopPropagation();
      }}
      onClick={(e) => {
        const node = nodeAt(e.target);
        const part = partAt(e.target);
        if (node !== undefined && part !== undefined) writeIn(node, part);
      }}
      onDblClick={(e) => {
        const node = nodeAt(e.target);
        if (node !== undefined && !isWriting(e.target) && partAt(e.target) === undefined)
          readWhole(node);
      }}
      // Before the tree, too: it keeps Enter for choosing, which the chosen line has no use for
      onKeyDownCapture={(e) => {
        const node = nodeAt(e.target);
        if (node === undefined || isWriting(e.target)) return;
        if (e.key !== 'F2' && (e.key !== 'Enter' || node !== selected)) return;
        e.preventDefault();
        e.stopPropagation();
        writeIn(node);
      }}
    >
      <WritingContext.Provider value={writing}>
        <Tree
          label={t('HTML of the story')}
          items={items}
          expanded={view.expanded}
          onExpand={(expanded, node) =>
            act({ type: 'expand', node, open: expanded.includes(node) })
          }
          selected={selected}
          onSelect={(node) => act({ type: 'select', node })}
          letters={false}
        >
          {line}
        </Tree>
      </WritingContext.Provider>
    </div>
  );
}

/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** The HTML of the story as a tree, and the box to write in it. */
import { useEffect, useLayoutEffect, useRef, useState } from '#preact';
import { Button, TextArea, Tree, type TreeRow } from '#ui/jsx';

import { t } from '../../../client/i18n';
import type { ElementsAction, ElementsView, HtmlNode } from '../shared';

import s from './elements.module.css';

type Act = (action: ElementsAction) => void;

/** One line. The tree asks for the same function each time, so that it leaves the lines alone. */
const line = ({
  item: { id, tag, attrs, text, children },
  open,
  level,
  selected,
}: TreeRow<HtmlNode>) => (
  <span
    class={s['node']}
    data-node={id}
    data-selected={selected || undefined}
    style={{ '--level': level - 1 }}
  >
    {children === undefined ? (
      <span class={s['space']} />
    ) : (
      <span class={s['arrow']} data-open={open || undefined} />
    )}
    {tag === undefined ? (
      <span>{text}</span>
    ) : (
      <>
        <span class={s['tag']}>&lt;{tag}</span>
        {attrs.map(([name, value]) => (
          <span key={name}>
            {' '}
            <span class={s['attr']}>{name}</span>
            {value === '' ? null : (
              <>
                =<span class={s['value']}>"{value}"</span>
              </>
            )}
          </span>
        ))}
        <span class={s['tag']}>&gt;</span>
        {text}
        {children !== undefined && open ? null : (
          <span class={s['tag']}>
            {children === undefined ? '' : '…'}&lt;/{tag}&gt;
          </span>
        )}
      </>
    )}
  </span>
);

const nodeAt = (target: EventTarget | null): string | undefined => {
  const row = target instanceof Element ? target.closest('[role="treeitem"]') : null;
  return row?.querySelector<HTMLElement>('[data-node]')?.dataset['node'];
};

export function HtmlTree({
  view,
  act,
  edit,
}: {
  view: ElementsView;
  act: Act;
  edit: (node: string) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const selected = view.selected?.node;
  useEffect(() => {
    box.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [selected]);
  return (
    <div
      ref={box}
      class={s['tree']}
      // oxlint-disable-next-line jsx-a11y/mouse-events-have-key-events -- onFocusIn is below: in Preact, onFocus hears nothing of what is inside
      onMouseOver={(e) => act({ type: 'point', node: nodeAt(e.target) })}
      onFocusIn={(e) => act({ type: 'point', node: nodeAt(e.target) })}
      onMouseLeave={() => act({ type: 'point' })}
      onDblClick={(e) => {
        const node = nodeAt(e.target);
        if (node !== undefined) edit(node);
      }}
    >
      <Tree
        label={t('HTML of the story')}
        items={view.nodes}
        expanded={view.expanded}
        onExpand={(expanded, node) => act({ type: 'expand', node, open: expanded.includes(node) })}
        selected={selected}
        onSelect={(node) => act({ type: 'select', node })}
        letters={false}
      >
        {line}
      </Tree>
    </div>
  );
}

export function HtmlEditor({
  html,
  save,
  cancel,
}: {
  html: string;
  save: (html: string) => void;
  cancel: () => void;
}) {
  const [text, setText] = useState(html);
  const field = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => field.current?.focus(), []);
  return (
    <div class={s['editor']}>
      <TextArea
        ref={field}
        aria-label="HTML"
        code
        grows
        rows={4}
        value={text}
        spellcheck={false}
        onInput={(e) => setText(e.currentTarget.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            save(text);
          } else if (e.key === 'Escape') cancel();
          // The keys of the catalog do not fire while writing
          e.stopPropagation();
        }}
      />
      <div class={s['actions']}>
        <Button emphasis="strong" onClick={() => save(text)}>
          {t('Apply')}
        </Button>
        <Button onClick={cancel}>{t('Cancel')}</Button>
      </div>
    </div>
  );
}

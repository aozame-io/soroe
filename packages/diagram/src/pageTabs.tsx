/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { PencilIcon, PlusIcon, TrashIcon } from '#icons';
import { useEffect, useRef, useState } from '#jsx';
import { TextField, Tool, ToolButton } from '#soroe-ui';

import type { Editor } from './editor/editor';
import { valueOf, type FieldEvent, type KeyEvent } from './events';
import type { DiagramWords } from './words';

import s from './diagram.module.css';

export type PageTabsProps = { editor: Editor; words: DiagramWords; readOnly: boolean };

/** The pages of the drawing, below it. */
export function PageTabs({ editor, words, readOnly }: PageTabsProps) {
  const { pages } = editor.diagram();
  const now = editor.page();
  const [naming, setNaming] = useState(false);
  const tabsRef = useRef<HTMLSpanElement>(null);
  // Taking the field away blurs it, before the next drawing: then it is over already
  const isOpenRef = useRef(false);
  const name = (on: boolean): void => {
    isOpenRef.current = on;
    setNaming(on);
  };
  useEffect(() => {
    const field = tabsRef.current?.querySelector('input') ?? null;
    if (!naming || field === null || field === field.ownerDocument.activeElement) return;
    // Set here and not drawn: hono/jsx knows no `defaultValue`
    field.value = now.name;
    field.focus();
    field.select();
  }, [naming, now.name]);
  const named = (event: FieldEvent): void => {
    if (!isOpenRef.current) return;
    name(false);
    const typed = valueOf(event).trim();
    if (typed !== '' && typed !== now.name) editor.renamePage(now.id, typed);
  };
  return (
    <nav className={s['pages']} aria-label={words.pages}>
      <span ref={tabsRef} className={s['tabs']}>
        {pages.map((page) =>
          naming && page.id === now.id ? (
            <TextField
              key={page.id}
              className={s['page-name']}
              aria-label={words.renamePage}
              onBlur={named}
              onKeyDown={(event: KeyEvent) => {
                if (event.key === 'Enter') named(event);
                if (event.key === 'Escape') name(false);
              }}
            />
          ) : (
            <Tool
              key={page.id}
              className={s['page']}
              active={page.id === now.id}
              aria-current={page.id === now.id ? 'page' : undefined}
              onClick={(event: { detail: number }) => {
                if (page.id !== now.id) editor.showPage(page.id);
                // The second press of a double click
                else if (event.detail === 2 && !readOnly) name(true);
              }}
            >
              {page.name}
            </Tool>
          ),
        )}
      </span>
      {readOnly ? null : (
        <>
          <ToolButton
            icon={<PlusIcon />}
            label={words.addPage}
            onClick={() => editor.addPage(words.pageName(pages.length + 1))}
          />
          <ToolButton
            icon={<PencilIcon />}
            label={words.renamePage}
            onClick={() => {
              name(true);
            }}
          />
          <ToolButton
            icon={<TrashIcon />}
            label={words.removePage}
            disabled={pages.length < 2}
            onClick={() => editor.removePage(now.id)}
          />
        </>
      )}
    </nav>
  );
}

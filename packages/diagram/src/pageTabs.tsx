/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { PencilIcon, PlusIcon, TrashIcon } from '#icons';
import { useEffect, useRef, useState } from '#jsx';
import { ToolButton } from '#soroe-ui';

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
  const fieldRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (naming) fieldRef.current?.select();
  }, [naming]);
  const named = (event: FieldEvent): void => {
    if (!naming) return;
    setNaming(false);
    const name = valueOf(event).trim();
    if (name !== '' && name !== now.name) editor.renamePage(now.id, name);
  };
  return (
    <nav className={s['pages']} aria-label={words.pages}>
      <span className={s['tabs']}>
        {pages.map((page) =>
          naming && page.id === now.id ? (
            <input
              key={page.id}
              ref={fieldRef}
              className={s['page-name']}
              aria-label={words.renamePage}
              defaultValue={page.name}
              onBlur={named}
              onKeyDown={(event: KeyEvent) => {
                if (event.key === 'Enter') named(event);
                if (event.key === 'Escape') setNaming(false);
              }}
            />
          ) : (
            <button
              key={page.id}
              type="button"
              className={s['page']}
              aria-current={page.id === now.id ? 'page' : undefined}
              onClick={(event: { detail: number }) => {
                if (page.id !== now.id) editor.showPage(page.id);
                // The second press of a double click
                else if (event.detail === 2 && !readOnly) setNaming(true);
              }}
            >
              {page.name}
            </button>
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
              setNaming(true);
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

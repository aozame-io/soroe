/** @jsxImportSource #jsx */
import { DragArea, DragHandle, dragItem, dragList, dropPlace, moveInTree } from '@soroe/ui/preact';

import { useState } from '#jsx';

import s from './drag.module.css';

export type Page = { id: string; title: string; children: readonly Page[] };

function Pages({ id, title, pages }: { id: string; title: string; pages: readonly Page[] }) {
  return (
    <ul className={s['branch']} {...dragList(id, title)}>
      {pages.map((page) => (
        <li key={page.id} {...dragItem(page.id)}>
          <div className={s['page']} {...dropPlace(page.id, page.title)}>
            <DragHandle title={page.title} />
            {page.title}
          </div>
          {page.children.length > 0 ? (
            <Pages id={page.id} title={page.title} pages={page.children} />
          ) : null}
        </li>
      ))}
    </ul>
  );
}

/** Between two pages, or onto one, which then holds it. Never into itself. */
export function FolderTree({ pages: first }: { pages: readonly Page[] }) {
  const [pages, setPages] = useState(first);
  return (
    <DragArea
      onMove={(move) => setPages(moveInTree(pages, move))}
      onDrop={(drop) => setPages(moveInTree(pages, drop))}
    >
      <Pages id="top" title="All pages" pages={pages} />
    </DragArea>
  );
}

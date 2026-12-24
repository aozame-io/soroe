/** @jsxImportSource #jsx */
import { DragArea, DragHandle, dragItem, dragList, moveItems } from '@soroe/ui/preact';

import { useState } from '#jsx';

import s from './drag.module.css';

export type Song = { id: string; title: string };

/** One list in the order of the user. */
export function Playlist({ songs: first }: { songs: readonly Song[] }) {
  const [songs, setSongs] = useState(first);
  return (
    <DragArea onMove={(move) => setSongs(moveItems(songs, move))}>
      <ul className={s['list']} {...dragList('songs', 'Songs')}>
        {songs.map(({ id, title }) => (
          <li key={id} className={s['card']} {...dragItem(id)}>
            <DragHandle title={title} />
            {title}
          </li>
        ))}
      </ul>
    </DragArea>
  );
}

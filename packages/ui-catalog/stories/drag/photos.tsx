/** @jsxImportSource #jsx */
import { DragArea, dragItem, dragList, dropPlace, moveItems } from '@soroe/ui/preact';

import { useState } from '#jsx';

import s from './drag.module.css';

export type Photo = { id: string; title: string; hue: number; locked?: boolean };

/** A grid without handles. A press selects, and the selected ones go together. */
export function Photos({ photos: first }: { photos: readonly Photo[] }) {
  const [photos, setPhotos] = useState(first);
  const [selected, setSelected] = useState<string[]>([]);
  const toggle = (id: string): void =>
    setSelected(selected.includes(id) ? selected.filter((one) => one !== id) : [...selected, id]);
  return (
    <DragArea
      selected={selected}
      onMove={(move) => setPhotos(moveItems(photos, move))}
      onDrop={({ ids }) => {
        setPhotos(photos.filter(({ id }) => !ids.includes(id)));
        setSelected([]);
      }}
      canDrop={(ids, to) =>
        to !== 'bin' || !photos.some((p) => p.locked === true && ids.includes(p.id))
      }
    >
      <div
        className={s['photos']}
        role="group"
        aria-label="Photos"
        {...dragList('photos', 'Photos')}
      >
        {photos.map(({ id, title, hue, locked }) => (
          <button
            key={id}
            type="button"
            className={s['photo']}
            style={{
              background: `light-dark(oklch(85% 0.09 ${String(hue)}), oklch(38% 0.09 ${String(hue)}))`,
            }}
            aria-pressed={selected.includes(id) ? 'true' : 'false'}
            onClick={() => toggle(id)}
            {...dragItem(id, { title })}
          >
            {title}
            {locked === true ? ' ★' : ''}
          </button>
        ))}
      </div>
      <div className={s['bin']} {...dropPlace('bin', 'Bin')}>
        Bin
      </div>
    </DragArea>
  );
}

/** @jsxImportSource #jsx */
import { DragArea, DragHandle, dragItem, dropPlace, type DragDrop } from '@soroe/ui/preact';

import { useState } from '#jsx';

import s from './drag.module.css';

export type Shape = { id: string; title: string; x: number; y: number };
/** As far as an arrow key pushes a shape. */
const GRID = 10;
const onGrid = (value: number): number => Math.max(0, Math.round(value / GRID) * GRID);

/** Shapes come from a palette and go anywhere on the canvas, here on the lines of a grid. */
export function Canvas({
  kinds,
  shapes: first,
}: {
  kinds: readonly string[];
  shapes: readonly Shape[];
}) {
  const [shapes, setShapes] = useState(first);
  const onDrop = ({ ids: [id = ''], at }: DragDrop): void => {
    const place = { x: onGrid(at.x), y: onGrid(at.y) };
    if (kinds.includes(id))
      setShapes((all) => [...all, { id: `${id} ${String(all.length + 1)}`, title: id, ...place }]);
    else setShapes((all) => all.map((shape) => (shape.id === id ? { ...shape, ...place } : shape)));
  };
  return (
    <DragArea onDrop={onDrop} className={s['studio']}>
      <ul className={s['list']} aria-label="Shapes">
        {kinds.map((kind) => (
          <li key={kind} className={s['card']} {...dragItem(kind)}>
            <DragHandle title={kind} />
            {kind}
          </li>
        ))}
      </ul>
      <div className={s['canvas']} {...dropPlace('canvas', 'Canvas')}>
        {shapes.map(({ id, title, x, y }) => (
          <div
            key={id}
            className={s['shape']}
            style={{ left: `${String(x)}px`, top: `${String(y)}px` }}
            {...dragItem(id)}
          >
            <DragHandle title={id} />
            {title}
          </div>
        ))}
      </div>
    </DragArea>
  );
}

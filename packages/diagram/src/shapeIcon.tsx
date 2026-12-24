/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { formNameOf, iconParams, sizeOf } from './editor/newShapes';
import { formOf } from './shapes/forms';
import { mapped, pathText, type Path } from './shapes/path';

import s from './palette.module.css';

const [WIDE, HIGH] = [30, 22];

/** A shape as a small picture of itself, in the color of the text around it. */
export function ShapeIcon({ shape }: { shape: string }) {
  const { width, height } = sizeOf(shape);
  const scale = Math.min(WIDE / width, HIGH / height);
  const form = formOf(formNameOf(shape));
  const small = (path: Path): string =>
    pathText(mapped(path, ({ x, y }) => ({ x: x * scale, y: y * scale })));
  const params = iconParams(shape);
  const box = `-1 -1 ${String(width * scale + 2)} ${String(height * scale + 2)}`;
  return (
    <svg className={s['icon']} viewBox={box} aria-hidden="true">
      {shape === 'person' ? null : <path d={small(form.outline(width, height, params))} />}
      {(form.on?.(width, height, params) ?? [])
        .map((part) => small(part.path))
        .map((d) => (
          <path key={d} d={d} />
        ))}
    </svg>
  );
}

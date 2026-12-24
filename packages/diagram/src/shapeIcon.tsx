/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { formNameOf, iconParams, isRounded, sizeOf } from './editor/newShapes';
import { UML_CLASS } from './editor/templates';
import { ink } from './shapes/form';
import { BARE, formOf, radiusOf, rounded } from './shapes/forms';
import { mapped, open, pathText, type Path } from './shapes/path';

import s from './palette.module.css';

const [WIDE, HIGH] = [30, 22];
/** The rows of a class, which are things of their own on the page. */
const ROWS = [ink(open([0, 22], [120, 22])), ink(open([0, 50], [120, 50]))];

/** A shape as a small picture of itself, in the color of the text around it. */
export function ShapeIcon({ shape }: { shape: string }) {
  const { width, height } = sizeOf(shape);
  const scale = Math.min(WIDE / width, HIGH / height);
  const form = formOf(formNameOf(shape));
  const small = (path: Path): string =>
    pathText(mapped(path, ({ x, y }) => ({ x: x * scale, y: y * scale })));
  const params = iconParams(shape);
  const outline = form.outline(width, height, params);
  const box = `-1 -1 ${String(width * scale + 2)} ${String(height * scale + 2)}`;
  const parts = shape === UML_CLASS ? ROWS : (form.on?.(width, height, params) ?? []);
  return (
    <svg className={s['icon']} viewBox={box} aria-hidden="true">
      {BARE.has(shape) ? null : (
        <path
          d={small(
            isRounded(shape) ? rounded(outline, radiusOf(width, height, { arcSize: 30 })) : outline,
          )}
        />
      )}
      {parts
        .map((part) => ({ d: small(part.path), covers: part.as === 'paper' }))
        .map(({ d, covers }) => (
          <path key={d} d={d} className={covers ? s['covers'] : undefined} />
        ))}
    </svg>
  );
}

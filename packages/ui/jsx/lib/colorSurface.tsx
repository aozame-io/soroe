/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { createContext, useContext, useEffect, useRef, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { hexOf } from './color';
import { holdFace, stepFor } from './colorDrag';
import { colorAt, faceOf, isOnRing, pointOf, type Point, type Shape } from './colorShapes';
import type { Hsva } from './colorSpaces';
import { useColor, type OwnColor } from './colorState';
import { useLocale, useWords } from './context';
import { inputOf, type FieldEvent, type FieldKeyEvent } from './input';

import s from './colorSurface.module.css';

export type ColorShapeProps = OwnColor & {
  /** Its name for screen readers, in place of the names of what it changes: `Hue`, `Saturation`. */
  label?: string;
  /** For the digits that screen readers hear: `ar-EG`. */
  locale?: string;
};

type Part = 'h' | 's' | 'v';
const MAX = { h: 360, s: 100, v: 100 };
/** What left and right change on each shape, then what up and down change. */
const PARTS: Record<Shape, readonly Part[]> = {
  plane: ['s', 'v'],
  disc: ['h', 's'],
  triangle: ['s', 'v'],
  ring: ['h'],
};
const InsideWheel = /* @__PURE__ */ createContext(false);
const percent = (n: number): string => `${(n * 100).toFixed(2)}%`;

function Surface({ shape, label, locale: own, ...given }: ColorShapeProps & { shape: Shape }) {
  const { color, set } = useColor(given);
  const locale = useLocale(own);
  const words = useWords();
  const isInside = useContext(InsideWheel);
  const faceRef = useRef<HTMLSpanElement>(null);
  // The listeners stay; they read what is drawn last
  const nowRef = useRef<{ color: Hsva; set: (next: Hsva) => void }>(undefined);
  useEffect(() => {
    nowRef.current = { color, set };
  });
  useEffect(() => {
    const tell = (point: Point): void => {
      const now = nowRef.current;
      if (now !== undefined) now.set({ ...now.color, ...colorAt(shape, point, now.color) });
    };
    return faceRef.current === null
      ? undefined
      : holdFace(faceRef.current, tell, shape === 'ring' ? isOnRing : undefined);
  }, [shape]);
  const names = { h: words.hue, s: words.saturation, v: words.brightness };
  const said = (part: Part): string =>
    new Intl.NumberFormat(
      locale,
      part === 'h'
        ? { style: 'unit', unit: 'degree', unitDisplay: 'narrow' }
        : { style: 'unit', unit: 'percent' },
    ).format(Math.round(color[part]));
  const parts = PARTS[shape];
  const move = (part: Part, to: number): void => {
    // The hue goes around; the others stop at their ends
    const next = part === 'h' ? (to + 360) % 360 : Math.min(Math.max(to, 0), 100);
    set({ ...color, [part]: next });
  };
  const at = pointOf(shape, color);
  const place = { left: percent(at.x), top: percent(at.y) };
  const shown = shape === 'ring' ? hexOf({ h: color.h, s: 100, v: 100 }) : hexOf(color);
  return (
    <span
      className={cx(s['area'], s[`is-${shape}`], isInside && s['is-inside'])}
      dir="ltr"
      role={parts.length > 1 ? 'group' : undefined}
      aria-label={parts.length > 1 ? label : undefined}
    >
      <span ref={faceRef} className={s['face']} style={{ background: faceOf(shape, color) }} />
      {parts.map((part, i) => {
        const other = parts[1 - i];
        const more = other === undefined ? '' : `, ${names[other]} ${said(other)}`;
        return [
          <input
            key={part}
            className={s['axis']}
            type="range"
            max={MAX[part]}
            tabIndex={i === 0 ? 0 : -1}
            value={Math.round(color[part])}
            aria-label={parts.length === 1 ? (label ?? names[part]) : names[part]}
            aria-valuetext={said(part) + more}
            onInput={(e: FieldEvent) => move(part, Number(inputOf(e)?.value))}
            onKeyDown={(e: FieldKeyEvent & { shiftKey: boolean }) => {
              const step = stepFor(e.key, e.shiftKey);
              const moved = step === undefined ? undefined : (parts[step.axis] ?? parts[0]);
              if (step === undefined || moved === undefined) return;
              // Not the slider's own step, which takes every arrow for its one value
              e.preventDefault();
              move(moved, Math.round(color[moved]) + step.by);
            }}
          />,
          <span
            key={`${part}-at`}
            className={i === 0 ? s['thumb'] : s['halo']}
            style={i === 0 ? { ...place, background: shown } : place}
          />,
        ];
      })}
    </span>
  );
}

/**
 * A square to choose the saturation (across) and the brightness (up) of a hue in. With the keys:
 * left and right, up and down; with Shift ten steps at once. Put a hue beside it: a `ColorSlider`
 * or a `ColorWheel` around it.
 */
export function ColorPlane(props: ColorShapeProps) {
  return <Surface {...props} shape="plane" />;
}

/**
 * A disc with the hues around it and white in the middle: the hue and the saturation in one place.
 * Left and right go around, up and down go out and in. Put a `ColorSlider` of the brightness beside it.
 */
export function ColorDisc(props: ColorShapeProps) {
  return <Surface {...props} shape="disc" />;
}

/**
 * A triangle with all of the hue at the top, white and black below. Left and right change the
 * saturation, up and down the brightness. Made to go into a `ColorWheel`.
 */
export function ColorTriangle(props: ColorShapeProps) {
  return <Surface {...props} shape="triangle" />;
}

export type ColorWheelProps = ColorShapeProps & {
  /** What goes into the middle: a `ColorPlane`, a `ColorTriangle`, a `ColorSample`. */
  children?: ReactNode;
};

/** The hues in a ring. The arrow keys go around it. */
export function ColorWheel({ children, ...props }: ColorWheelProps) {
  return (
    <span className={s['wheel']}>
      <Surface {...props} shape="ring" />
      <span className={s['hole']}>
        <InsideWheel.Provider value>{children}</InsideWheel.Provider>
      </span>
    </span>
  );
}

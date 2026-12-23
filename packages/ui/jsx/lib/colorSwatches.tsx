/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { CheckIcon } from '#icons';

import { ariaBool } from '../aria';
import { Icon } from '../icon';
import { inkOn, parseCode } from './colorSpaces';
import { useColor, type OwnColor } from './colorState';
import type { FieldKeyEvent } from './input';

import s from './colorSwatches.module.css';

export type ColorSwatch = { value: string; title: string };
export type ColorSwatchesProps = OwnColor & {
  /** What the colors are for, or what they are: `Label color`, `Brand colors`. */
  label: string;
  /** The colors, each with a name that is said and shown on hover: `{ value: '#0f7b4d', title: 'Green' }`. */
  swatches: readonly ColorSwatch[];
};

const NEXT: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/**
 * A few colors to take with one press: for a label, a calendar, the colors of a brand. The one that
 * is chosen has a check mark. The Tab key comes to it once, the arrow keys go through the colors.
 * Alone, it is the whole picker; in a `ColorGroup` the other parts go on from the color taken.
 */
export function ColorSwatches({ label, swatches, ...given }: ColorSwatchesProps) {
  const { code, setCode } = useColor(given);
  const chosen = swatches.findIndex((swatch) => parseCode(swatch.value) === code);
  const onKey = (e: FieldKeyEvent, i: number): void => {
    const step = NEXT[e.key];
    const own = e.currentTarget instanceof HTMLElement ? e.currentTarget : undefined;
    if (step === undefined || own === undefined) return;
    // Not also a scroll of the page
    e.preventDefault();
    const turned = getComputedStyle(own).direction === 'rtl' && e.key.endsWith('t') ? -step : step;
    const next = (i + turned + swatches.length) % swatches.length;
    const to = own.parentElement?.children[next];
    // At once: an effect would come after the next key
    if (to instanceof HTMLElement) to.focus();
    setCode(swatches[next]?.value ?? code);
  };
  return (
    <span className={s['swatches']} role="radiogroup" aria-label={label}>
      {swatches.map((swatch, i) => (
        <button
          key={swatch.value}
          className={s['swatch']}
          type="button"
          role="radio"
          title={swatch.title}
          aria-label={swatch.title}
          aria-checked={ariaBool(i === chosen)}
          tabIndex={i === Math.max(chosen, 0) ? 0 : -1}
          onClick={() => setCode(swatch.value)}
          onKeyDown={(e: FieldKeyEvent) => onKey(e, i)}
        >
          <span
            className={s['color']}
            style={{ background: swatch.value, color: inkOn(swatch.value) }}
          >
            {i === chosen ? <Icon name={CheckIcon} size="s" /> : null}
          </span>
        </button>
      ))}
    </span>
  );
}

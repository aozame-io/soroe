/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ReactNode } from '#jsx';

import { lookOf, type LookProps } from '../look';
import { hexOf } from './color';
import { codeOf, codeOfHsva, hsvaOf, rgbOf, type Hsva } from './colorSpaces';
import { ColorContext, useColor, useColorState, type OwnColor } from './colorState';
import { useLocale, useWords } from './context';
import { FormValue } from './formValue';
import { inputOf, type FieldEvent } from './input';

import s from './colorParts.module.css';

export type ColorGroupProps = Omit<LookProps, 'size' | 'accent'> & {
  /** What the color is for, for screen readers. */
  label: string;
  /** As `#5b5bd6`. With `alpha` also `#5b5bd680`, where the last two digits say how much shows. */
  value: string;
  onChange: (value: string) => void;
  /** Lets the color be see-through. Put a `ColorSlider channel="alpha"` in for it. */
  alpha?: boolean;
  /** Its name in a form that is sent. */
  name?: string;
  /** The parts, in any order and with any layout between them. */
  children: ReactNode;
};

/**
 * A color picker out of the parts you put in: `ColorWheel`, `ColorPlane`, `ColorDisc`,
 * `ColorTriangle`, `ColorSlider`, `ColorSwatches`, `ColorInput`, `ColorSample`, `ColorEyeDropper`.
 * All of them show the one color of the group, and each of them changes it for the others.
 */
export function ColorGroup({
  label,
  value,
  onChange,
  alpha = false,
  name,
  children,
  ...look
}: ColorGroupProps) {
  const state = useColorState(value, onChange, alpha);
  return (
    <div {...lookOf(s['group'], look)} role="group" aria-label={label}>
      <FormValue name={name} value={state.code} />
      <ColorContext.Provider value={state}>{children}</ColorContext.Provider>
    </div>
  );
}

export type ColorChannel = 'hue' | 'saturation' | 'brightness' | 'alpha' | 'red' | 'green' | 'blue';
export type ColorSliderProps = OwnColor & {
  /** What it changes. */
  channel?: ColorChannel;
  /** Its name for screen readers, in place of the name of the channel. */
  label?: string;
  /** For the digits that screen readers hear: `ar-EG`. */
  locale?: string;
};

const RGB = { red: 0, green: 1, blue: 2 } as const;
const HSV = { hue: 'h', saturation: 's', brightness: 'v' } as const;
const SIXTHS = [0, 1, 2, 3, 4, 5, 6];

/** The channel of a color from 0 to 1, and the color with the channel at a place from 0 to 1. */
function read(color: Hsva, channel: ColorChannel): number {
  if (channel === 'alpha') return color.a;
  if (channel === 'hue') return color.h / 360;
  if (channel === 'saturation' || channel === 'brightness') return color[HSV[channel]] / 100;
  return rgbOf(hexOf(color))[RGB[channel]] / 255;
}
function write(color: Hsva, channel: ColorChannel, at: number): Hsva {
  if (channel === 'alpha') return { ...color, a: at };
  if (channel === 'hue') return { ...color, h: at * 360 };
  if (channel === 'saturation' || channel === 'brightness') {
    return { ...color, [HSV[channel]]: at * 100 };
  }
  const rgb = rgbOf(hexOf(color)).map((part, i) => (i === RGB[channel] ? at * 255 : part));
  const next = hsvaOf(codeOf([rgb[0] ?? 0, rgb[1] ?? 0, rgb[2] ?? 0]));
  // Without a color in it there is no hue to read: the one from before stays
  return { ...next, h: next.s === 0 ? color.h : next.h, a: color.a };
}

/**
 * One value of a color as a line: the hue, the saturation, the brightness, how much of it shows
 * (`alpha`), or its red, green or blue. The line shows the colors that it leads to.
 */
export function ColorSlider({ channel = 'hue', label, locale: own, ...given }: ColorSliderProps) {
  const { color, set } = useColor(given);
  const locale = useLocale(own);
  const words = useWords();
  const names = { ...words, alpha: words.opacity };
  const max = channel === 'hue' ? 360 : channel in RGB ? 255 : 100;
  const now = Math.round(read(color, channel) * max);
  const along = SIXTHS.map((sixth) => {
    const there = write(
      channel === 'hue' ? { h: 0, s: 100, v: 100, a: 1 } : color,
      channel,
      sixth / 6,
    );
    return channel === 'alpha' ? codeOfHsva(there) : hexOf(there);
  });
  const said =
    channel in RGB
      ? now.toLocaleString(locale)
      : new Intl.NumberFormat(
          locale,
          channel === 'hue'
            ? { style: 'unit', unit: 'degree', unitDisplay: 'narrow' }
            : { style: 'unit', unit: 'percent' },
        ).format(now);
  return (
    <span className={s['rail']}>
      <span className={s['track']}>
        <span
          className={s['colors']}
          style={{ background: `linear-gradient(to right, ${along.join(', ')})` }}
        />
      </span>
      <input
        className={s['slider']}
        type="range"
        max={max}
        value={now}
        aria-label={label ?? names[channel]}
        aria-valuetext={said}
        onInput={(e: FieldEvent) => set(write(color, channel, Number(inputOf(e)?.value) / max))}
      />
    </span>
  );
}

export type ColorSampleProps = OwnColor & {
  /** Says what the sample shows, in place of the code of the color: `New color`. */
  label?: string;
  /** A color to show beside it, to compare with: the one from before. */
  before?: string;
};

/** The color itself, as a patch. A see-through color shows a pattern behind it. */
export function ColorSample({ label, before, ...given }: ColorSampleProps) {
  const { code } = useColor(given);
  return (
    <span className={s['sample']} role="img" aria-label={label ?? code}>
      {before === undefined ? null : <span className={s['patch']} style={{ background: before }} />}
      <span className={s['patch']} style={{ background: code }} />
    </span>
  );
}

/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { CheckIcon, CloseIcon } from '#icons';
import { useContext, useState } from '#jsx';

import { Select } from '../field';
import { Icon } from '../icon';
import { colorHarmony, colorScale, HARMONIES, type ColorHarmonyKind } from './colorPalette';
import { contrastOf, inkOn, parseCode } from './colorSpaces';
import { ColorContext, useColor, type OwnColor } from './colorState';
import { useLocale, useWords } from './context';
import type { FieldEvent } from './input';

import s from './colorPaletteParts.module.css';

type ChipsProps = OwnColor & {
  label: string;
  colors: readonly string[];
  /** Written on the colors: the number of a step. */
  isNumbered?: boolean;
};

/** Colors with their codes. They are buttons where a press has somewhere to go. */
function Chips({ label, colors, isNumbered = false, ...given }: ChipsProps) {
  const isInGroup = useContext(ColorContext) !== undefined;
  const { code, setCode } = useColor(given);
  const isPressable = isInGroup || given.onChange !== undefined;
  const now = code.slice(0, 7);
  return (
    <ul className={s['chips']} aria-label={label}>
      {colors.map((color, i) => {
        const inside = (
          <>
            <span className={s['fill']} style={{ background: color, color: inkOn(color) }}>
              {isNumbered ? i + 1 : null}
            </span>
            <span className={s['code']}>{color}</span>
          </>
        );
        return (
          // The colors have no other name than their place
          // eslint-disable-next-line react/no-array-index-key
          <li key={i} className={s['item']}>
            {isPressable ? (
              <button
                className={s['chip']}
                type="button"
                aria-current={color === now ? 'true' : undefined}
                onClick={() => setCode(color)}
              >
                {inside}
              </button>
            ) : (
              <span className={s['chip']} aria-current={color === now ? 'true' : undefined}>
                {inside}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export type ColorScaleProps = OwnColor & {
  /** What the steps are: `Shades of the accent color`. */
  label: string;
  /** How many steps, with the color itself as one of them. */
  steps?: number;
};

/**
 * The lighter and darker steps of a color, from the lightest to the darkest, each with its code:
 * the colors a theme needs around one color. The color itself is one of the steps and is marked.
 * In a `ColorGroup`, or with `onChange`, a press on a step takes that color.
 */
export function ColorScale({ label, steps = 11, ...given }: ColorScaleProps) {
  const { code } = useColor(given);
  return <Chips {...given} label={label} colors={colorScale(code, steps)} isNumbered />;
}

export type ColorHarmonyProps = OwnColor & {
  /** The name of the colors for screen readers, in place of the name of the kind. */
  label?: string;
  /** Where on the wheel of hues the other colors lie: `complementary` is the one across. */
  kind?: ColorHarmonyKind;
  /** More than one shows a list to choose the kind from: `['complementary', 'triadic']`. */
  kinds?: readonly ColorHarmonyKind[];
};

const ONE: readonly ColorHarmonyKind[] = [];

/**
 * The colors that go with a color: the one across the wheel of hues, its neighbors, or the ones a
 * third or a quarter of the way around. The color itself comes first.
 * In a `ColorGroup`, or with `onChange`, a press on one of them takes that color.
 */
export function ColorHarmony({
  label,
  kind = 'complementary',
  kinds = ONE,
  ...given
}: ColorHarmonyProps) {
  const { code } = useColor(given);
  const words = useWords().palette;
  const [picked, setPicked] = useState<ColorHarmonyKind | undefined>(undefined);
  // A list without the kind shows its first one as chosen: the colors have to be of the same
  const first = kinds.includes(kind) ? kind : (kinds[0] ?? kind);
  const shown = picked !== undefined && kinds.includes(picked) ? picked : first;
  return (
    <span className={s['harmony']}>
      {kinds.length < 2 ? null : (
        <Select
          aria-label={words.harmony}
          onChange={(e: FieldEvent) => {
            const el = e.currentTarget;
            setPicked(HARMONIES.find((one) => el instanceof HTMLSelectElement && one === el.value));
          }}
        >
          {kinds.map((one) => (
            <option key={one} value={one} selected={one === shown}>
              {words[one]}
            </option>
          ))}
        </Select>
      )}
      <Chips {...given} label={label ?? words[shown]} colors={colorHarmony(code, shown)} />
    </span>
  );
}

export type ColorContrastProps = {
  /** Only for a part outside of a `ColorGroup`: the color of the text, as `#5b5bd6`. */
  value?: string;
  /** The color behind the text: `#ffffff`. */
  against: string;
  /** The color is the one behind, and `against` is the color of the text. */
  behind?: boolean;
  /** Its name for screen readers, in place of `Contrast`. */
  label?: string;
  /** The text of the sample. */
  sample?: string;
  /** For the digits of the number: `ar-EG`. */
  locale?: string;
};

/** What the contrast has to reach: for AA and for AAA of WCAG 2.2 (1.4.3, 1.4.6, 1.4.11). */
const NEEDS = [
  ['text', 4.5, 7],
  ['largeText', 3, 4.5],
  ['graphics', 3, undefined],
] as const;

/**
 * Whether text in a color can be read on another: the contrast between the two as WCAG counts it
 * (`4.5:1`), and what it is enough for. Large text is 24px and up, or 18.66px and up in bold. The
 * number is cut, not rounded, so that `4.5` is never shown for less.
 */
export function ColorContrast({
  against,
  behind = false,
  label,
  sample = 'Aa',
  locale: own,
  value,
}: ColorContrastProps) {
  const { code } = useColor(value === undefined ? {} : { value });
  const words = useWords().palette;
  const locale = useLocale(own);
  const other = parseCode(against) ?? '#000000';
  const [text, background] = behind ? [other, code.slice(0, 7)] : [code, other.slice(0, 7)];
  const contrast = contrastOf(text, background);
  const digits = { minimumFractionDigits: 2, maximumFractionDigits: 2 };
  // Not `1.00` for two colors that differ a little
  const cut = (Math.floor(contrast * 100) / 100).toLocaleString(locale, digits);
  return (
    <div className={s['contrast']} role="group" aria-label={label ?? words.contrast}>
      {/* Drawn by the stylesheet: it shows two colors and is no text of the page, which a checker
          of contrast would else count against the page whenever the two are too close */}
      <span
        className={s['preview']}
        style={{ background, color: text }}
        data-sample={sample}
        aria-hidden="true"
      />
      <span className={s['ratio']} dir="ltr">{`${cut}:1`}</span>
      <ul className={s['levels']}>
        {NEEDS.map(([name, aa, aaa]) => {
          const level = aaa !== undefined && contrast >= aaa ? 'AAA' : 'AA';
          return (
            <li key={name} className={s['level']}>
              <Icon name={contrast >= aa ? CheckIcon : CloseIcon} size="s" />
              <span>{words[name]}</span>
              <span className={s['verdict']}>{contrast >= aa ? level : words.tooLow}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

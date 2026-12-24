/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { EyedropperIcon } from '#icons';
import { useEffect, useState } from '#jsx';

import { IconButton } from '../button';
import { Select, TextField } from '../field';
import { formatColor, hsvaOf, parseCode, parseColor, type ColorFormat } from './colorSpaces';
import { useColor, type OwnColor } from './colorState';
import { useWords } from './context';
import { inputOf, type FieldEvent } from './input';

import s from './colorInput.module.css';

export type ColorInputProps = OwnColor & {
  /** Its name for screen readers, in place of `Color code`. */
  label?: string;
  /** How the color is written: `#5b5bd6`, `rgb(91 91 214)`, `hsl(240 60% 59.8%)`, `oklch(…)`. */
  format?: ColorFormat;
  /** More than one shows a list to choose the format from: `['hex', 'rgb', 'hsl', 'oklch']`. */
  formats?: readonly ColorFormat[];
};

const ONE: readonly ColorFormat[] = [];
/** A short code may be the first half of a long one. */
const isHalf = (text: string): boolean => /^#?[\da-f]{3,4}$/iu.test(text.trim());

/**
 * The color as text, to read, copy and type. It takes every format, whichever it shows, so that a
 * color copied from a design or a stylesheet can be put in as it is. Colors that a screen in sRGB
 * cannot show are brought to the nearest one that it can.
 */
export function ColorInput({ label, format = 'hex', formats = ONE, ...given }: ColorInputProps) {
  const { code, setCode } = useColor(given);
  const words = useWords();
  const [typed, setTyped] = useState<string | undefined>(undefined);
  const [picked, setPicked] = useState<ColorFormat | undefined>(undefined);
  // A list without the format shows its first one as chosen: the text has to be written in it
  const first = formats.includes(format) ? format : (formats[0] ?? format);
  const shown = picked !== undefined && formats.includes(picked) ? picked : first;
  return (
    <span className={s['row']}>
      {formats.length < 2 ? null : (
        <Select
          className={s['format']}
          aria-label={words.colorFormat}
          onChange={(e: FieldEvent) => {
            const el = e.currentTarget;
            const next = formats.find((one) => el instanceof HTMLSelectElement && one === el.value);
            setPicked(next);
            setTyped(undefined);
          }}
        >
          {formats.map((one) => (
            <option key={one} value={one} selected={one === shown}>
              {one.toUpperCase()}
            </option>
          ))}
        </Select>
      )}
      <TextField
        className={s['text']}
        aria-label={label ?? words.colorCode}
        autoComplete="off"
        dir="ltr"
        invalid={typed !== undefined && parseColor(typed) === undefined}
        value={typed ?? formatColor(code, shown)}
        onInput={(e: FieldEvent) => {
          const text = inputOf(e)?.value ?? '';
          const next = parseColor(text);
          setTyped(text);
          if (next !== undefined && !isHalf(text)) setCode(next);
        }}
        onBlur={() => {
          const next = typed === undefined ? undefined : parseColor(typed);
          if (next !== undefined) setCode(next);
          setTyped(undefined);
        }}
      />
    </span>
  );
}

type Dropper = new () => { open: () => Promise<{ sRGBHex: string }> };
const isDropper = (tool: unknown): tool is Dropper => typeof tool === 'function';
function dropper(): Dropper | undefined {
  const tool: unknown = Reflect.get(globalThis, 'EyeDropper');
  return isDropper(tool) ? tool : undefined;
}

export type ColorEyeDropperProps = OwnColor & {
  /** Its name, in place of `Pick a color from the screen`. */
  label?: string;
};

/**
 * A button that takes a color from anywhere on the screen. It is only there in browsers that can do
 * it (Chrome and Edge on a computer, as of 2026), so nothing may depend on it.
 */
export function ColorEyeDropper({ label, ...given }: ColorEyeDropperProps) {
  const { color, set } = useColor(given);
  const words = useWords();
  // A server does not know the browser
  const [isThere, setIsThere] = useState(false);
  useEffect(() => setIsThere(dropper() !== undefined), []);
  if (!isThere) return null;
  const pick = async (): Promise<void> => {
    const Tool = dropper();
    if (Tool === undefined) return;
    try {
      const { sRGBHex } = await new Tool().open();
      const next = parseCode(sRGBHex);
      // How much of it shows is not on the screen: it stays
      if (next !== undefined) set({ ...hsvaOf(next), a: color.a });
    } catch {
      // Escape: nothing was picked
    }
  };
  return (
    <IconButton
      icon={<EyedropperIcon />}
      label={label ?? words.pickFromScreen}
      onClick={() => void pick()}
    />
  );
}

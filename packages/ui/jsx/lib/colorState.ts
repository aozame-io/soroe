/** The one color that the parts of a color picker show and change together. */
import { createContext, useContext, useState } from '#jsx';

import { codeOfHsva, hsvaOf, parseCode, type Hsva } from './colorSpaces';

export type ColorState = {
  /** As `#rrggbb`, or `#rrggbbaa` where it lets through what is behind it. */
  code: string;
  color: Hsva;
  /** Whether the color may let through what is behind it. */
  alpha: boolean;
  set: (next: Hsva) => void;
  setCode: (code: string) => void;
};

export const ColorContext = /* @__PURE__ */ createContext<ColorState | undefined>(undefined);

/** What a part takes when it stands alone. In a `ColorGroup` the group has them. */
export type OwnColor = {
  /** Only for a part outside of a `ColorGroup`: the color, as `#5b5bd6`. */
  value?: string;
  /** Only for a part outside of a `ColorGroup`. */
  onChange?: (value: string) => void;
};

/**
 * Holds what the parts say about a color. A gray has no hue and black no saturation, so a part that
 * was moved there would jump back: what was last asked for stays while it gives the same color.
 */
export function useColorState(
  value: string,
  onChange: ((value: string) => void) | undefined,
  alpha: boolean,
): ColorState {
  const [moved, setMoved] = useState<Hsva | undefined>(undefined);
  const given = parseCode(value) ?? '#000000';
  const code = alpha ? given : given.slice(0, 7);
  const color = moved !== undefined && codeOfHsva(moved) === code ? moved : hsvaOf(code);
  const set = (next: Hsva): void => {
    const kept = alpha ? next : { ...next, a: 1 };
    setMoved(kept);
    const nextCode = codeOfHsva(kept);
    if (nextCode !== code) onChange?.(nextCode);
  };
  return { code, color, alpha, set, setCode: (next) => set(hsvaOf(parseCode(next) ?? code)) };
}

/** The color of the group around a part, or the part's own. */
export function useColor({ value, onChange }: OwnColor): ColorState {
  const group = useContext(ColorContext);
  const own = useColorState(value ?? '#000000', onChange, true);
  return group ?? own;
}

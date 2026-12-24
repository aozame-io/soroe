/**
 * Rewrites media queries so that they answer for the emulated conditions. A page cannot change what
 * the browser reports, so `(prefers-color-scheme: dark)` is replaced by a condition that always (or
 * never) holds. DOM-free, so it can be unit tested.
 */

/** What a page can be shown under. Only what a page can do to itself: a zoom of the browser is not here. */
export type Conditions = {
  colorScheme?: 'light' | 'dark' | undefined;
  reducedMotion?: 'reduce' | undefined;
  contrast?: 'more' | undefined;
  media?: 'print' | undefined;
  /** Speed of CSS animations and transitions: `1` is normal, `0` pauses them. */
  animationSpeed?: number | undefined;
  /** The browser's font size, `1` for 16px: enlarges what is written in `rem`, `em` or `%`. */
  textScale?: number | undefined;
  /** Enlarges all text, `px` included, and leaves the layout's width alone. */
  textZoom?: number | undefined;
};

const ALWAYS = '(min-width: 0px)';
const NEVER = '(max-width: -1px)';

const FEATURE =
  /\(\s*prefers-(?<name>color-scheme|reduced-motion|contrast)\s*(?::\s*(?<value>[\w-]+)\s*)?\)/giu;
/** `(min-width: 40em)` counts in the browser's font size, whatever the root element says. */
const FONT_LENGTH = /(?<![\w.-])(?<n>\d*\.?\d+)(?<unit>r?em)\b/giu;
/** A media type stands at the start of a query, after an optional `not` / `only`. */
const MEDIA_TYPE =
  /(?<before>^|,)(?<modifier>\s*(?:(?:not|only)\s+)?)(?<type>print|screen)(?![\w-])/giu;

export function emulateQuery(query: string, rendering: Conditions): string {
  const emulated: Record<string, string | undefined> = {
    'color-scheme': rendering.colorScheme,
    'reduced-motion': rendering.reducedMotion,
    contrast: rendering.contrast,
  };
  const { textScale } = rendering;
  const sized =
    textScale === undefined
      ? query
      : query.replaceAll(
          FONT_LENGTH,
          (_whole, n: string, unit: string) => `${String(Number(n) * textScale)}${unit}`,
        );
  const features = sized.replaceAll(FEATURE, (whole, name: string, value: string | undefined) => {
    const now = emulated[name.toLowerCase()];
    if (now === undefined) return whole;
    // Without a value (`(prefers-reduced-motion)`) it asks for any preference, and there is one.
    return value === undefined || value.toLowerCase() === now ? ALWAYS : NEVER;
  });
  if (rendering.media !== 'print') return features;
  // The page is on a screen: what asks for print must ask for a screen, and the other way around.
  return features.replaceAll(
    MEDIA_TYPE,
    (_whole, before: string, modifier: string, type: string) =>
      `${before}${modifier}${type.toLowerCase() === 'print' ? 'screen' : 'print'}`,
  );
}

/**
 * Rewrites media queries so that they answer for the emulated conditions. A page cannot change what
 * the browser reports, so `(prefers-color-scheme: dark)` is replaced by a condition that always (or
 * never) holds. DOM-free, so it can be unit tested.
 */
import type { Rendering } from './shared';

const ALWAYS = '(min-width: 0px)';
const NEVER = '(max-width: -1px)';

const FEATURE =
  /\(\s*prefers-(?<name>color-scheme|reduced-motion|contrast)\s*(?::\s*(?<value>[\w-]+)\s*)?\)/giu;
/** A media type stands at the start of a query, after an optional `not` / `only`. */
const MEDIA_TYPE =
  /(?<before>^|,)(?<modifier>\s*(?:(?:not|only)\s+)?)(?<type>print|screen)(?![\w-])/giu;

export function emulateQuery(query: string, rendering: Rendering): string {
  const emulated: Record<string, string | undefined> = {
    'color-scheme': rendering.colorScheme,
    'reduced-motion': rendering.reducedMotion,
    contrast: rendering.contrast,
  };
  const features = query.replaceAll(FEATURE, (whole, name: string, value: string | undefined) => {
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

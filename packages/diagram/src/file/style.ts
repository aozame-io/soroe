/**
 * The `style` of a cell: `rounded=1;whiteSpace=wrap;fillColor=#fff2cc;`, or with the name of a style
 * before it: `ellipse;html=1;`. A later key wins over an earlier one.
 */
export type StyleMap = ReadonlyMap<string, string>;
/** The key that stands here for a name without a value. */
export const NAME = '';

const partsOf = (style: string): [key: string, value: string][] =>
  style.split(';').flatMap((part): [string, string][] => {
    const text = part.trim();
    if (text === '') return [];
    const at = text.indexOf('=');
    return at === -1 ? [[NAME, text]] : [[text.slice(0, at), text.slice(at + 1)]];
  });

export const parseStyle = (style: string): StyleMap => new Map(partsOf(style));

/** The style with some keys changed, and `undefined` ones taken away. All others stay, in their order. */
export function patchStyle(
  style: string,
  changes: Readonly<Record<string, string | undefined>>,
): string {
  const left = new Map(Object.entries(changes));
  if (left.size === 0) return style;
  // From the end, as the last of two same keys is the one that counts
  const parts = partsOf(style).toReversed();
  const seen = new Set<string>();
  const kept = parts.flatMap(([key, value]): [string, string][] => {
    if (!left.has(key)) return [[key, value]];
    const now = left.get(key);
    if (seen.has(key) || now === undefined) return [];
    seen.add(key);
    return [[key, now]];
  });
  const all = kept.toReversed();
  for (const [key, value] of left)
    if (value !== undefined && !seen.has(key)) {
      if (key === NAME) all.unshift([key, value]);
      else all.push([key, value]);
    }
  return all.map(([key, value]) => (key === NAME ? `${value};` : `${key}=${value};`)).join('');
}

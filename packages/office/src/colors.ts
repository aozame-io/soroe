/** The colors of a workbook: written out, by a number of an old palette, or of the theme with a tint. */
import { elements, inside, numberOf, type Attrs, type XmlNode } from './xml';

/** The palette of Excel 97, by numbers from 8. The first eight repeat its start. */
export const OLD =
  '000000 ffffff ff0000 00ff00 0000ff ffff00 ff00ff 00ffff 800000 008000 000080 808000 800080 008080 c0c0c0 808080 9999ff 993366 ffffcc ccffff 660066 ff8080 0066cc ccccff 000080 ff00ff ffff00 00ffff 800080 800000 008080 0000ff 00ccff ccffff ccffcc ffff99 99ccff ff99cc cc99ff ffcc99 3366ff 33cccc 99cc00 ffcc00 ff9900 ff6600 666699 969696 003366 339966 003300 333300 993300 993366 333399 333333'.split(
    ' ',
  );

/** `#rrggbb` of six letters, or of eight with the opacity first. Nothing else gets into a style. */
export function hexColor(text: string | undefined): string | undefined {
  const found = /^(?:[\da-f]{2})?([\da-f]{6})$/iu.exec(text ?? '')?.[1];
  return found === undefined ? undefined : `#${found.toLowerCase()}`;
}

/** Excel numbers the colors of a theme with the two light and dark ones changed about. */
const THEME =
  'lt1 dk1 lt2 dk2 accent1 accent2 accent3 accent4 accent5 accent6 hlink folHlink'.split(' ');

/** The colors of the theme part, in the order the cells number them. */
export function themeColors(theme: XmlNode | undefined): (string | undefined)[] {
  const scheme = inside(theme, 'themeElements', 'clrScheme');
  return THEME.map((name) => {
    const [color] = elements(inside(scheme, name));
    // A color of the system carries the one it had last
    return hexColor(color?.attrs['lastClr'] ?? color?.attrs['val']);
  });
}

/** A color made lighter (up to 1) or darker (down to -1), by its lightness as Excel does it. */
export function tinted(color: string, tint: number): string {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map(
    (at) => Number.parseInt(color.slice(at, at + 2), 16) / 255,
  );
  const [high, low] = [Math.max(r, g, b), Math.min(r, g, b)];
  const light = (high + low) / 2;
  const spread = high - low;
  const saturation = spread === 0 ? 0 : spread / (1 - Math.abs(2 * light - 1));
  let hue = 0;
  if (spread > 0) {
    if (high === r) hue = ((g - b) / spread + 6) % 6;
    else hue = high === g ? (b - r) / spread + 2 : (r - g) / spread + 4;
  }
  const by = Math.max(-1, Math.min(1, tint));
  const to = by < 0 ? light * (1 + by) : light * (1 - by) + by;
  const range = saturation * Math.min(to, 1 - to);
  const channel = (from: number): string => {
    const at = (from + hue * 2) % 12;
    const value = to - range * Math.max(-1, Math.min(at - 3, 9 - at, 1));
    return Math.round(value * 255)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${channel(0)}${channel(8)}${channel(4)}`;
}

/** A color as an element of the styles names it. */
export function colorOf(
  attrs: Attrs | undefined,
  theme: readonly (string | undefined)[],
): string | undefined {
  if (attrs === undefined) return undefined;
  const indexed = numberOf(attrs['indexed']);
  const own =
    hexColor(attrs['rgb']) ??
    theme[numberOf(attrs['theme']) ?? -1] ??
    // 64 and 65 are the colors of the system: those of the page
    (indexed === undefined ? undefined : hexColor(OLD[indexed < 8 ? indexed : indexed - 8]));
  const tint = numberOf(attrs['tint']) ?? 0;
  return own === undefined || tint === 0 ? own : tinted(own, tint);
}

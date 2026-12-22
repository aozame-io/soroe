/** Colors as `#rrggbb`, and as a hue (0 to 360), a saturation and a brightness (0 to 100). */
export type Hsv = { h: number; s: number; v: number };

/** `#rrggbb` out of what was typed, also `#rgb` and without the `#`. */
export function parseHex(text: string): string | undefined {
  const digits = /^#?(?<hex>[\da-f]{6}|[\da-f]{3})$/iu.exec(text.trim())?.groups?.['hex'];
  if (digits === undefined) return undefined;
  const all = digits.length === 3 ? digits.replaceAll(/./gu, '$&$&') : digits;
  return `#${all.toLowerCase()}`;
}

export function hsvOf(hex: string): Hsv {
  const all = Number.parseInt((parseHex(hex) ?? '#000000').slice(1), 16);
  const [r, g, b] = [Math.floor(all / 65_536), Math.floor(all / 256) % 256, all % 256] as const;
  const max = Math.max(r, g, b);
  const range = max - Math.min(r, g, b);
  let sixth = 0;
  if (range > 0) {
    if (max === r) sixth = ((g - b) / range + 6) % 6;
    else if (max === g) sixth = (b - r) / range + 2;
    else sixth = (r - g) / range + 4;
  }
  return { h: sixth * 60, s: max === 0 ? 0 : (range / max) * 100, v: max / 2.55 };
}

export function hexOf({ h, s, v }: Hsv): string {
  const part = (n: number): string => {
    const k = (n + h / 60) % 6;
    const light = (v / 100) * (1 - (s / 100) * Math.max(0, Math.min(k, 4 - k, 1)));
    return Math.round(light * 255)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${part(5)}${part(3)}${part(1)}`;
}

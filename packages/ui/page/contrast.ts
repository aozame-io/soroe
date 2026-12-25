/** Contrast of an element's text against what is behind it (WCAG 2), like the DevTools inspector. */
export type Rgba = [r: number, g: number, b: number, a: number];

let context: CanvasRenderingContext2D | null | undefined;

/** Any CSS color (`oklch(…)` too) as sRGB bytes and an alpha of 0–1, painted by the browser. */
export function toRgba(color: string): Rgba | undefined {
  context ??= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext(
    '2d',
    { willReadFrequently: true },
  );
  if (context === null) return undefined;
  context.clearRect(0, 0, 1, 1);
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0, a = 0] = context.getImageData(0, 0, 1, 1).data;
  return [r, g, b, a / 255];
}

export function over(top: Rgba, below: Rgba): Rgba {
  const mix = (i: 0 | 1 | 2): number => top[i] * top[3] + below[i] * (1 - top[3]);
  return [mix(0), mix(1), mix(2), 1];
}

function channel(value: number): number {
  const s = value / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function luminance(color: Rgba): number {
  return 0.2126 * channel(color[0]) + 0.7152 * channel(color[1]) + 0.0722 * channel(color[2]);
}

export function contrastRatio(a: Rgba, b: Rgba): number {
  const [light = 0, dark = 0] = [luminance(a), luminance(b)].toSorted((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

const parentOf = (el: Element): Element | null => {
  if (el.parentElement !== null) return el.parentElement;
  const root = el.getRootNode();
  return root instanceof ShadowRoot ? root.host : null;
};

/**
 * What is painted behind the text, from the backgrounds of the element and its ancestors.
 * `undefined` when that takes more than colors (an image, a gradient, opacity).
 */
function backdrop(el: Element, page: Rgba): Rgba | undefined {
  const layers: Rgba[] = [];
  // oxlint-disable-next-line no-restricted-syntax -- walks outward to the first color that lets nothing through
  for (let at: Element | null = el; at !== null; at = parentOf(at)) {
    const { backgroundColor, backgroundImage, opacity } = getComputedStyle(at);
    const color = toRgba(backgroundColor);
    if (color === undefined || backgroundImage !== 'none' || opacity !== '1') return undefined;
    layers.push(color);
    if (color[3] === 1) break;
  }
  return layers.reduceRight((below, top) => over(top, below), page);
}

export type Contrast = { ratio: number; level: 'AAA' | 'AA' | undefined };

/** WCAG asks less of large text: 24px, or 18.66px when bold. */
export function levelOf(ratio: number, fontSize: number, fontWeight: number): Contrast['level'] {
  const large = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700);
  if (ratio >= (large ? 4.5 : 7)) return 'AAA';
  return ratio >= (large ? 3 : 4.5) ? 'AA' : undefined;
}

const hasText = (el: Element): boolean =>
  [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim() !== '');

/** `pageColor` is the page's own background, behind everything (the system color `Canvas`). */
export function contrastOf(el: Element, pageColor: string): Contrast | undefined {
  if (!hasText(el)) return undefined;
  const page = toRgba(pageColor);
  const behind = page === undefined ? undefined : backdrop(el, page);
  const { color, fontSize, fontWeight } = getComputedStyle(el);
  const text = toRgba(color);
  if (behind === undefined || text === undefined) return undefined;
  const ratio = contrastRatio(over(text, behind), behind);
  return { ratio, level: levelOf(ratio, Number.parseFloat(fontSize), Number(fontWeight)) };
}

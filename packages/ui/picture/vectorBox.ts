/** The box of an element in the vector export (./vector.ts): shadows, background, borders and outline. */
import {
  type Box,
  fill,
  grow,
  imageRef,
  inset,
  n,
  paintOf,
  px,
  type Radii,
  shape,
  type Sheet,
  splitTop,
  stroke,
} from './vectorParts';

/** `rgb(0 0 0 / 0.2) 0px 1px 3px 0px`, as computed styles write a shadow: the color, then the lengths. */
function shadows(sheet: Sheet, value: string, box: Box, radii: Radii): string {
  if (value === 'none') return '';
  let out = '';
  // The first shadow is the one on top
  const layers = splitTop(value, ',').toReversed();
  layers.forEach((layer) => {
    const parts = splitTop(layer, ' ');
    if (parts.includes('inset')) {
      sheet.skipped.add('Inset shadows');
      return;
    }
    const paint = paintOf(parts.find((part) => Number.isNaN(Number.parseFloat(part))) ?? '');
    const [dx = 0, dy = 0, blur = 0, spread = 0] = parts
      .filter((part) => !Number.isNaN(Number.parseFloat(part)))
      .map(px);
    if (paint === undefined) return;
    const at = grow({ ...box, x: box.x + dx, y: box.y + dy }, spread);
    let filter = '';
    if (blur > 0) {
      const id = sheet.nextId();
      const area = grow(at, blur * 2);
      sheet.defs.push(
        `<filter id="${id}" filterUnits="userSpaceOnUse" x="${n(area.x)}" y="${n(area.y)}" width="${n(area.w)}" height="${n(area.h)}"><feGaussianBlur stdDeviation="${n(blur / 2)}"/></filter>`,
      );
      filter = ` filter="url(#${id})"`;
    }
    out += `${shape(at, inset(radii, -spread))} ${fill(paint)}${filter}/>`;
  });
  return out;
}

const ANGLES: Readonly<Record<string, number>> = {
  'to top': 0,
  'to right': 90,
  'to bottom': 180,
  'to left': 270,
};

function angleOf(text: string, { w, h }: Box): number | undefined {
  if (text.endsWith('deg')) return px(text);
  if (text.endsWith('turn')) return px(text) * 360;
  // Before `rad`, which `grad` ends with too
  if (text.endsWith('grad')) return px(text) * 0.9;
  if (text.endsWith('rad')) return (px(text) * 180) / Math.PI;
  if (!text.startsWith('to ')) return undefined;
  if (text in ANGLES) return ANGLES[text];
  // To a corner: the line is at a right angle to the other diagonal
  const corner = (Math.atan2(w, h) * 180) / Math.PI;
  const up = text.includes('top');
  if (text.includes('right')) return up ? corner : 180 - corner;
  return up ? 360 - corner : 180 + corner;
}

/** Two places for one color, and a hint between two colors, are left to the reader of the page. */
const plain = (stop: string): boolean => splitTop(stop, ' ').length <= 2 && !/^[\d.+-]/u.test(stop);

/** `linear-gradient(…)` as a gradient in `defs`; its id, or nothing for one that is not understood. */
function linearGradient(sheet: Sheet, value: string, box: Box): string | undefined {
  const parts = splitTop(value.slice(value.indexOf('(') + 1, -1), ',');
  const given = angleOf(parts[0] ?? '', box);
  const stops = given === undefined ? parts : parts.slice(1);
  const rad = ((given ?? 180) * Math.PI) / 180;
  const length = Math.abs(box.w * Math.sin(rad)) + Math.abs(box.h * Math.cos(rad));
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const dx = (Math.sin(rad) * length) / 2;
  const dy = (-Math.cos(rad) * length) / 2;
  const read = stops.map((stop) => {
    const [color = '', at] = splitTop(stop, ' ');
    const where =
      at === undefined ? undefined : at.endsWith('%') ? px(at) / 100 : px(at) / (length || 1);
    return { paint: paintOf(color) ?? { color: '#000000', opacity: 0 }, where };
  });
  if (read.length < 2 || !stops.every(plain)) return undefined;
  const id = sheet.nextId();
  const marks = read.map(({ paint, where }, i) => {
    // A stop without a place stands evenly between its neighbours (the common case: none has one)
    const offset = where ?? i / (read.length - 1);
    return `<stop offset="${n(offset)}" stop-color="${paint.color}"${paint.opacity < 1 ? ` stop-opacity="${n(paint.opacity)}"` : ''}/>`;
  });
  sheet.defs.push(
    `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${n(cx - dx)}" y1="${n(cy - dy)}" x2="${n(cx + dx)}" y2="${n(cy + dy)}">${marks.join('')}</linearGradient>`,
  );
  return id;
}

const FITS: Readonly<Record<string, string>> = {
  cover: 'xMidYMid slice',
  contain: 'xMidYMid meet',
  '100% 100%': 'none',
};

function backgroundImages(sheet: Sheet, cs: CSSStyleDeclaration, box: Box, radii: Radii): string {
  if (cs.backgroundImage === 'none') return '';
  let out = '';
  const sizes = splitTop(cs.backgroundSize, ',');
  const layers = splitTop(cs.backgroundImage, ',');
  [...layers.entries()].toReversed().forEach(([i, layer]) => {
    if (layer.startsWith('linear-gradient(')) {
      const id = linearGradient(sheet, layer, box);
      if (id === undefined) sheet.skipped.add('Some gradients');
      else out += `${shape(box, radii)} fill="url(#${id})"/>`;
      return;
    }
    const url = /^url\("(?<url>.*)"\)$/u.exec(layer)?.groups?.['url'];
    const fit = FITS[sizes[i % sizes.length] ?? ''];
    if (url === undefined || fit === undefined) {
      sheet.skipped.add(url === undefined ? 'Some gradients' : 'Background images that repeat');
      return;
    }
    const id = sheet.nextId();
    sheet.defs.push(`<clipPath id="${id}">${shape(box, radii)}/></clipPath>`);
    out += `<image x="${n(box.x)}" y="${n(box.y)}" width="${n(box.w)}" height="${n(box.h)}" preserveAspectRatio="${fit}" clip-path="url(#${id})" href="${imageRef(sheet, url)}"/>`;
  });
  return out;
}

const SIDES = ['Top', 'Right', 'Bottom', 'Left'] as const;

const dashes = (style: string, width: number): string => {
  if (style === 'dashed') return ` stroke-dasharray="${n(width * 3)} ${n(width * 2)}"`;
  if (style === 'dotted') return ` stroke-dasharray="0 ${n(width * 2)}" stroke-linecap="round"`;
  return '';
};

const point = ([x = 0, y = 0]: number[]): string => `${n(x)} ${n(y)}`;

const arcTo = (r: [number, number], to: number[]): string =>
  r[0] > 0 && r[1] > 0 ? `A${n(r[0])} ${n(r[1])} 0 0 1 ${point(to)}` : `L${point(to)}`;

/** The four sides of a rounded box (top, right, bottom, left) as open paths that meet in the corners' middles. */
function sidePaths({ x, y, w, h }: Box, radii: Radii): string[] {
  const [tl = [0, 0], tr = [0, 0], br = [0, 0], bl = [0, 0]] = radii;
  const k = 1 - Math.SQRT1_2;
  // Each corner: where its arc starts, its middle and where it ends, going clockwise
  const corners = [
    { r: tl, from: [x, y + tl[1]], mid: [x + tl[0] * k, y + tl[1] * k], to: [x + tl[0], y] },
    {
      r: tr,
      from: [x + w - tr[0], y],
      mid: [x + w - tr[0] * k, y + tr[1] * k],
      to: [x + w, y + tr[1]],
    },
    {
      r: br,
      from: [x + w, y + h - br[1]],
      mid: [x + w - br[0] * k, y + h - br[1] * k],
      to: [x + w - br[0], y + h],
    },
    {
      r: bl,
      from: [x + bl[0], y + h],
      mid: [x + bl[0] * k, y + h - bl[1] * k],
      to: [x, y + h - bl[1]],
    },
  ];
  return corners.map((start, i) => {
    const end = corners[(i + 1) % 4] ?? start;
    return `M${point(start.mid)}${arcTo(start.r, start.to)}L${point(end.from)}${arcTo(end.r, end.mid)}`;
  });
}

function borders(cs: CSSStyleDeclaration, box: Box, radii: Radii): string {
  const sides = SIDES.map((side) => {
    const style = cs[`border${side}Style`];
    const width = style === 'none' || style === 'hidden' ? 0 : px(cs[`border${side}Width`]);
    return { width, style, color: cs[`border${side}Color`] };
  });
  const [top, right, bottom, left] = sides;
  if (top === undefined || right === undefined || bottom === undefined || left === undefined)
    return '';
  // The browser's own look of a button or a field that no style sheet touched: a thin gray line
  if (top.style === 'outset' || top.style === 'inset') {
    const round = radii.some(([a]) => a > 0) ? radii : radii.map((): [number, number] => [3, 3]);
    return `${shape(grow(box, -0.5), inset(round, 0.5))} ${stroke({ color: '#767676', opacity: 1 }, 1)}/>`;
  }
  if (sides.every((s) => s.width === top.width && s.style === top.style && s.color === top.color)) {
    const paint = paintOf(top.color);
    if (top.width === 0 || paint === undefined) return '';
    const half = top.width / 2;
    return `${shape(grow(box, -half), inset(radii, half))} ${stroke(paint, top.width)}${dashes(top.style, top.width)}/>`;
  }
  const paints = sides.map((side) => paintOf(side.color));
  if (sides.every((s) => s.width === top.width && s.style === top.style) && top.width > 0) {
    // One width, several colors: each side is a line from the middle of one corner to the middle of the next
    const half = top.width / 2;
    return sidePaths(grow(box, -half), inset(radii, half))
      .map((d, i) => {
        const paint = paints[i];
        return paint === undefined
          ? ''
          : `<path d="${d}" ${stroke(paint, top.width)}${dashes(top.style, top.width)}/>`;
      })
      .join('');
  }
  // Sides that differ: a strip for each (their corners are not cut at an angle, nor rounded)
  const strips: [typeof top, Box][] = [
    [top, { ...box, h: top.width }],
    [right, { ...box, x: box.x + box.w - right.width, w: right.width }],
    [bottom, { ...box, y: box.y + box.h - bottom.width, h: bottom.width }],
    [left, { ...box, w: left.width }],
  ];
  return strips
    .map(([side, strip]) => {
      const paint = paintOf(side.color);
      return side.width === 0 || paint === undefined ? '' : `${shape(strip, [])} ${fill(paint)}/>`;
    })
    .join('');
}

function outline(cs: CSSStyleDeclaration, box: Box, radii: Radii): string {
  const width = cs.outlineStyle === 'none' ? 0 : px(cs.outlineWidth);
  const paint = paintOf(cs.outlineColor);
  if (width === 0 || paint === undefined) return '';
  const by = px(cs.outlineOffset) + width / 2;
  return `${shape(grow(box, by), inset(radii, -by))} ${stroke(paint, width)}${dashes(cs.outlineStyle, width)}/>`;
}

/** Everything CSS paints for the box itself, from the bottom up. */
export function boxOf(sheet: Sheet, cs: CSSStyleDeclaration, box: Box, radii: Radii): string {
  const color = paintOf(cs.backgroundColor);
  return (
    shadows(sheet, cs.boxShadow, box, radii) +
    (color === undefined ? '' : `${shape(box, radii)} ${fill(color)}/>`) +
    backgroundImages(sheet, cs, box, radii) +
    borders(cs, box, radii) +
    outline(cs, box, radii)
  );
}

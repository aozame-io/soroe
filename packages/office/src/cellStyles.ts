/** How the cells of a workbook look: the fonts, fills, lines and number formats of its styles part. */
import { colorOf } from './colors';
import { elements, flag, inside, numberOf, type XmlNode } from './xml';

export type Side = 'top' | 'right' | 'bottom' | 'left';

export type CellLook = {
  /** The format of its number: written out, or by a number that every Excel knows. */
  format: string | number;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  color?: string | undefined;
  /** In CSS pixels. */
  size?: number | undefined;
  fill?: string | undefined;
  /** `general` puts numbers at the end and text at the start. */
  align: string;
  valign: string;
  wrap: boolean;
  indent: number;
  /** As CSS writes a border. */
  lines: Partial<Record<Side, string>>;
};

export const PLAIN: CellLook = {
  format: 0,
  bold: false,
  italic: false,
  underline: false,
  strike: false,
  align: 'general',
  valign: 'bottom',
  wrap: false,
  indent: 0,
  lines: {},
};

/** Points as CSS pixels. */
export const pixels = (points: number): number => (points * 4) / 3;

const LINES: Readonly<Record<string, string>> = {
  thin: '1px solid',
  hair: '1px dotted',
  dotted: '1px dotted',
  dashed: '1px dashed',
  dashDot: '1px dashed',
  dashDotDot: '1px dashed',
  medium: '2px solid',
  mediumDashed: '2px dashed',
  mediumDashDot: '2px dashed',
  mediumDashDotDot: '2px dashed',
  slantDashDot: '2px dashed',
  thick: '3px solid',
  double: '3px double',
};

type Theme = readonly (string | undefined)[];

function fontOf(font: XmlNode, theme: Theme): Partial<CellLook> {
  const size = numberOf(inside(font, 'sz')?.attrs['val']);
  return {
    bold: flag(font, 'b') ?? false,
    italic: flag(font, 'i') ?? false,
    underline: flag(font, 'u') ?? false,
    strike: flag(font, 'strike') ?? false,
    color: colorOf(inside(font, 'color')?.attrs, theme),
    size: size === undefined ? undefined : Math.min(pixels(size), 400),
  };
}

function fillOf(fill: XmlNode, theme: Theme): string | undefined {
  const pattern = inside(fill, 'patternFill');
  if (pattern !== undefined) {
    const kind = pattern.attrs['patternType'] ?? 'none';
    return kind === 'none' ? undefined : colorOf(inside(pattern, 'fgColor')?.attrs, theme);
  }
  // Of a gradient, the color it starts with
  return colorOf(inside(fill, 'gradientFill', 'stop', 'color')?.attrs, theme);
}

function linesOf(border: XmlNode, theme: Theme): CellLook['lines'] {
  const lines: CellLook['lines'] = {};
  const sides = [
    ['top', 'top'],
    ['bottom', 'bottom'],
    ['left', 'left'],
    ['right', 'right'],
    ['start', 'left'],
    ['end', 'right'],
  ] as const;
  for (const [name, side] of sides) {
    const line = inside(border, name);
    const kind = LINES[line?.attrs['style'] ?? ''];
    if (kind !== undefined)
      lines[side] = `${kind} ${colorOf(inside(line, 'color')?.attrs, theme) ?? 'currentcolor'}`;
  }
  return lines;
}

/** The looks that the cells name by number. */
export function looksOf(styles: XmlNode | undefined, theme: Theme): CellLook[] {
  const list = (name: string): XmlNode[] => elements(inside(styles, name));
  const formats = new Map(
    list('numFmts').map(({ attrs }) => [numberOf(attrs['numFmtId']), attrs['formatCode'] ?? '']),
  );
  const fonts = list('fonts').map((font) => fontOf(font, theme));
  const fills = list('fills').map((fill) => fillOf(fill, theme));
  const borders = list('borders').map((border) => linesOf(border, theme));
  // oxlint-disable-next-line oxc/no-map-spread -- PLAIN and the fonts are shared, so they must not be written to
  const looks = list('cellXfs').map((cell): CellLook => {
    const { attrs } = cell;
    const align = inside(cell, 'alignment')?.attrs ?? {};
    const format = numberOf(attrs['numFmtId']) ?? 0;
    return {
      ...PLAIN,
      ...fonts[numberOf(attrs['fontId']) ?? 0],
      format: formats.get(format) ?? format,
      fill: fills[numberOf(attrs['fillId']) ?? 0],
      lines: borders[numberOf(attrs['borderId']) ?? 0] ?? {},
      align: align['horizontal'] ?? 'general',
      valign: align['vertical'] ?? 'bottom',
      wrap: align['wrapText'] === '1' || align['wrapText'] === 'true',
      indent: Math.min(numberOf(align['indent']) ?? 0, 30),
    };
  });
  return looks.length === 0 ? [PLAIN] : looks;
}

/** The styles of a Word file, and what a paragraph or a piece of text takes from them. */
import { hexColor } from './colors';
import type { Paragraph, TextLook } from './wordModel';
import { elements, flag, inside, numberOf, type XmlNode } from './xml';

/** Twentieths of a point, which Word counts in, as CSS pixels. */
const pixelsOf = (twentieths: number): number => twentieths / 15;

const MARKERS: Readonly<Record<string, string>> = {
  yellow: '#ffff00',
  green: '#00ff00',
  cyan: '#00ffff',
  magenta: '#ff00ff',
  blue: '#0000ff',
  red: '#ff0000',
  darkBlue: '#000080',
  darkCyan: '#008080',
  darkGreen: '#008000',
  darkMagenta: '#800080',
  darkRed: '#800000',
  darkYellow: '#808000',
  darkGray: '#808080',
  lightGray: '#c0c0c0',
  black: '#000000',
  white: '#ffffff',
};

const value = (node: XmlNode | undefined, name: string): string | undefined =>
  inside(node, name)?.attrs['val'];

/** Only what is said, so that it can be laid over what a style says. */
function said<T extends object>(look: T): Partial<T> {
  const kept: Partial<T> = { ...look };
  Object.entries(kept).forEach(([key, own]) => {
    if (own === undefined) Reflect.deleteProperty(kept, key);
  });
  return kept;
}

/** The look that properties of a run (`rPr`) say. */
export function lookOf(run: XmlNode | undefined): TextLook {
  if (run === undefined) return {};
  const size = numberOf(value(run, 'sz'));
  const shift = value(run, 'vertAlign');
  return said({
    bold: flag(run, 'b'),
    italic: flag(run, 'i'),
    underline: flag(run, 'u'),
    strike: flag(run, 'strike') ?? flag(run, 'dstrike'),
    caps: flag(run, 'caps'),
    shift: shift === 'superscript' ? 'super' : shift === 'subscript' ? 'sub' : undefined,
    color: hexColor(value(run, 'color')),
    fill: MARKERS[value(run, 'highlight') ?? ''] ?? hexColor(inside(run, 'shd')?.attrs['fill']),
    // Half points
    size: size === undefined ? undefined : Math.min(Math.max((size * 2) / 3, 8), 200),
  } satisfies TextLook);
}

/** What properties of a paragraph (`pPr`) say. */
export type ParagraphLook = Pick<Paragraph, 'align' | 'indent' | 'fill'> & {
  /** From 0; 9 is plain text. */
  outline?: number | undefined;
  /** The list it belongs to and how deep; the list `0` takes it out of the one of its style. */
  numbering?: { list: string; level: number } | undefined;
};

const ALIGN: Readonly<Record<string, Paragraph['align']>> = {
  center: 'center',
  right: 'end',
  end: 'end',
  both: 'justify',
  distribute: 'justify',
};

export function paragraphOf(paragraph: XmlNode | undefined): ParagraphLook {
  if (paragraph === undefined) return {};
  const indent = inside(paragraph, 'ind')?.attrs ?? {};
  const left = numberOf(indent['start'] ?? indent['left']);
  const list = inside(paragraph, 'numPr');
  const id = value(list, 'numId');
  return said({
    align: ALIGN[value(paragraph, 'jc') ?? ''],
    indent: left === undefined ? undefined : Math.min(Math.max(pixelsOf(left), 0), 400),
    fill: hexColor(inside(paragraph, 'shd')?.attrs['fill']),
    outline: numberOf(value(paragraph, 'outlineLvl')),
    numbering:
      id === undefined ? undefined : { list: id, level: numberOf(value(list, 'ilvl')) ?? 0 },
  } satisfies ParagraphLook);
}

/** Whether lines are drawn: any side that is not `nil` or `none`. Nothing when it says nothing. */
export function linedBy(borders: XmlNode | undefined): boolean | undefined {
  const sides = elements(borders);
  if (sides.length === 0) return undefined;
  return sides.some(({ attrs }) => !['nil', 'none', undefined].includes(attrs['val']));
}

type WordStyle = {
  text: TextLook;
  paragraph: ParagraphLook;
  isTitle: boolean;
  lined?: boolean | undefined;
};

export type WordStyles = {
  /** A style by its id; without one, or with one that is not there, the plain one of its kind. */
  get: (id: string | undefined, kind: 'paragraph' | 'character' | 'table') => WordStyle;
};

const NOTHING: WordStyle = { text: {}, paragraph: {}, isTitle: false };

export function stylesOf(styles: XmlNode | undefined): WordStyles {
  const nodes = new Map(elements(styles, 'style').map((node) => [node.attrs['styleId'], node]));
  const plain = new Map(
    elements(styles, 'style')
      .filter(({ attrs }) => ['1', 'true', 'on'].includes(attrs['default'] ?? ''))
      .map(({ attrs }) => [attrs['type'], attrs['styleId']]),
  );
  const start: WordStyle = {
    ...NOTHING,
    text: lookOf(inside(styles, 'docDefaults', 'rPrDefault', 'rPr')),
    paragraph: paragraphOf(inside(styles, 'docDefaults', 'pPrDefault', 'pPr')),
  };
  const known = new Map<string, WordStyle>();

  /** A style over the one it is based on. `path` stops two that are based on each other. */
  const resolve = (id: string, path: readonly string[]): WordStyle => {
    const found = known.get(id);
    if (found !== undefined) return found;
    const node = nodes.get(id);
    if (node === undefined || path.includes(id) || path.length > 30) return NOTHING;
    const base = value(node, 'basedOn');
    const under = base === undefined ? NOTHING : resolve(base, [...path, id]);
    const name = (value(node, 'name') ?? '').toLowerCase();
    const heading = /^heading ([1-9])$/u.exec(name)?.[1];
    const style: WordStyle = {
      text: { ...under.text, ...lookOf(inside(node, 'rPr')) },
      paragraph: {
        ...under.paragraph,
        ...(heading === undefined ? {} : { outline: Number(heading) - 1 }),
        ...paragraphOf(inside(node, 'pPr')),
      },
      isTitle: name === 'title',
      lined: linedBy(inside(node, 'tblPr', 'tblBorders')) ?? under.lined,
    };
    known.set(id, style);
    return style;
  };

  return {
    get(id, kind) {
      const own = id !== undefined && nodes.has(id) ? id : plain.get(kind);
      const style = own === undefined ? NOTHING : resolve(own, []);
      return kind === 'paragraph'
        ? {
            ...style,
            text: { ...start.text, ...style.text },
            paragraph: { ...start.paragraph, ...style.paragraph },
          }
        : style;
    },
  };
}

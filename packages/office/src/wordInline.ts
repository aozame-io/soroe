/** Reads what stands in a line of a Word file: text, links, pictures and the signs of notes. */
import { safeAddress, type Relation } from './parts';
import { mathText } from './wordMath';
import type { Inline, TextLook } from './wordModel';
import { signOf } from './wordNumbers';
import { lookOf, type WordStyles } from './wordStyles';
import { deep, elements, flag, inside, numberOf, textOf, type XmlNode } from './xml';

export type InlineContext = {
  styles: WordStyles;
  relations: ReadonlyMap<string, Relation>;
  /** The place of a note in the list at the end. */
  note: (kind: 'footnote' | 'endnote', id: string) => number | undefined;
  /** The blocks of a box of text, which come after the paragraph. */
  box: (content: XmlNode) => void;
  /**
   * Counts the pieces of text. It says `false` once there are more than the viewer draws. What takes a browser
   * longer to draw than a text counts as `many` of them.
   */
  piece: (many?: number) => boolean;
  /** The part of a text that its paragraph still has room for. */
  fit: (text: string) => string;
  /** A bookmark that begins here. */
  place: (name: string) => void;
};

/** English Metric Units, which drawings are measured in, as CSS pixels. */
const fromEmu = (text: string | undefined): number | undefined => {
  const units = numberOf(text);
  return units === undefined || units <= 0 ? undefined : Math.min(Math.round(units / 9525), 4000);
};

/** How many pieces of text a link and a picture count as. */
const [LINK, PICTURE] = [10, 80];

const sized = (width: number | undefined, height: number | undefined) =>
  width === undefined || height === undefined ? {} : { width, height };

/** Some files are kept in two ways, for new programs and for old ones. Only the first is read. */
const chosen = (node: XmlNode): XmlNode[] => {
  const [choice] = elements(node, 'Choice');
  return elements(choice ?? inside(node, 'Fallback'));
};

/** The elements of these names, without looking for more inside the ones it found. */
function* outermost(node: XmlNode, names: readonly string[]): Generator<XmlNode> {
  // oxlint-disable-next-line no-restricted-syntax -- a generator: `yield` cannot be in a callback
  for (const child of node.name === 'AlternateContent' ? chosen(node) : elements(node))
    if (names.includes(child.name)) yield child;
    else yield* outermost(child, names);
}

/** What a drawing shows: pictures, and boxes of text, of which it can hold several. */
function drawingOf(node: XmlNode, { relations, box, piece }: InlineContext): Inline[] {
  const found = outermost(node, ['txbxContent', 'blip', 'imagedata']).toArray();
  found.filter(({ name }) => name === 'txbxContent').forEach(box);
  const [about] = deep(node, 'docPr');
  const alt = about?.attrs['descr'] ?? '';
  const pictures = found.filter(({ name }) => name !== 'txbxContent');
  if (pictures.length === 0) {
    const [content] = deep(node, 'graphicData');
    const isChart = /chart|diagram/u.test(content?.attrs['uri'] ?? '');
    // A line or a frame without a word about it is left out
    return isChart || (alt !== '' && found.length === 0) ? [{ type: 'drawing', alt }] : [];
  }
  const [extent] = deep(node, 'extent');
  // Of several, the size is that of all together
  const size =
    pictures.length > 1 ? {} : sized(fromEmu(extent?.attrs['cx']), fromEmu(extent?.attrs['cy']));
  const drawn = pictures.filter(() => piece(PICTURE));
  // oxlint-disable-next-line oxc/no-map-spread -- each picture is made here
  return drawn.map(({ attrs }) => ({
    type: 'picture',
    // One at an address outside the file is not fetched: it would tell its owner who reads this
    part: relations.get(attrs['embed'] ?? attrs['link'] ?? attrs['id'] ?? '')?.part,
    alt,
    ...size,
  }));
}

/** A run: pieces of text with one look, and what else can stand between them. */
function runOf(run: XmlNode, base: TextLook, context: InlineContext): Inline[] {
  const about = inside(run, 'rPr');
  if (flag(about, 'vanish') === true) return [];
  const styled = inside(about, 'rStyle')?.attrs['val'];
  const look: TextLook = {
    ...base,
    ...(styled === undefined ? {} : context.styles.get(styled, 'character').text),
    ...lookOf(about),
  };
  const text = (written: string): Inline[] => [{ type: 'text', text: context.fit(written), look }];
  const read = (node: XmlNode): Inline[] => {
    const { name, attrs } = node;
    switch (name) {
      case 't': {
        const written = textOf(node);
        return text(attrs['space'] === 'preserve' ? written : written.trim());
      }
      case 'tab':
      case 'ptab': {
        return [{ type: 'tab' }];
      }
      case 'br':
      case 'cr': {
        // A page or a column ends: the paragraph sees to it
        return attrs['type'] === 'page' || attrs['type'] === 'column' ? [] : [{ type: 'break' }];
      }
      case 'noBreakHyphen': {
        return text('\u2011');
      }
      case 'softHyphen': {
        return text('\u00AD');
      }
      case 'sym': {
        const code = Number.parseInt(attrs['char'] ?? '', 16);
        return code > 0 && code <= 0xff_ff
          ? text(signOf(String.fromCodePoint(code), attrs['font']))
          : [];
      }
      case 'footnoteReference':
      case 'endnoteReference': {
        const note = context.note(
          name === 'footnoteReference' ? 'footnote' : 'endnote',
          attrs['id'] ?? '',
        );
        return note === undefined ? [] : [{ type: 'note', note }];
      }
      case 'ruby': {
        const over = inlinesOf(inside(node, 'rt'), {}, context)
          .map((inline) => (inline.type === 'text' ? inline.text : ''))
          .join('');
        return [{ type: 'ruby', base: inlinesOf(inside(node, 'rubyBase'), base, context), over }];
      }
      case 'drawing':
      case 'pict':
      case 'object': {
        return drawingOf(node, context);
      }
      case 'AlternateContent': {
        return chosen(node).flatMap(read);
      }
      default: {
        return [];
      }
    }
  };
  return elements(run).flatMap((node) => (context.piece() ? read(node) : []));
}

/** Two pieces with one look are one piece: Word cuts its text at every place it was ever edited. */
function joined(inlines: readonly Inline[]): Inline[] {
  const all: Inline[] = [];
  let key = '';
  inlines.forEach((inline) => {
    const last = all.at(-1);
    const own = inline.type === 'text' ? JSON.stringify(inline.look) : '';
    if (inline.type === 'text' && last?.type === 'text' && own === key)
      all[all.length - 1] = { ...last, text: last.text + inline.text };
    else all.push(inline);
    key = own;
  });
  return all;
}

function piecesOf(parent: XmlNode | undefined, look: TextLook, context: InlineContext): Inline[] {
  const read = (node: XmlNode): Inline[] => {
    const { name, attrs } = node;
    switch (name) {
      case 'r': {
        return runOf(node, look, context);
      }
      case 'hyperlink': {
        if (!context.piece(LINK)) return [];
        const children = piecesOf(node, look, context);
        const href = safeAddress(context.relations.get(attrs['id'] ?? '')?.address);
        const to = href === undefined ? attrs['anchor'] : undefined;
        return href === undefined && to === undefined
          ? children
          : [{ type: 'link', href, to, children: joined(children) }];
      }
      case 'bookmarkStart': {
        context.place(attrs['name'] ?? '');
        return [];
      }
      case 'oMath':
      case 'oMathPara': {
        return context.piece() ? [{ type: 'text', text: context.fit(mathText(node)), look }] : [];
      }
      case 'AlternateContent': {
        return chosen(node).flatMap(read);
      }
      case 'ins':
      case 'moveTo':
      case 'smartTag':
      case 'fldSimple':
      case 'customXml':
      case 'dir':
      case 'bdo':
      case 'sdt':
      case 'sdtContent': {
        return piecesOf(node, look, context);
      }
      default: {
        return [];
      }
    }
  };
  return elements(parent).flatMap(read);
}

/** What is in a paragraph, or in a part of one. What was deleted while changes were tracked is left out. */
export const inlinesOf = (
  parent: XmlNode | undefined,
  look: TextLook,
  context: InlineContext,
): Inline[] => joined(piecesOf(parent, look, context));

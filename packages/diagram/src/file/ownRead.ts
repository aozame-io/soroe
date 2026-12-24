/** Opens a drawing in the form of our own, which `ownWrite.ts` writes. */
import {
  LOOK,
  NO_ARROW,
  SKETCH_FILLS,
  TEXT_LOOK,
  type Arrow,
  type Datum,
  type Diagram,
  type End,
  type Flow,
  type Kept,
  type Look,
  type Page,
  type RichText,
  type Run,
  type Sketch,
  type TextLook,
  type Thing,
} from '../model';
import { isDataName } from './about';
import { DiagramError } from './error';
import { keptOf } from './readCell';
import { readRule } from './rules';
import { soundThings } from './sound';
import {
  type Read,
  box,
  color,
  flag,
  list,
  maybe,
  number,
  oneOf,
  partsOf,
  point,
  record,
  string,
  wrong,
} from './values';
import { elementsOf, parseXml, type XmlElement } from './xml';

/** What the first line of a file says it is. */
export const TYPE = 'soroe-diagram';
/**
 * Raised when a file is written that this version would read wrongly. What was written before is then changed into the
 * new form as it is opened, one version after the other.
 */
export const VERSION = 1;

const run: Read<Run> = (value, at) => {
  const { need, get } = partsOf(value, at);
  return {
    text: need('text', string),
    bold: get('bold', flag, undefined),
    italic: get('italic', flag, undefined),
    underline: get('underline', flag, undefined),
    strike: get('strike', flag, undefined),
    color: get('color', color, undefined),
    size: get('size', number, undefined),
  };
};
/** A text of one look is written as it is, and else as a list of its pieces. */
const richText: Read<RichText> = (value, at) =>
  typeof value === 'string' ? (value === '' ? [] : [{ text: value }]) : list(run)(value, at);

const sketch: Read<Sketch> = (value, at) => {
  const { get } = partsOf(value, at);
  return {
    fill: get('fill', oneOf(...SKETCH_FILLS), 'hachure'),
    gap: get('gap', number, undefined),
    angle: get('angle', number, undefined),
    weight: get('weight', number, undefined),
    jiggle: get('jiggle', number, undefined),
  };
};
const look: Read<Look> = (value, at) => {
  const { get } = partsOf(value, at);
  return {
    fill: get('fill', maybe(color), LOOK.fill),
    gradient: get('gradient', maybe(color), LOOK.gradient),
    gradientTo: get('gradientTo', oneOf('north', 'east', 'south', 'west'), LOOK.gradientTo),
    body: get('body', maybe(color), LOOK.body),
    stroke: get('stroke', maybe(color), LOOK.stroke),
    strokeWidth: get('strokeWidth', number, LOOK.strokeWidth),
    dash: get('dash', list(number), LOOK.dash),
    opacity: get('opacity', number, LOOK.opacity),
    rounded: get('rounded', flag, LOOK.rounded),
    shadow: get('shadow', flag, LOOK.shadow),
    sketch: get('sketch', maybe(sketch), LOOK.sketch),
  };
};
const inset: Read<TextLook['inset']> = (value, at) => {
  const { need } = partsOf(value, at);
  return {
    top: need('top', number),
    right: need('right', number),
    bottom: need('bottom', number),
    left: need('left', number),
  };
};
const textLook: Read<TextLook> = (value, at) => {
  const { get } = partsOf(value, at);
  return {
    size: get('size', number, TEXT_LOOK.size),
    family: get('family', string, TEXT_LOOK.family),
    color: get('color', color, TEXT_LOOK.color),
    bold: get('bold', flag, TEXT_LOOK.bold),
    italic: get('italic', flag, TEXT_LOOK.italic),
    underline: get('underline', flag, TEXT_LOOK.underline),
    strike: get('strike', flag, TEXT_LOOK.strike),
    align: get('align', oneOf('left', 'center', 'right'), TEXT_LOOK.align),
    valign: get('valign', oneOf('top', 'middle', 'bottom'), TEXT_LOOK.valign),
    wraps: get('wraps', flag, TEXT_LOOK.wraps),
    sideways: get('sideways', flag, TEXT_LOOK.sideways),
    back: get('back', maybe(color), TEXT_LOOK.back),
    beside: get('beside', point, TEXT_LOOK.beside),
    inset: get('inset', inset, TEXT_LOOK.inset),
  };
};
const end: Read<End> = (value, at) => {
  const { get } = partsOf(value, at);
  return {
    thing: get('thing', string, undefined),
    at: get('at', point, undefined),
    point: get('point', point, undefined),
  };
};
const flow: Read<Flow> = (value, at) => {
  const { get } = partsOf(value, at);
  return {
    as: get('as', oneOf('dash', 'dot', 'ring'), 'dash'),
    reverse: get('reverse', flag, false),
    time: get('time', number, undefined),
    count: get('count', number, undefined),
    size: get('size', number, undefined),
  };
};
const arrow: Read<Arrow> = (value, at) => {
  const { get } = partsOf(value, at);
  return {
    head: get('head', string, NO_ARROW.head),
    size: get('size', number, NO_ARROW.size),
    filled: get('filled', flag, NO_ARROW.filled),
  };
};
const size: Read<{ width: number; height: number }> = (value, at) => {
  const { need } = partsOf(value, at);
  return { width: need('width', number), height: need('height', number) };
};

const xml: Read<XmlElement> = (value, at) => {
  try {
    return parseXml(string(value, at));
  } catch (error) {
    throw error instanceof DiagramError ? error : wrong(at, 'XML');
  }
};
/** The cell of a thing that came from a `.drawio` file, for the way back there. */
const kept: Read<Kept | undefined> = (value, at) => {
  const found = keptOf(xml(value, at));
  if (found === undefined) throw wrong(at, 'a cell');
  return found;
};

const datum: Read<Datum> = (value, at) => {
  const [name = '', said, ...more] = list(string)(value, at);
  if (said === undefined || more.length > 0) throw wrong(at, 'a name and a value');
  if (!isDataName(name)) throw wrong(at, 'a name that data can have, and a value');
  return { name, value: said };
};
/** Each name once: in a `.drawio` file there is no place for a second. */
const data: Read<Datum[]> = (value, at) => {
  const found = list(datum)(value, at);
  if (new Set(found.map(({ name }) => name)).size < found.length)
    throw wrong(at, 'a list with each name once');
  return found;
};

type Pictures = Readonly<Record<string, string>>;
/** Only a picture that is in the file: an address would be fetched by whoever opens it. */
const picture: Read<string> = (value, at) => {
  const found = string(value, at);
  if (!/^data:image\/[\w.+-]+[;,]/u.test(found)) throw wrong(at, 'a picture as a data: address');
  return found;
};
const pictureOf =
  (pictures: Pictures): Read<string | undefined> =>
  (value, at) => {
    const name = string(value, at);
    if (!Object.hasOwn(pictures, name)) throw wrong(at, 'the name of one of the pictures');
    return pictures[name];
  };

const thing =
  (pictures: Pictures): Read<Thing> =>
  (value, at) => {
    const { need, get } = partsOf(value, at);
    const kind = need('kind', oneOf('layer', 'shape', 'line'));
    const common = {
      id: need('id', string),
      parent: get('parent', string, undefined),
      text: get('text', richText, []),
      hidden: get('hidden', flag, false),
      locked: get('locked', flag, false),
      unruled: get('unruled', flag, undefined),
      kept: get('drawio', kept, undefined),
      link: get('link', string, undefined),
      tooltip: get('tooltip', string, undefined),
      data: get('data', data, undefined),
      placeholders: get('placeholders', flag, undefined),
    };
    if (kind === 'layer') return { ...common, kind };
    const looks = { look: get('look', look, LOOK), textLook: get('textLook', textLook, TEXT_LOOK) };
    if (kind === 'line')
      return {
        ...common,
        ...looks,
        kind,
        from: need('from', end),
        to: need('to', end),
        via: get('via', list(point), []),
        route: get('route', oneOf('straight', 'orthogonal', 'around'), 'straight'),
        curved: get('curved', flag, false),
        start: get('start', arrow, NO_ARROW),
        end: get('end', arrow, NO_ARROW),
        flow: get('flow', flow, undefined),
        textAt: get('textAt', point, { x: 0, y: 0 }),
        textBy: get('textBy', point, { x: 0, y: 0 }),
      };
    return {
      ...common,
      ...looks,
      kind,
      shape: need('shape', string),
      box: need('box', box),
      rotation: get('rotation', number, 0),
      flipX: get('flipX', flag, false),
      flipY: get('flipY', flag, false),
      params: get('params', record(number), {}),
      image: get('image', pictureOf(pictures), undefined),
      container: get('container', flag, false),
      collapsed: get('collapsed', flag, false),
      foldable: get('foldable', flag, false),
      otherSize: get('otherSize', size, undefined),
      placed: get('placed', point, undefined),
    };
  };

/** The page of a `.drawio` file without its things. */
const keptPage: Read<Page['kept']> = (value, at) => {
  const page = xml(value, at);
  const [model] = elementsOf(page, 'mxGraphModel');
  if (page.name !== 'diagram' || model === undefined) throw wrong(at, 'a page');
  return { page, model, root: undefined };
};
const page =
  (pictures: Pictures): Read<Page> =>
  (value, at) => {
    const { need, get } = partsOf(value, at);
    return {
      id: need('id', string),
      name: need('name', string),
      things: soundThings(need('things', list(thing(pictures)))),
      grid: get('grid', flag, true),
      gridSize: Math.max(1, get('gridSize', number, 10)),
      background: get('background', color, undefined),
      math: get('math', flag, undefined),
      rules: get('rules', list(readRule), undefined),
      kept: get('drawio', keptPage, undefined),
    };
  };

/** Whether the text looks like a file of our own form, and not like XML. */
export const isOwn = (text: string): boolean => text.trimStart().startsWith('{');

/** Reads the text of a file of our own form. Throws a `DiagramError` that says where the text is wrong. */
export function readOwn(source: string): Diagram {
  let file: unknown;
  try {
    file = JSON.parse(source);
  } catch (error) {
    throw new DiagramError('the drawing is damaged', { cause: error });
  }
  const { need, get } = partsOf(file, '');
  need('type', oneOf(TYPE));
  const version = need('version', number);
  if (version > VERSION)
    throw new DiagramError('the drawing was made by a later version', { isNewer: true });
  if (version !== VERSION) throw wrong('version', String(VERSION));
  const pages = need('pages', list(page(get('pictures', record(picture), {}))));
  if (pages.length === 0) throw wrong('pages', 'a list of at least one page');
  return { pages, kept: get('drawio', xml, undefined), format: 'json' };
}

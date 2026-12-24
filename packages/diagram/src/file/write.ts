/**
 * Writes a drawing as a `.drawio` file. A thing that came from a file is written as the cell it was, with only
 * those parts changed that now read differently: what we do not know of stays as it is.
 */
import { sameBox, samePoint, type Point } from '../canvas/geometry';
import { tidy } from '../canvas/marks';
import type { Diagram, End, Line, Page, RichText, Shape, TextLook, Thing } from '../model';
import { withAboutIn } from './about';
import { colorOf } from './color';
import { changesOf, entriesOf, type Entries } from './entries';
import { blank } from './fresh';
import { writeHtml } from './html';
import { styleOfNew } from './names';
import { geometryOf, readCell } from './readCell';
import { withRulesIn } from './rules';
import { strangeOf } from './strange';
import { NAME, parseStyle, patchStyle } from './style';
import { el, elementsOf, withAttrs, writeXml, type XmlElement, type XmlNode } from './xml';

const numbered = (value: number): string => String(tidy(value));
const pointAs = ({ x, y }: Point, as?: string): XmlElement =>
  el('mxPoint', { x: numbered(x), y: numbered(y), ...(as === undefined ? {} : { as }) });

const sameText = (a: RichText, b: RichText): boolean => JSON.stringify(a) === JSON.stringify(b);
const sameMaybe = (a: Point | undefined, b: Point | undefined): boolean =>
  a === undefined || b === undefined ? a === b : samePoint(a, b);
const samePoints = (a: readonly Point[], b: readonly Point[]): boolean =>
  a.length === b.length && a.every((point, at) => sameMaybe(point, b[at]));

/** The child of a geometry that says `as`, put in, replaced or taken away. */
function withChild(geometry: XmlElement, as: string, child: XmlElement | undefined): XmlElement {
  const others = geometry.children.filter(
    (node) => typeof node === 'string' || node.attrs['as'] !== as,
  );
  return { ...geometry, children: child === undefined ? others : [...others, child] };
}

function shapeGeometry(geometry: XmlElement, before: Shape, now: Shape): XmlElement {
  const { otherSize } = now;
  const isSame =
    before.otherSize?.width === otherSize?.width && before.otherSize?.height === otherSize?.height;
  const placed = placedGeometry(geometry, before, now);
  if (isSame) return placed;
  const other =
    otherSize === undefined
      ? undefined
      : el('mxRectangle', {
          x: numbered(now.box.x),
          y: numbered(now.box.y),
          width: numbered(otherSize.width),
          height: numbered(otherSize.height),
          as: 'alternateBounds',
        });
  return withChild(placed, 'alternateBounds', other);
}
function placedGeometry(geometry: XmlElement, before: Shape, now: Shape): XmlElement {
  if (sameBox(before.box, now.box) && sameMaybe(before.placed, now.placed)) return geometry;
  const { x, y, width, height } = now.box;
  const size = { width: numbered(width), height: numbered(height) };
  if (now.placed === undefined)
    return withAttrs(withChild(geometry, 'offset', undefined), {
      x: numbered(x),
      y: numbered(y),
      ...size,
      relative: undefined,
    });
  const at = { x: String(now.placed.x), y: String(now.placed.y), relative: '1' };
  return withChild(withAttrs(geometry, { ...size, ...at }), 'offset', pointAs({ x, y }, 'offset'));
}

function lineGeometry(geometry: XmlElement, before: Line, now: Line): XmlElement {
  let out = geometry;
  if (!samePoint(before.textAt, now.textAt))
    out = withAttrs(out, { x: String(now.textAt.x), y: String(now.textAt.y) });
  if (!samePoint(before.textBy, now.textBy))
    out = withChild(out, 'offset', pointAs(now.textBy, 'offset'));
  const ends: [string, End, End][] = [
    ['sourcePoint', before.from, now.from],
    ['targetPoint', before.to, now.to],
  ];
  for (const [as, was, is] of ends)
    if (!sameMaybe(was.point, is.point))
      out = withChild(out, as, is.point === undefined ? undefined : pointAs(is.point, as));
  if (samePoints(before.via, now.via)) return out;
  return withChild(
    out,
    'points',
    now.via.length === 0
      ? undefined
      : el(
          'Array',
          { as: 'points' },
          now.via.map((point) => pointAs(point)),
        ),
  );
}

/** The space around a text: one key for all sides and one more for each, so they are written together. */
const insetChanges = (before: TextLook, now: TextLook): Entries =>
  JSON.stringify(before.inset) === JSON.stringify(now.inset)
    ? {}
    : {
        spacing: '0',
        spacingTop: numbered(now.inset.top),
        spacingRight: numbered(now.inset.right),
        spacingBottom: numbered(now.inset.bottom),
        spacingLeft: numbered(now.inset.left),
      };

function styleFor(style: string, before: Thing, now: Thing): string {
  if (before.kind === 'layer' || now.kind === 'layer')
    return before.locked === now.locked
      ? style
      : patchStyle(style, { locked: now.locked ? '1' : undefined });
  const changes = {
    ...changesOf(entriesOf(before), entriesOf(now)),
    ...insetChanges(before.textLook, now.textLook),
  };
  if (before.kind !== 'shape' || now.kind !== 'shape' || before.shape === now.shape)
    return patchStyle(style, changes);
  // Another form: its name, and what the old form alone had, go
  const form = Object.fromEntries(parseStyle(styleOfNew(now.shape)));
  const gone = { [NAME]: undefined, shape: undefined, perimeter: undefined };
  return patchStyle(style, { ...gone, ...form, ...changes });
}

/** A cell alone has no place for a link or data: an `object` around it carries them, with its text and its id. */
function wrapped(cell: XmlElement, thing: Thing): XmlElement {
  const about = withAboutIn({}, {}, thing);
  if (Object.keys(about).length === 0) return cell;
  const inside = withAttrs(cell, { id: undefined, value: undefined });
  return el('object', { label: cell.attrs['value'] ?? '', ...about, id: thing.id }, [inside]);
}

function elementOf(thing: Thing): XmlElement {
  const kept = thing.kept ?? blank(thing);
  const before = readCell(kept);
  let { cell } = kept;
  let style = styleFor(cell.attrs['style'] ?? '', before, thing);
  const attrs: Record<string, string | undefined> = {};
  const owner: Record<string, string | undefined> = { id: thing.id };
  if (!sameText(before.text, thing.text)) {
    // A plain cell shows its text as it is written: one with parts of several looks has to become HTML
    const isHtml = parseStyle(style).get('html') === '1';
    const isPlain = !isHtml && thing.text.every((run) => Object.keys(run).length === 1);
    if (!isHtml && !isPlain) style = patchStyle(style, { html: '1' });
    owner[kept.around === undefined ? 'value' : 'label'] = isPlain
      ? thing.text.map((run) => run.text).join('')
      : writeHtml(thing.text);
  }
  if (style !== (cell.attrs['style'] ?? '')) attrs['style'] = style;
  if (before.parent !== thing.parent) attrs['parent'] = thing.parent;
  if (before.hidden !== thing.hidden) attrs['visible'] = thing.hidden ? '0' : undefined;
  if (thing.kind === 'line') {
    attrs['source'] = thing.from.thing;
    attrs['target'] = thing.to.thing;
  }
  if (thing.kind === 'shape' && before.kind === 'shape' && before.collapsed !== thing.collapsed)
    attrs['collapsed'] = thing.collapsed ? '1' : undefined;
  cell = withAttrs(cell, kept.around === undefined ? { ...owner, ...attrs } : attrs);
  const geometry = geometryOf(cell) ?? el('mxGeometry', { as: 'geometry' });
  const moved =
    thing.kind === 'shape' && before.kind === 'shape'
      ? shapeGeometry(geometry, before, thing)
      : thing.kind === 'line' && before.kind === 'line'
        ? lineGeometry(geometry, before, thing)
        : geometry;
  if (moved !== geometry)
    cell = {
      ...cell,
      children: [...cell.children.filter((node) => node !== geometry), moved],
    };
  if (kept.around === undefined) return wrapped(cell, thing);
  const inside = kept.around.children.map((node) => (node === kept.cell ? cell : node));
  const { attrs: own } = withAttrs(kept.around, owner);
  return { ...kept.around, attrs: withAboutIn(own, before, thing), children: inside };
}

function pageElement(page: Page): XmlElement {
  const kept = page.kept ?? {
    page: el('diagram', {}),
    model: el('mxGraphModel', {
      grid: '1',
      gridSize: '10',
      guides: '1',
      tooltips: '1',
      connect: '1',
      arrows: '1',
      fold: '1',
      page: '1',
      pageScale: '1',
      pageWidth: '827',
      pageHeight: '1169',
      math: '0',
      shadow: '0',
    }),
    root: undefined,
  };
  const known = new Set(page.things.map((thing) => thing.id));
  // Layers lie in one cell that is nothing itself. A page of our own has none until it is written
  const [top] = page.things;
  const hasTop =
    top?.kind === 'layer' &&
    top.parent === undefined &&
    page.things.some((thing) => thing.parent === top.id && thing.kind === 'layer');
  const base = known.has('0') ? newBase(known) : '0';
  const things = hasTop
    ? page.things
    : page.things.map((thing) =>
        thing.kind === 'layer' && thing.parent === undefined ? { ...thing, parent: base } : thing,
      );
  const strange = strangeOf(page);
  const behind = (element: XmlElement | undefined): XmlNode[] => {
    const found = strange.get(element) ?? [];
    // Two copies of one thing come from the same cell
    strange.delete(element);
    return found.flatMap((one) => ['\n', one]);
  };
  const rows: XmlNode[] = hasTop ? [] : ['\n', withRulesIn(el('mxCell', { id: base }), page.rules)];
  rows.push(...behind(undefined));
  // A line of the file for each thing: what changed can be seen in a version control system
  for (const thing of things) {
    const element = elementOf(thing);
    rows.push('\n', hasTop && thing === top ? withRulesIn(element, page.rules) : element);
    if (thing.kept !== undefined) rows.push(...behind(thing.kept.around ?? thing.kept.cell));
  }
  const root = el('root', kept.root?.attrs ?? {}, rows);
  const model = withAttrs(
    {
      ...kept.model,
      children: replaced(elementsOf(kept.model), kept.root, root),
    },
    {
      ...((kept.model.attrs['grid'] !== '0') === page.grid ? {} : { grid: page.grid ? '1' : '0' }),
      ...(Number(kept.model.attrs['gridSize'] ?? 10) === page.gridSize
        ? {}
        : { gridSize: numbered(page.gridSize) }),
      ...(colorOf(kept.model.attrs['background']) === page.background
        ? {}
        : { background: page.background }),
      ...((kept.model.attrs['math'] === '1') === (page.math === true)
        ? {}
        : { math: page.math === true ? '1' : '0' }),
    },
  );
  const inside = replaced(elementsOf(kept.page), kept.model, model);
  return withAttrs(el('diagram', kept.page.attrs, inside), { id: page.id, name: page.name });
}
/** The same elements with one of them changed, which comes first when it was not among them. */
const replaced = (
  all: readonly XmlElement[],
  before: XmlElement | undefined,
  now: XmlElement,
): XmlElement[] =>
  before !== undefined && all.includes(before)
    ? all.map((one) => (one === before ? now : one))
    : [now, ...all];
const newBase = (known: ReadonlySet<string>): string => {
  let id = 'base';
  while (known.has(id)) id += '-';
  return id;
};

/** The drawing as the text of a `.drawio` file, in its plain form. */
export function writeDrawio(diagram: Diagram): string {
  const file = diagram.kept ?? el('mxfile', { host: 'soroe' });
  const inside = elementsOf(file);
  const others = inside.filter((node) => node.name !== 'diagram');
  const first = inside.findIndex((node) => node.name === 'diagram');
  const ahead = first === -1 ? 0 : first;
  return writeXml(
    withAttrs(
      {
        ...file,
        children: [
          ...others.slice(0, ahead),
          ...diagram.pages.map(pageElement),
          ...others.slice(ahead),
        ],
      },
      {
        compressed: undefined,
        ...(file.attrs['pages'] === undefined ? {} : { pages: String(diagram.pages.length) }),
      },
    ),
  );
}

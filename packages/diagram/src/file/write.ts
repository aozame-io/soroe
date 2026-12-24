/**
 * Writes a drawing as a `.drawio` file. A thing that came from a file is written as the cell it was, with only
 * those parts changed that now read differently: what we do not know of stays as it is.
 */
import { sameBox, samePoint, type Point } from '../canvas/geometry';
import { tidy } from '../canvas/marks';
import type { Diagram, End, Line, Page, RichText, Shape, TextLook, Thing } from '../model';
import { colorOf } from './color';
import { changesOf, entriesOf, type Entries } from './entries';
import { blank } from './fresh';
import { writeHtml } from './html';
import { styleOfNew } from './names';
import { geometryOf, readCell } from './readCell';
import { NAME, parseStyle, patchStyle } from './style';
import { el, elementsOf, withAttrs, writeXml, type XmlElement } from './xml';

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
  if (kept.around === undefined) return cell;
  const inside = kept.around.children.map((node) => (node === kept.cell ? cell : node));
  return withAttrs({ ...kept.around, children: inside }, owner);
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
  const root = el('root', kept.root?.attrs ?? {}, [
    ...(hasTop ? [] : ['\n', el('mxCell', { id: base })]),
    // A line of the file for each thing: what changed can be seen in a version control system
    ...things.flatMap((thing) => ['\n', elementOf(thing)]),
  ]);
  const model = withAttrs(
    {
      ...kept.model,
      children: [root, ...elementsOf(kept.model).filter((node) => node.name !== 'root')],
    },
    {
      ...((kept.model.attrs['grid'] !== '0') === page.grid ? {} : { grid: page.grid ? '1' : '0' }),
      ...(Number(kept.model.attrs['gridSize'] ?? 10) === page.gridSize
        ? {}
        : { gridSize: numbered(page.gridSize) }),
      ...(colorOf(kept.model.attrs['background']) === page.background
        ? {}
        : { background: page.background }),
    },
  );
  return withAttrs(el('diagram', kept.page.attrs, [model]), { id: page.id, name: page.name });
}
const newBase = (known: ReadonlySet<string>): string => {
  let id = 'base';
  while (known.has(id)) id += '-';
  return id;
};

/** The drawing as the text of a `.drawio` file, in its plain form. */
export function writeDrawio(diagram: Diagram): string {
  const file = diagram.kept ?? el('mxfile', { host: 'soroe' });
  const others = elementsOf(file).filter((node) => node.name !== 'diagram');
  return writeXml(
    withAttrs(
      { ...file, children: [...diagram.pages.map(pageElement), ...others] },
      {
        compressed: undefined,
        ...(file.attrs['pages'] === undefined ? {} : { pages: String(diagram.pages.length) }),
      },
    ),
  );
}

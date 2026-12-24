/**
 * Writes a drawing in the form of our own: JSON with a line for each thing, so that a version control system shows what
 * changed. Only what is not as usual is written, which keeps the lines short.
 */
import type { Box, Point } from '../canvas/geometry';
import {
  LOOK,
  NO_ARROW,
  TEXT_LOOK,
  type Arrow,
  type Diagram,
  type End,
  type Page,
  type RichText,
  type Thing,
} from '../model';
import { TYPE, VERSION } from './ownRead';
import { ruleAs } from './rules';
import { elementsOf, writeXml, type XmlElement } from './xml';

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

/** What differs from the usual, or nothing when nothing does. `null` stands for none where there usually is one. */
function changed(now: object, usual: object): Record<string, unknown> | undefined {
  const before = new Map<string, unknown>(Object.entries(usual));
  const found = Object.entries(now)
    .filter(([name, value]) => !same(value, before.get(name)))
    .map(([name, value]: [string, unknown]): [string, unknown] => [name, value ?? null]);
  return found.length === 0 ? undefined : Object.fromEntries<unknown>(found);
}
const pair = ({ x, y }: Point): number[] => [x, y];
const pairMaybe = (point: Point | undefined): number[] | undefined =>
  point === undefined ? undefined : pair(point);
const four = ({ x, y, width, height }: Box): number[] => [x, y, width, height];
/** Left out when it is not set. */
const set = (value: boolean): true | undefined => (value ? true : undefined);
const some = <T>(value: readonly T[]): readonly T[] | undefined =>
  value.length === 0 ? undefined : value;

function textAs(text: RichText): unknown {
  const [only] = text;
  if (only === undefined) return undefined;
  return text.length === 1 && only.text !== '' && same(only, { text: only.text })
    ? only.text
    : text;
}
const endAs = ({ thing, at, point }: End): unknown => ({
  thing,
  at: pairMaybe(at),
  point: pairMaybe(point),
});
const arrowAs = (arrow: Arrow): unknown => changed(arrow, NO_ARROW);

function thingAs(thing: Thing, pictures: Pictures): unknown {
  const { kind, id, parent, text, hidden, locked, kept } = thing;
  const drawio = kept === undefined ? undefined : writeXml(kept.around ?? kept.cell);
  const common = {
    text: textAs(text),
    hidden: set(hidden),
    locked: set(locked),
    unruled: set(thing.unruled === true),
    link: thing.link,
    tooltip: thing.tooltip,
    data: some((thing.data ?? []).map(({ name, value }) => [name, value])),
    placeholders: set(thing.placeholders === true),
  };
  if (kind === 'layer') return { kind, id, parent, ...common, drawio };
  const { beside } = thing.textLook;
  const textLook = changed(
    { ...thing.textLook, beside: pair(beside) },
    { ...TEXT_LOOK, beside: pair(TEXT_LOOK.beside) },
  );
  const looks = { look: changed(thing.look, LOOK), textLook, drawio };
  if (kind === 'line') {
    const { textAt, textBy } = thing;
    return {
      kind,
      id,
      parent,
      from: endAs(thing.from),
      to: endAs(thing.to),
      via: some(thing.via.map(pair)),
      route: thing.route === 'straight' ? undefined : thing.route,
      curved: set(thing.curved),
      start: arrowAs(thing.start),
      end: arrowAs(thing.end),
      flow: thing.flow,
      ...common,
      textAt: textAt.x === 0 && textAt.y === 0 ? undefined : pair(textAt),
      textBy: textBy.x === 0 && textBy.y === 0 ? undefined : pair(textBy),
      ...looks,
    };
  }
  return {
    kind,
    id,
    parent,
    shape: thing.shape,
    box: four(thing.box),
    ...common,
    rotation: thing.rotation === 0 ? undefined : thing.rotation,
    flipX: set(thing.flipX),
    flipY: set(thing.flipY),
    params: changed(thing.params, {}),
    image: thing.image === undefined ? undefined : pictures.nameOf(thing.image),
    container: set(thing.container),
    collapsed: set(thing.collapsed),
    foldable: set(thing.foldable),
    otherSize: thing.otherSize,
    placed: pairMaybe(thing.placed),
    ...looks,
  };
}

/** A short name that goes by what is in the text: the same picture has the same name in every file. */
function nameFor(text: string): string {
  let [a, b] = [0xde_ad_be_ef, 0x41_c6_ce_57];
  for (let i = 0; i < text.length; i += 1) {
    const code = text.codePointAt(i) ?? 0;
    a = Math.imul(a ^ code, 2_654_435_761);
    b = Math.imul(b ^ code, 1_597_334_677);
  }
  return [a, b].map((half) => (half >>> 0).toString(36)).join('');
}
type Pictures = {
  readonly nameOf: (picture: string) => string;
  readonly all: () => [string, string][];
};
/** Each picture once, however often it is used. */
function pictureStore(): Pictures {
  const names = new Map<string, string>();
  const taken = new Set<string>();
  return {
    nameOf(picture) {
      const before = names.get(picture);
      if (before !== undefined) return before;
      let name = nameFor(picture);
      while (taken.has(name)) name += '-';
      taken.add(name);
      names.set(picture, name);
      return name;
    },
    all: () => [...names].map(([picture, name]) => [name, picture]),
  };
}

const without = (element: XmlElement, name: string): XmlElement => ({
  ...element,
  children: elementsOf(element).filter((one) => one.name !== name),
});

/** The parts of an object with a line for each, some of them with lines inside. */
const lines = (parts: readonly (string | undefined)[], indent: string): string =>
  `{\n${parts
    .filter((part) => part !== undefined)
    .map((part) => `${indent}  ${part}`)
    .join(',\n')}\n${indent}}`;
const part = (name: string, value: unknown): string | undefined =>
  value === undefined ? undefined : `${JSON.stringify(name)}: ${JSON.stringify(value)}`;

function pageAs(page: Page, pictures: Pictures): string {
  const { kept } = page;
  const drawio =
    kept === undefined
      ? undefined
      : writeXml({ ...kept.page, children: [without(kept.model, 'root')] });
  const things = page.things.map((thing) => `        ${JSON.stringify(thingAs(thing, pictures))}`);
  return lines(
    [
      part('id', page.id),
      part('name', page.name),
      part('grid', page.grid ? undefined : false),
      part('gridSize', page.gridSize === 10 ? undefined : page.gridSize),
      part('background', page.background),
      part('math', page.math === true ? true : undefined),
      part('rules', page.rules?.map(ruleAs)),
      part('drawio', drawio),
      `"things": [\n${things.join(',\n')}\n      ]`,
    ],
    '    ',
  );
}

/** The drawing as the text of a file of our own form. */
export function writeOwn(diagram: Diagram): string {
  const pictures = pictureStore();
  const pages = diagram.pages.map((page) => pageAs(page, pictures));
  const all = pictures.all().map(([name, picture]) => part(name, picture));
  return `${lines(
    [
      part('type', TYPE),
      part('version', VERSION),
      part(
        'drawio',
        diagram.kept === undefined ? undefined : writeXml(without(diagram.kept, 'diagram')),
      ),
      `"pages": [${pages.join(', ')}]`,
      all.length === 0 ? undefined : `"pictures": ${lines(all, '  ')}`,
    ],
    '',
  )}\n`;
}

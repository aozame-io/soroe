/** Flowcharts of Mermaid: `A[Start] --> B{Is it?}`. */
import { bare, cannotRead, lineAt } from './lines';
import { directionOf, drafting, type Draft, type Sketch, type SketchLook } from './sketch';
import { classes, labelOf, lookIn, type Classes } from './words';

type Bracket = readonly [open: string, close: string, shape: string, flipped?: boolean];
/** The longer ones first: `[(` begins with `[`. */
const BRACKETS: readonly Bracket[] = [
  ['(((', ')))', 'doubleEllipse'],
  ['((', '))', 'circle'],
  ['([', '])', 'terminator'],
  ['(-', '-)', 'ellipse'],
  ['(', ')', 'roundedRectangle'],
  ['[[', ']]', 'process'],
  ['[(', ')]', 'cylinder'],
  ['[/', '/]', 'parallelogram'],
  ['[/', String.raw`\]`, 'trapezoid'],
  ['[\\', String.raw`\]`, 'parallelogram', true],
  ['[\\', '/]', 'manualOperation'],
  ['[', ']', 'rectangle'],
  ['{{', '}}', 'hexagon'],
  ['{', '}', 'rhombus'],
  ['>', ']', 'step'],
];
/** The names in `A@{ shape: … }`, by our form. */
const NAMED: Readonly<Record<string, string>> = {
  card: 'card notch-rect notched-rectangle',
  cloud: 'cloud bang',
  collate: 'collate hourglass',
  curlyBracket: 'brace brace-l comment braces brace-r',
  parallelogram: 'lean-r in-out lean-right lean-l lean-left out-in',
  cylinder:
    'cyl cylinder database db h-cyl das horizontal-cylinder lin-cyl disk lined-cylinder datastore data-store',
  rhombus: 'diam decision diamond question',
  delay: 'delay half-rounded-rectangle',
  display: 'curv-trap curved-trapezoid display',
  internalStorage: 'win-pane internal-storage window-pane',
  document: 'doc document lin-doc lined-document tag-doc tagged-document',
  multiDocument: 'docs documents st-doc stacked-document',
  roundedRectangle: 'rounded event',
  triangle: 'tri extract triangle',
  folder: 'folder directory',
  loopLimit: 'notch-pent loop-limit notched-pentagon',
  manualInput: 'sl-rect manual-input sloped-rectangle',
  manualOperation:
    'trap-t inv-trapezoid manual trapezoid-top flip-tri flipped-triangle manual-file',
  trapezoid: 'trap-b priority trapezoid trapezoid-bottom',
  tape: 'flag paper-tape',
  person: 'person',
  hexagon: 'hex hexagon prepare',
  circle: 'circle circ sm-circ small-circle start f-circ filled-circle junction',
  doubleEllipse: 'dbl-circ double-circle fr-circ framed-circle stop',
  dataStorage: 'bow-rect bow-tie-rectangle stored-data',
  process:
    'fr-rect framed-rectangle subproc subprocess subroutine lin-rect lin-proc lined-process lined-rectangle shaded-process',
  sumEllipse: 'cross-circ crossed-circle summary',
  terminator: 'stadium pill terminal',
  text: 'text',
};
const SHAPES = new Map(
  Object.entries(NAMED).flatMap(([shape, names]) => names.split(' ').map((name) => [name, shape])),
);

const ID = /[\p{L}\p{N}_$#*+!?/]+(?:[-.:](?=[\p{L}\p{N}_])[\p{L}\p{N}_]+)*/uy;
const WEARS = /:::(?<name>[\w-]+)/uy;
const PROPS = /@\{(?<props>(?:[^"}]|"[^"]*")*)\}/uy;
/** With the name of the line before it, `e1@-->`. */
const LINK =
  /(?:[\w-]+@(?=[<ox]?[-=~]))?(?<start>[<ox](?=[-=]))?(?:(?<hidden>~~~+)|--+(?<end>[->xo])|==+(?<thickEnd>[=>xo])|-\.+-(?<dotEnd>[>xo])?)/uy;
/** One with its text in the middle: `-- yes -->`. */
const TOLD =
  /(?:[\w-]+@(?=[<ox]?[-=]))?(?<start>[<ox](?=[-=]))?(?:--(?<text>[^\n]+?)--+(?<end>[->xo])|==(?<thick>[^\n]+?)==+(?<thickEnd>[=>xo])|-\.(?<dots>[^\n]+?)\.+-(?<dotEnd>[>xo])?)/uy;
const PIPED = /\s*\|(?<text>"[^"]*"|[^|]*)\|/uy;
const HEADS: Readonly<Record<string, string>> = {
  '<': 'classic',
  '>': 'classic',
  o: 'oval',
  x: 'cross',
};
const headOf = (sign: string | undefined): string => HEADS[sign ?? ''] ?? 'none';

type Groups = Readonly<Record<string, string | undefined>>;

/** Goes through the text from place to place. */
function reader(text: string) {
  let at = 0;
  return {
    take(pattern: RegExp): Groups | undefined {
      pattern.lastIndex = at;
      const match = pattern.exec(text);
      if (match === null) return undefined;
      at = pattern.lastIndex;
      return { ...match.groups, whole: match[0] };
    },
    /** What stands between two signs. A text in quotes may have the second one in it. */
    between(open: string, close: string): string | undefined {
      if (!text.startsWith(open, at)) return undefined;
      const start = at + open.length;
      const quoted = /\s*"[^"]*"\s*/uy;
      quoted.lastIndex = start;
      const end = quoted.test(text) ? quoted.lastIndex : text.indexOf(close, start);
      if (end < 0 || !text.startsWith(close, end)) return undefined;
      const inner = text.slice(start, end);
      // Without quotes it ends with its line, and at the first bracket of its kind
      if (!inner.includes('"') && /[\n\]]/u.test(inner)) return undefined;
      at = end + close.length;
      return inner;
    },
    isDone: (): boolean => at >= text.length,
    fail: (): Error => cannotRead(lineAt(text, at), text.slice(at).split('\n')[0] ?? ''),
  };
}
type Reader = ReturnType<typeof reader>;

const SPACE = /[^\S\n]*/uy;
const END = /[^\S\n]*(?:;|\n|$)\s*/uy;

/** `shape: rect, label: "Text"` */
function readProps(draft: Draft, id: string, props: string): void {
  const values = new Map(
    [...props.matchAll(/(?<key>\w+)\s*:\s*(?<value>"[^"]*"|[^,\n]+)/gu)].map(({ groups }) => [
      groups?.['key'],
      groups?.['value']?.trim() ?? '',
    ]),
  );
  const label = values.get('label');
  const shape = SHAPES.get(labelOf(values.get('shape') ?? ''));
  // Those of a line say how it moves
  if (label === undefined && shape === undefined && !values.has('shape')) return;
  draft.node(id, {
    ...(label === undefined ? {} : { label: labelOf(label) }),
    ...(shape === undefined ? {} : { shape }),
  });
}

function readNode(from: Reader, draft: Draft, looks: Classes): string | undefined {
  const id = from.take(ID)?.['whole'];
  if (id === undefined) return undefined;
  const props = from.take(PROPS)?.['props'];
  if (props === undefined) {
    draft.node(id);
    for (const [open, close, shape, flipped] of BRACKETS) {
      const label = from.between(open, close);
      if (label === undefined) continue;
      draft.node(id, { label: labelOf(label), shape, flipped });
      break;
    }
  } else readProps(draft, id, props);
  const name = from.take(WEARS)?.['name'];
  if (name !== undefined) looks.wear(id, name);
  return id;
}

/** `A & B` */
function readNodes(from: Reader, draft: Draft, looks: Classes): string[] {
  const ids: string[] = [];
  do {
    from.take(SPACE);
    const id = readNode(from, draft, looks);
    if (id === undefined) throw from.fail();
    ids.push(id);
    from.take(SPACE);
  } while (from.take(/&/uy) !== undefined);
  return ids;
}

type Link = Omit<Draft['edges'][number], 'from' | 'to'>;
function readLink(from: Reader): Link | undefined {
  const link = from.take(LINK) ?? from.take(TOLD);
  if (link === undefined) return undefined;
  const { start, end, thickEnd, dotEnd, hidden, text, thick, dots, whole = '' } = link;
  const label = from.take(PIPED)?.['text'] ?? text ?? thick ?? dots ?? '';
  const look: SketchLook = {
    ...(thickEnd === undefined ? {} : { strokeWidth: 3 }),
    ...(/^(?:[\w-]+@)?[<ox]?-\./u.test(whole) ? { dash: [3, 3] } : {}),
  };
  return {
    label: labelOf(label),
    start: headOf(start),
    end: headOf(end ?? thickEnd ?? dotEnd),
    look,
    hidden: hidden !== undefined,
  };
}

/** `linkStyle 0,2 stroke:red` or `linkStyle default …` */
function restyled(draft: Draft, styles: readonly (readonly [string, string])[]): void {
  for (const [which, style] of styles) {
    const numbers = which === 'default' ? draft.edges.keys() : which.split(',').map(Number);
    for (const i of numbers) {
      const edge = draft.edges[i];
      if (edge !== undefined)
        draft.edges[i] = { ...edge, look: { ...edge.look, ...lookIn(style) } };
    }
  }
}

const HEADER = /\s*(?:flowchart(?:-elk)?|graph)\b[^\S\n]*(?<to>TB|TD|BT|LR|RL)?/uy;
const DIRECTION = /direction\s+(?<to>TB|TD|BT|LR|RL)\b/uy;
const GROUP = /subgraph(?:[^\S\n]+(?<title>[^\n;]*))?/uy;
const ABOUT_LOOKS = /(?:classDef|class|style)[^\S\n]+[^\n]*/uy;
const LINK_STYLE = /linkStyle\s+(?<which>default|[\d,\s]+?)\s+(?<style>[^\n;]+)/uy;
const PASSED = /(?:click|href|accTitle|accDescr)\b[^\n]*/uy;

export function readFlow(whole: string): Sketch {
  const from = reader(bare(whole));
  const draft = drafting();
  const looks = classes();
  const styles: [string, string][] = [];
  draft.turn(directionOf(from.take(HEADER)?.['to']) ?? 'down');
  from.take(END);

  const readGroup = (title: string): void => {
    const found = /^(?<id>[^\s["]+)\s*(?:\[(?<label>.*)\])?$/u.exec(title.trim())?.groups;
    const id = found?.['id'] ?? labelOf(title);
    draft.openGroup(
      id === '' ? `group ${String(draft.groups.size)}` : id,
      labelOf(found?.['label'] ?? id),
    );
  };
  const readChain = (): void => {
    let before = readNodes(from, draft, looks);
    for (let link = readLink(from); link !== undefined; link = readLink(from)) {
      const next = readNodes(from, draft, looks);
      for (const a of before) for (const b of next) draft.edges.push({ ...link, from: a, to: b });
      before = next;
    }
  };
  while (!from.isDone()) {
    const group = from.take(GROUP);
    const to = group === undefined ? directionOf(from.take(DIRECTION)?.['to']) : undefined;
    if (group !== undefined) readGroup(group['title'] ?? '');
    else if (to !== undefined) draft.turn(to);
    else if (from.take(/end\b(?=[^\S\n]*(?:;|\n|$))/uy) === undefined) {
      const about = from.take(ABOUT_LOOKS)?.['whole'];
      const style = about === undefined ? from.take(LINK_STYLE) : undefined;
      if (about !== undefined) looks.read(about);
      else if (style !== undefined) styles.push([style['which'] ?? '', style['style'] ?? '']);
      else if (from.take(PASSED) === undefined) readChain();
    } else {
      if (!draft.closeGroup()) throw from.fail();
    }
    if (from.take(END) === undefined) throw from.fail();
  }
  for (const [id, look] of looks.looksOf(draft.nodes.keys())) draft.node(id, { look });
  restyled(draft, styles);
  return draft.finish();
}

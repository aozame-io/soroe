/** Reads a sequence diagram of Mermaid. */
import { colorOf } from '../file/color';
import { bare, readLines } from './lines';
import type { Company, Player, Script, Step } from './script';
import { labelOf } from './words';

/** The arrows by how they are written, with what stands at their ends. `--` in place of `-` dashes them. */
const HEADS: Readonly<Record<string, readonly [start: string, end: string]>> = {
  '<<->>': ['block', 'block'],
  '->>': ['none', 'block'],
  '->': ['none', 'none'],
  '-)': ['none', 'open'],
  '-x': ['none', 'cross'],
};
/** `-x` comes last: it can be a part of a name, as in `a-xray->>b`. */
const ARROWS = [/<<--?>>|--?>>|--?>|--?\)/u, /--?x/u] as const;

const FIGURES: Readonly<Record<string, string>> = {
  actor: 'person',
  boundary: 'umlBoundary',
  control: 'umlControl',
  entity: 'umlEntity',
  database: 'cylinder',
  collections: 'multiDocument',
  queue: 'dataStorage',
};
const valueIn = (config: string, key: string): string | undefined =>
  new RegExp(String.raw`["']?\b${key}["']?\s?:\s?["'](?<value>[^"']*)["']`, 'u').exec(config)
    ?.groups?.['value'];

type Sides = { from: string; arrow: string; to: string };
function sidesOf(text: string): Sides | undefined {
  for (const pattern of ARROWS) {
    const found = pattern.exec(text);
    if (found === null) continue;
    const [arrow] = found;
    const sides = {
      from: text.slice(0, found.index).trim(),
      arrow,
      to: text.slice(found.index + arrow.length).trim(),
    };
    if (sides.from !== '' && sides.to.replace(/^[+-]/u, '').trim() !== '') return sides;
  }
  return undefined;
}

/** A color, if the first word is one, and the rest. */
function painted(text: string): { fill: string | undefined; rest: string } {
  const word = /^(?:(?:rgb|hsl)a?\([^)]*\)|[^\s(]+)/iu.exec(text)?.[0] ?? '';
  const isName = /^[a-z]+$/iu.test(word);
  // Any word could be the name of a color. Mermaid asks the browser, and there may be none here
  if (word === '' || (isName && !NAMES.has(word.toLowerCase())))
    return { fill: undefined, rest: text };
  const fill = word.toLowerCase() === 'transparent' ? undefined : colorOf(word);
  const isColor = fill !== undefined || word.toLowerCase() === 'transparent';
  return isColor ? { fill, rest: text.slice(word.length).trim() } : { fill, rest: text };
}
const NAMES: ReadonlySet<string> = new Set(
  (
    'transparent aqua aquamarine azure beige black blue brown coral cyan gold gray green grey indigo ivory khaki ' +
    'lavender lightblue lightcyan lightgray lightgreen lightgrey lightpink lightyellow lime linen magenta maroon mint ' +
    'navy olive orange orchid pink plum purple red salmon silver skyblue snow tan teal tomato turquoise violet wheat ' +
    'white yellow'
  ).split(' '),
);

/** Who takes part, in the order that they are named in. */
function cast() {
  const players = new Map<string, Player>();
  const companies: (Company & { players: string[] })[] = [];
  let isInCompany = false;
  return {
    /** Told of again, one keeps what is known. */
    add: (id: string, what: Partial<Player> = {}): void => {
      if (!players.has(id) && isInCompany) companies.at(-1)?.players.push(id);
      players.set(id, { ...(players.get(id) ?? { id, label: labelOf(id) }), ...what });
    },
    openCompany: (label: string, fill: string | undefined): void => {
      companies.push({ label, fill, players: [] });
      isInCompany = true;
    },
    /** `false` where none is open. */
    closeCompany: (): boolean => {
      const wasIn = isInCompany;
      isInCompany = false;
      return wasIn;
    },
    all: () => ({ players: [...players.values()], companies }),
  };
}

/** The numbers before the messages, from `autonumber` on. */
function counter() {
  let [now, by] = [1, 1];
  let isOn = false;
  return {
    set(what: string): void {
      isOn = what !== 'off';
      const [start, step] = what.split(' ').map(Number);
      if (start !== undefined && start > 0) now = start;
      if (step !== undefined && step > 0) by = step;
    },
    before(label: string): string {
      if (!isOn) return label;
      const number = String(now);
      now += by;
      return label === '' ? number : `${number}. ${label}`;
    },
  };
}

export function readSequence(whole: string): Script {
  const { add, openCompany, closeCompany, all } = cast();
  const numbers = counter();
  const steps: Step[] = [];
  let depth = 0;

  const player = (kind: string, rest: string): string => {
    const [, id = '', config = '', alias] =
      /^([^@]+?)\s?(?:@\s?(\{.*\}))?(?:\s?\bas\s(.+))?$/u.exec(rest) ?? [];
    const name = alias ?? valueIn(config, 'alias');
    const figure = FIGURES[valueIn(config, 'type') ?? kind.toLowerCase()];
    add(id.trim(), { ...(name === undefined ? {} : { label: labelOf(name) }), figure });
    return id.trim();
  };

  readLines(bare(whole), [
    [
      /^(?<creates>create )?(?<kind>participant|actor) (?<rest>.+)$/iu,
      ({ creates, kind = '', rest = '' }) => {
        const id = player(kind, rest);
        if (id === '') return null;
        if (creates !== undefined) steps.push({ kind: 'comes', id });
        return true;
      },
    ],
    [/^destroy (?<id>.+)$/iu, ({ id = '' }) => steps.push({ kind: 'goes', id })],
    [
      /^(?<word>activate|deactivate) (?<id>.+)$/iu,
      ({ word = '', id = '' }) => {
        add(id);
        steps.push({ kind: 'work', id, begins: word.toLowerCase() === 'activate' });
      },
    ],
    [
      /^note (?<side>left of|right of|over) (?<of>[^:]+):(?<text>.*)$/iu,
      ({ side = '', of = '', text = '' }) => {
        const names = of.split(',').map((name) => name.trim());
        for (const name of names) add(name);
        const where = side.toLowerCase();
        steps.push({
          kind: 'note',
          side: where === 'over' ? 'over' : where === 'left of' ? 'left' : 'right',
          of: names,
          label: labelOf(text),
        });
      },
    ],
    [/^autonumber\b ?(?<what>.*)$/iu, ({ what = '' }) => numbers.set(what)],
    [
      /^box\b ?(?<text>.*)$/iu,
      ({ text = '' }) => {
        const { fill, rest } = painted(text);
        openCompany(labelOf(rest), fill);
      },
    ],
    [
      /^rect\b ?(?<text>.*)$/iu,
      ({ text = '' }) => {
        depth += 1;
        steps.push({ kind: 'open', word: '', label: '', fill: painted(text).fill ?? 'none' });
      },
    ],
    [
      /^(?<word>loop|alt|opt|par|par_over|critical|break)(?: (?<text>.*))?$/iu,
      ({ word = '', text = '' }) => {
        depth += 1;
        const name = word.toLowerCase().replace('_over', '');
        steps.push({ kind: 'open', word: name, label: labelOf(text) });
      },
    ],
    [
      /^(?:else|and|option)(?: (?<text>.*))?$/iu,
      ({ text = '' }) => {
        if (depth === 0) return null;
        return steps.push({ kind: 'part', label: labelOf(text) });
      },
    ],
    [
      /^end$/iu,
      () => {
        if (closeCompany()) return true;
        if (depth === 0) return null;
        depth -= 1;
        return steps.push({ kind: 'close' });
      },
    ],
    [/^(?:accTitle|accDescr|title|links?|properties|details)(?: |:|$)/u, () => undefined],
    [
      /^(?<sides>[^:]+)(?::(?<text>.*))?$/u,
      ({ sides: written = '', text = '' }) => {
        const sides = sidesOf(written);
        if (sides === undefined) return null;
        const { from, arrow } = sides;
        const sign = /^[+-]/u.exec(sides.to)?.[0];
        const to = sides.to.slice(sign?.length ?? 0).trim();
        add(from);
        add(to);
        const [start, end] = HEADS[arrow.replace('--', '-')] ?? ['none', 'none'];
        steps.push({
          kind: 'message',
          from,
          to,
          label: numbers.before(labelOf(text)),
          start,
          end,
          isDashed: arrow.includes('--'),
          begins: sign === '+',
          ends: sign === '-',
        });
        return true;
      },
    ],
  ]);
  // What is still open ends with the text
  while (depth > 0) {
    depth -= 1;
    steps.push({ kind: 'close' });
  }
  return { ...all(), steps };
}

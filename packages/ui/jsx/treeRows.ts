/** Which rows of a tree are drawn now, and which are left as they are. There can be thousands. */
import { shownItems, type Shown, type TreeItem } from './treeNav';

/** New rows drawn at first: more than fit on a screen, and few enough for one frame. */
const AT_FIRST = 100;
/** New rows drawn in each round after it, a few frames long. */
const AFTER = 300;
/** Rows drawn on either side of the one the Tab key comes to. */
const AROUND = 50;

type ShownRows<T extends TreeItem> = {
  list: Shown<T>[];
  open: ReadonlySet<string>;
  places: ReadonlyMap<string, number>;
};

/** Something drawn, or how many rows are left out there for now. */
export type Part<V> = V | number;

export type RowState = { open: boolean; selected: boolean; current: boolean };

type Draw<T extends TreeItem, V> = {
  selected: string | undefined;
  /** The row the Tab key comes to. */
  at: string | undefined;
  row: (row: Shown<T>, state: RowState) => V;
  /** Draws what is in an open item. */
  group: (id: string, parts: Part<V>[]) => V;
  /** Draws the line in an open item whose content is on its way. Undefined: there is none. */
  line?: ((row: Shown<T>) => V | undefined) | undefined;
  /** While this is the same, a row with the same state is too. */
  by: unknown;
};

type KeptRow<V> = RowState & { from: Shown; by: unknown; view: V };
type KeptLine<V> = { from: Shown; by: unknown; view: V | undefined };
type KeptGroup<V> = { parts: Part<V>[]; view: V };

export type TreeRows<T extends TreeItem, V> = {
  /** The items that show. The same list until the tree or what is open changes. */
  shown: (
    items: readonly T[],
    expanded: readonly string[],
    hasFailed?: (item: T) => boolean,
  ) => ShownRows<T>;
  /**
   * The parts of the top level. A row that is on the page stays there, and what did not change is
   * the same object as before, which every framework then leaves alone.
   */
  draw: (rows: ShownRows<T>, by: Draw<T, V>) => { parts: Part<V>[]; isWhole: boolean };
};

const isSameRow = (a: Shown, b: Shown): boolean =>
  a.item === b.item && a.level === b.level && a.place === b.place && a.count === b.count;

/** Adds a part. Rows that are left out one after the other are one gap. */
function add<V>(parts: Part<V>[], part: Part<V>): void {
  const last = parts.at(-1);
  if (typeof part === 'number' && typeof last === 'number') parts[parts.length - 1] = last + part;
  else parts.push(part);
}

export function createTreeRows<T extends TreeItem, V>(): TreeRows<T, V> {
  let last:
    | { items: readonly T[]; expanded: readonly string[]; hasFailed: unknown; rows: ShownRows<T> }
    | undefined;
  let isWhole = true;
  let keptRows = new Map<string, KeptRow<V>>();
  let keptLines = new Map<string, KeptLine<V>>();
  let keptGroups = new Map<string, KeptGroup<V>>();
  return {
    shown: (items, expanded, hasFailed) => {
      if (last?.items !== items || last.expanded !== expanded || last.hasFailed !== hasFailed) {
        const open = new Set(expanded);
        const list = shownItems(items, open, hasFailed);
        last = {
          items,
          expanded,
          hasFailed,
          rows: { list, open, places: new Map(list.map(({ id }, i) => [id, i])) },
        };
      }
      return last.rows;
    },
    draw: ({ list, open, places }, { selected, at, row, group, line, by }) => {
      const rows = new Map<string, KeptRow<V>>();
      const lines = new Map<string, KeptLine<V>>();
      const groups = new Map<string, KeptGroup<V>>();
      const middle = at === undefined ? 0 : (places.get(at) ?? 0);
      let left = isWhole ? AT_FIRST : AFTER;
      const drawRow = (from: Shown<T>, i: number): Part<V> => {
        const { id } = from;
        const before = keptRows.get(id);
        if (before === undefined) {
          if (left === 0 && Math.abs(i - middle) > AROUND) return 1;
          left = Math.max(0, left - 1);
        }
        const state = { open: open.has(id), selected: id === selected, current: id === at };
        const isSame =
          before !== undefined &&
          before.by === by &&
          before.open === state.open &&
          before.selected === state.selected &&
          before.current === state.current &&
          isSameRow(before.from, from);
        const kept = isSame ? before : { ...state, from, by, view: row(from, state) };
        rows.set(id, kept);
        return kept.view;
      };
      const drawGroup = (id: string, parts: Part<V>[]): Part<V> => {
        // Nothing of it is drawn yet: it joins the gap around it
        if (parts.length === 1 && typeof parts[0] === 'number') return parts[0];
        const before = keptGroups.get(id);
        const isSame =
          before !== undefined &&
          before.parts.length === parts.length &&
          parts.every((part, i) => part === before.parts[i]);
        const kept = isSame ? before : { parts, view: group(id, parts) };
        groups.set(id, kept);
        return kept.view;
      };
      const drawLine = (from: Shown<T>): V | undefined => {
        // Not before the row it belongs to
        if (line === undefined || !open.has(from.id) || !rows.has(from.id)) return undefined;
        const before = keptLines.get(from.id);
        const isSame = before !== undefined && before.by === by && isSameRow(before.from, from);
        const kept = isSame ? before : { from, by, view: line(from) };
        lines.set(from.id, kept);
        return kept.view;
      };
      let i = 0;
      /** The rows of one level, from the one at `i`. */
      const drawLevel = (level: number): Part<V>[] => {
        const parts: Part<V>[] = [];
        // oxlint-disable-next-line no-restricted-syntax -- drawing the rows inside moves `i` on
        for (let from = list[i]; from?.level === level; from = list[i]) {
          add(parts, drawRow(from, i));
          i += 1;
          const inside = list[i]?.level === level + 1 ? drawLevel(level + 1) : [];
          const words = drawLine(from);
          if (words !== undefined) inside.push(words);
          if (inside.length > 0) add(parts, drawGroup(from.id, inside));
        }
        return parts;
      };
      const parts = drawLevel(1);
      keptRows = rows;
      keptLines = lines;
      keptGroups = groups;
      isWhole = rows.size === list.length;
      return { parts, isWhole };
    },
  };
}

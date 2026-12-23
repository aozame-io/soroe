/** Makes a flow of what play functions do: a screen for each look of the page, a move for what led there. */
import type { Flow, Screen, ScreenSize } from './flow';
import type { Look } from './look';

/** The page before the first interaction, or after one. */
export type Stop = {
  /** How many interactions have run. */
  until: number;
  /** The label of the last one, as in the Interactions panel (`userEvent.click(<button>)`). */
  label: string;
  look: Look;
  /** What it did, in the words on the page. */
  words: string[];
};
export type Play = { id: string; name: string; stops: Stop[] };

const ACTION = /^(?:userEvent|fireEvent)\.(?<name>\w+)|^(?<own>type)\(/u;

/** An action, and the page once what waits for its result (`findBy…`, `expect`) has passed. */
type Part = { words: string[]; until: number; look: Look };

const same = (a: Look, b: Look): boolean => a.page === b.page && a.fields === b.fields;

/** Joins what follows an action to it; the first part is the page before the first action. */
function partsOf(stops: Stop[]): Part[] {
  const parts: Part[] = [];
  for (const { label, look, until, words } of stops) {
    const action = ACTION.exec(label)?.groups;
    const last = parts.at(-1);
    if (last === undefined || action !== undefined) {
      const named = words.length > 0 || action === undefined;
      parts.push({ words: named ? words : [action['name'] ?? action['own'] ?? ''], until, look });
      continue;
    }
    last.words.push(...words);
    // The first moment with this look: later ones only wait or check
    if (!same(last.look, look)) Object.assign(last, { look, until });
  }
  return parts;
}

type Names = { title: string; start: string; screen: (n: number) => string };

/** `undefined` when the play functions change nothing on the page. */
export function flowOfPlays(plays: Play[], size: ScreenSize, names: Names): Flow | undefined {
  const screens = new Map<string, Screen & { named: boolean }>();
  const moves = new Map<string, Flow['moves'][number] & { scenarios: string[] }>();

  for (const play of plays) {
    const [first, ...parts] = partsOf(play.stops);
    if (first === undefined) continue;
    const screenOf = ({ look, until }: Part): Screen & { named: boolean } => {
      const id = `${look.page}\n\n${look.fields}`;
      const known = screens.get(id) ?? {
        id: String(screens.size + 1),
        label: names.screen(screens.size + 1),
        named: false,
        decision: false,
        stories: [{ id: play.id, until }],
        scenarios: [],
        size,
      };
      screens.set(id, known);
      if (!known.scenarios.includes(play.id)) known.scenarios.push(play.id);
      return known;
    };

    let at = first;
    let from = screenOf(first);
    if (!from.named) Object.assign(from, { label: names.start, named: true });
    let words: string[] = [];
    for (const [i, part] of parts.entries()) {
      words.push(...part.words);
      const isLast = i === parts.length - 1;
      // Filling in a field makes no new screen, unless the page answers or the play ends there
      if (isLast ? same(part.look, at.look) : part.look.page === at.look.page) continue;
      const to = screenOf(part);
      const label = words.join(', ');
      const id = [from.id, to.id, label].join('\n');
      const move = moves.get(id) ?? { id, source: from.id, target: to.id, label, scenarios: [] };
      moves.set(id, move);
      if (!move.scenarios.includes(play.id)) move.scenarios.push(play.id);
      [at, from, words] = [part, to, []];
    }
    // A story is named after what it ends with
    if (!from.named) Object.assign(from, { label: play.name, named: true });
  }

  if (moves.size === 0) return undefined;
  return {
    title: names.title,
    scenarios: plays.length < 2 ? [] : plays.map((p) => ({ id: p.id, label: p.name })),
    screens: [...screens.values()],
    moves: [...moves.values()],
  };
}

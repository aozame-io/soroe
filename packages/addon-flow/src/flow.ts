/**
 * A `*.flow.json` file: the format of @zigbang/storybook-addon-story-flow (React Flow's nodes and
 * edges, with the screens in `data`). Read here into what the page draws; the fields that only
 * that addon draws are left alone.
 */

/** Pixels of the browser window that a screen is drawn in. */
export type ScreenSize = { width: number; height: number };

export type FlowNode = {
  id: string;
  data: {
    label: string;
    /** `'screen'` (default), or `'decision'`: a branch without a screen, drawn as a diamond. */
    kind?: 'screen' | 'decision';
    /** The stories that show the screen: the first is drawn, the others can be picked. */
    stories?: { id: string; label?: string }[];
    /** Shown in the box while there is no story. */
    noStoryReason?: string;
    /** Ids of the file's `scenarios` that pass here. */
    scenarios?: string[];
    /** Soroe only: wins over the file's `x-screen`. */
    'x-screen'?: ScreenSize;
  };
};

export type FlowEdge = {
  id: string;
  source: string;
  target: string;
  label?: string;
  data?: { scenarios?: string[] };
};

export type FlowFile = {
  epic: string;
  /** Title in the sidebar. Default: `<epic>/UX Flow`. */
  title?: string;
  /** Another version of the same flow, in a file of its own: added to the default title. */
  variant?: string;
  scenarios?: { id: string; label: string }[];
  nodes: FlowNode[];
  edges: FlowEdge[];
  /** Soroe only: the window of every screen. Default: a phone, 390 × 720. */
  'x-screen'?: ScreenSize;
};

export type ScreenStory = {
  id: string;
  label?: string | undefined;
  /** The screen as it is after this many interactions of the play function. Default: all. */
  until?: number | undefined;
};

export type Screen = {
  id: string;
  label: string;
  decision: boolean;
  stories: ScreenStory[];
  noStoryReason?: string | undefined;
  scenarios: string[];
  size: ScreenSize;
};
type Move = {
  id: string;
  source: string;
  target: string;
  label: string;
  scenarios?: string[] | undefined;
};
export type Flow = {
  title: string;
  scenarios: { id: string; label: string }[];
  screens: Screen[];
  moves: Move[];
};

const PHONE: ScreenSize = { width: 390, height: 720 };

type Fields = Record<string, unknown>;

const isRecord = (v: unknown): v is Fields =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const text = (v: unknown): string | undefined =>
  typeof v === 'string' && v.trim() !== '' ? v : undefined;

function needed(from: Fields, key: string, where: string): string {
  const value = text(from[key]);
  if (value === undefined) throw new Error(`${where} needs "${key}", a text`);
  return value;
}

/** The objects of the list `from[key]`; none when the key is not there. */
function list(from: Fields, key: string, where: string): Fields[] {
  const value = from[key] ?? [];
  if (!Array.isArray(value) || !value.every((v) => isRecord(v)))
    throw new Error(`${where}: "${key}" must be a list of objects`);
  return value;
}

const texts = (v: unknown): string[] | undefined =>
  Array.isArray(v) ? v.filter((id) => typeof id === 'string') : undefined;

function sizeOf(from: Fields, where: string): ScreenSize | undefined {
  const given = from['x-screen'];
  if (given === undefined) return undefined;
  const { width, height }: Fields = isRecord(given) ? given : {};
  if (typeof width !== 'number' || typeof height !== 'number' || !(width > 0) || !(height > 0))
    throw new Error(`${where}: "x-screen" must be { "width": …, "height": … } in pixels`);
  return { width, height };
}

/** `<epic>/UX Flow`, unless the file has a title of its own (the same as in Story Flow). */
function titleOf(file: Fields): string {
  const variant = text(file['variant']);
  return (
    text(file['title']) ??
    [needed(file, 'epic', 'The file'), 'UX Flow', ...(variant === undefined ? [] : [variant])].join(
      '/',
    )
  );
}

function toScreen(node: Fields, i: number, size: ScreenSize): Screen {
  const id = needed(node, 'id', `nodes[${String(i)}]`);
  const where = `Node "${id}"`;
  const data = isRecord(node['data']) ? node['data'] : {};
  return {
    id,
    label: needed(data, 'label', `${where}: "data"`),
    decision: data['kind'] === 'decision',
    stories: list(data, 'stories', where).map((s) => ({
      id: needed(s, 'id', `${where}: a story`),
      label: text(s['label']),
    })),
    noStoryReason: text(data['noStoryReason']),
    scenarios: texts(data['scenarios']) ?? [],
    size: sizeOf(data, where) ?? size,
  };
}

function toMove(edge: Fields, i: number, known: ReadonlySet<string>): Move {
  const id = needed(edge, 'id', `edges[${String(i)}]`);
  const where = `Edge "${id}"`;
  const end = (key: 'source' | 'target'): string => {
    const node = needed(edge, key, where);
    if (!known.has(node)) throw new Error(`${where}: its ${key} "${node}" is not the id of a node`);
    return node;
  };
  return {
    id,
    source: end('source'),
    target: end('target'),
    label: text(edge['label']) ?? '',
    scenarios: isRecord(edge['data']) ? texts(edge['data']['scenarios']) : undefined,
  };
}

function onlyOnce(ids: string[], what: string): void {
  const again = ids.find((id, i) => ids.indexOf(id) !== i);
  if (again !== undefined) throw new Error(`Two ${what} have the id "${again}"`);
}

/** Reads the content of a file. Throws an error that names the place when a part is wrong. */
export function readFlow(file: unknown): Flow {
  if (!isRecord(file)) throw new Error('The file must hold an object');
  const size = sizeOf(file, 'The file') ?? PHONE;
  const screens = list(file, 'nodes', 'The file').map((n, i) => toScreen(n, i, size));
  const ids = screens.map((s) => s.id);
  onlyOnce(ids, 'nodes');
  const known = new Set(ids);
  const moves = list(file, 'edges', 'The file').map((e, i) => toMove(e, i, known));
  onlyOnce(
    moves.map((m) => m.id),
    'edges',
  );
  return {
    title: titleOf(file),
    scenarios: list(file, 'scenarios', 'The file').map((s) => {
      const id = needed(s, 'id', 'A scenario');
      return { id, label: text(s['label']) ?? id };
    }),
    screens,
    moves,
  };
}

/** What a scenario passes: its screens, and the moves that say so or that join two of its screens. */
export function onPath(flow: Flow, scenario: string): { screens: Set<string>; moves: Set<string> } {
  const screens = new Set(
    flow.screens.filter((s) => s.scenarios.includes(scenario)).map((s) => s.id),
  );
  const moves = flow.moves.filter(
    (m) => m.scenarios?.includes(scenario) ?? (screens.has(m.source) && screens.has(m.target)),
  );
  return { screens, moves: new Set(moves.map((m) => m.id)) };
}

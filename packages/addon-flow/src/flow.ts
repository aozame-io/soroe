/**
 * A `*.flow.json` file: the format of @zigbang/storybook-addon-story-flow (React Flow's nodes and
 * edges, with the screens in `data`). Read here into what the page draws; the fields that only
 * that addon draws are left alone.
 */
import {
  Edge,
  Epic,
  FlowFileModel,
  Named,
  NamedEdge,
  needed,
  Node,
  parsed,
  Scenario,
} from './model/flowFile';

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

function toScreen(value: unknown, i: number, size: ScreenSize): Screen {
  const { id } = needed(Named, value, `nodes[${String(i)}]`);
  const { data } = needed(Node, value, `Node "${id}"`);
  const { label, kind, stories, noStoryReason, scenarios = [] } = data;
  return {
    id,
    label,
    decision: kind === 'decision',
    stories,
    noStoryReason,
    scenarios,
    size: data['x-screen'] ?? size,
  };
}

function toMove(value: unknown, i: number, known: ReadonlySet<string>): Move {
  const where = `Edge "${needed(NamedEdge, value, `edges[${String(i)}]`).id}"`;
  const { id, source, target, label = '', data } = needed(Edge, value, where);
  const lost = Object.entries({ source, target }).find(([, node]) => !known.has(node));
  if (lost !== undefined)
    throw new Error(`${where}: its ${lost[0]} "${lost[1]}" is not the id of a node`);
  return { id, source, target, label, scenarios: data.scenarios };
}

function onlyOnce(ids: string[], what: string): void {
  const again = ids.find((id, i) => ids.indexOf(id) !== i);
  if (again !== undefined) throw new Error(`Two ${what} have the id "${again}"`);
}

/** Reads the content of a file. Throws an error that names the place when a part is wrong. */
export function readFlow(file: unknown): Flow {
  const content = needed(FlowFileModel, file, 'The file');
  const { nodes, edges, scenarios, variant } = content;
  const size = content['x-screen'] ?? PHONE;
  const screens = nodes.map((n, i) => toScreen(n, i, size));
  const ids = screens.map((s) => s.id);
  onlyOnce(ids, 'nodes');
  const known = new Set(ids);
  const moves = edges.map((e, i) => toMove(e, i, known));
  onlyOnce(
    moves.map((m) => m.id),
    'edges',
  );
  return {
    // `<epic>/UX Flow`, unless the file has a title of its own (the same as in Story Flow)
    title:
      content.title ??
      [
        needed(Epic, content, 'The file').epic,
        'UX Flow',
        ...(variant === undefined ? [] : [variant]),
      ].join('/'),
    scenarios: scenarios.map((value) => {
      const { id, label = id } = needed(Scenario, value, 'A scenario');
      return { id, label };
    }),
    screens,
    moves,
  };
}

export const readFlowText = (json: string): Flow => readFlow(parsed(json));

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

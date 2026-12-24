/** Entity relationship diagrams of Mermaid: `CUSTOMER ||--o{ ORDER : places`. */
import { bare, readLines } from './lines';
import { directionOf, drafting, type Sketch } from './sketch';
import { classes, labelOf } from './words';

const NAME = String.raw`(?:"[^"]*"|[\p{L}\p{N}_][\p{L}\p{N}_.-]*?)`;
const COUNTS: Readonly<Record<string, string>> = {
  '|o': 'ERzeroToOne',
  'o|': 'ERzeroToOne',
  '||': 'ERmandOne',
  '}o': 'ERzeroToMany',
  'o{': 'ERzeroToMany',
  '}|': 'ERoneToMany',
  '|{': 'ERoneToMany',
  'one or zero': 'ERzeroToOne',
  'zero or one': 'ERzeroToOne',
  'one or more': 'ERoneToMany',
  'one or many': 'ERoneToMany',
  'many(1)': 'ERoneToMany',
  '1+': 'ERoneToMany',
  'zero or more': 'ERzeroToMany',
  'zero or many': 'ERzeroToMany',
  'many(0)': 'ERzeroToMany',
  '0+': 'ERzeroToMany',
  'only one': 'ERmandOne',
  '1': 'ERmandOne',
};
const escaped = (text: string): string => text.replaceAll(/[|{}()+]/gu, String.raw`\$&`);
const COUNT = Object.keys(COUNTS).map(escaped).join('|');
const RELATION = new RegExp(
  String.raw`^(?<from>${NAME})(?::::(?<fromWorn>[\w,-]+))?\s*(?<start>${COUNT})\s*(?<line>--|\.\.|optionally to|to)\s*(?<end>${COUNT})\s*(?<to>${NAME})(?::::(?<toWorn>[\w,-]+))?\s*(?::(?<label>.*))?$`,
  'u',
);
const ENTITY = new RegExp(
  String.raw`^(?<id>${NAME})\s*(?:\[(?<label>[^\]]*)\])?(?::::(?<worn>[\w,-]+))?\s*(?<open>\{)?(?<close>\s*\})?$`,
  'u',
);
const FIELD =
  /^(?<type>\S+)\s+(?<name>\S+)(?:\s+(?<keys>(?:PK|FK|UK)(?:\s*,\s*(?:PK|FK|UK))*))?(?:\s+"(?<note>[^"]*)")?$/u;

/** One row of a table, the same for every kind of text. */
export const fieldRow = (name: string, type: string, keys: readonly string[]): string =>
  `${keys.length === 0 ? '' : `${keys.join(', ')}  `}${name}${type === '' ? '' : `: ${type}`}`;

export function readEntities(whole: string): Sketch {
  const draft = drafting();
  const looks = classes();
  const tables = new Map<string, string[]>();
  let current: string[] | undefined;

  const entity = (name: string, worn?: string): string => {
    const id = labelOf(name);
    if (worn !== undefined) looks.wear(id, worn);
    if (draft.groups.has(id)) return id;
    draft.node(id);
    if (!tables.has(id)) tables.set(id, []);
    return id;
  };
  readLines(bare(whole), [
    [
      /^(?<line>.*)$/u,
      ({ line = '' }) => {
        if (current === undefined) return false;
        if (line === '}') {
          current = undefined;
          return true;
        }
        const field = FIELD.exec(line)?.groups;
        if (field === undefined) return null;
        const { type = '', name = '', keys, note } = field;
        const own = keys?.split(',').map((key) => key.trim()) ?? [];
        const isKey = name.startsWith('*') && !own.includes('PK');
        const row = fieldRow(name.replace(/^\*/u, ''), type, isKey ? ['PK', ...own] : own);
        current.push(note === undefined ? row : `${row}  (${labelOf(note)})`);
        return true;
      },
    ],
    [/^direction\s+(?<to>\w+)$/u, ({ to }) => draft.turn(directionOf(to) ?? 'down')],
    [/^(?<line>(?:classDef|class|style)\s.*)$/u, ({ line = '' }) => looks.read(line)],
    [/^(?:accTitle|accDescr|title)\b/u, () => undefined],
    [
      /^subgraph\s+(?<id>"[^"]*"|[^\s[]+)\s*(?:\[(?<label>.*)\])?$/u,
      ({ id = '', label }) => draft.openGroup(labelOf(id), labelOf(label ?? id)),
    ],
    [/^end$/u, () => draft.closeGroup()],
    [
      RELATION,
      ({ from = '', to = '', start = '', end = '', line, label = '', fromWorn, toWorn }) => {
        draft.edges.push({
          from: entity(from, fromWorn),
          to: entity(to, toWorn),
          label: labelOf(label),
          start: COUNTS[start] ?? 'none',
          end: COUNTS[end] ?? 'none',
          look: line === '..' || line === 'optionally to' ? { dash: [3, 3] } : {},
        });
      },
    ],
    [
      ENTITY,
      ({ id = '', label, worn, open, close }) => {
        const named = entity(id, worn);
        if (label !== undefined) draft.node(named, { label: labelOf(label) });
        if (open !== undefined && close === undefined) current = tables.get(named);
      },
    ],
  ]);
  const looksOf = looks.looksOf(draft.nodes.keys());
  for (const [id, rows] of tables)
    draft.node(id, {
      shape: 'swimlane',
      rows: rows.length === 0 ? [] : [rows],
      look: looksOf.get(id),
    });
  return draft.finish();
}

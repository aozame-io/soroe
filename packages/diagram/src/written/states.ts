/** State diagrams of Mermaid: `[*] --> Still`. */
import { bare, readLines } from './lines';
import { directionOf, drafting, type Sketch, type SketchNode } from './sketch';
import { classes, labelOf } from './words';

const BLACK = { fill: '#000000' };
const BAR: Partial<SketchNode> = {
  label: '',
  shape: 'rectangle',
  size: { width: 80, height: 10 },
  look: BLACK,
};
const SIGNS: Readonly<Record<string, Partial<SketchNode>>> = {
  choice: { label: '', shape: 'rhombus', size: { width: 30, height: 30 } },
  fork: BAR,
  join: BAR,
};
const NOTE =
  /^(?<head>[^\S\n]*note\s+(?:right|left)\s+of\s+[^\s:]+)[^\S\n]*\n(?<text>[\s\S]*?)\n[^\S\n]*end[^\S\n]+note[^\S\n]*$/gimu;

/** A note over several lines, put into its first one; the others stay empty. */
const joined = (text: string): string =>
  text.replaceAll(NOTE, (_, head: string, inner: string) => {
    const lines = inner.split('\n').map((line) => line.trim());
    return `${head} : ${lines.join('<br>')}${'\n'.repeat(lines.length + 1)}`;
  });

export function readStates(whole: string): Sketch {
  const draft = drafting();
  const looks = classes();
  /** Each machine within another starts and ends for itself, and so does each part of it that runs beside others. */
  const inside: string[] = [''];
  let count = 0;

  const state = (name: string, isEnd = false): string => {
    const [id = '', worn] = name.split(':::');
    if (worn !== undefined) looks.wear(id, worn);
    if (id !== '[*]') {
      draft.node(id, draft.nodes.has(id) ? {} : { shape: 'roundedRectangle' });
      return id;
    }
    const dot = `${isEnd ? 'end' : 'start'} of ${inside.at(-1) ?? ''}`;
    const shape = isEnd ? 'doubleEllipse' : 'ellipse';
    draft.node(dot, {
      label: '',
      shape,
      size: { width: 20, height: 20 },
      look: isEnd ? {} : BLACK,
    });
    return dot;
  };

  readLines(joined(bare(whole).replaceAll(/[^\S\n]%%[^\n]*/gu, '')), [
    [
      /^(?<from>\S+)\s*-->\s*(?<to>[^\s:]+(?::::[\w-]+)?)\s*(?::(?<label>.*))?$/u,
      ({ from = '', to = '', label = '' }) => {
        const [a, b] = [state(from), state(to, true)];
        draft.edges.push({ from: a, to: b, label: labelOf(label), start: 'none', end: 'classic' });
      },
    ],
    [
      /^state\s+(?:(?<quoted>"[^"]*")\s+as\s+)?(?<id>[^\s{]+)\s*\{$/u,
      ({ quoted, id = '' }) => {
        draft.openGroup(id, labelOf(quoted ?? draft.nodes.get(id)?.label ?? id));
        inside.push(id);
      },
    ],
    [
      /^state\s+(?<quoted>"[^"]*")\s+as\s+(?<id>\S+)$/u,
      ({ quoted = '', id = '' }) => {
        draft.node(state(id), { label: labelOf(quoted) });
      },
    ],
    [
      /^state\s+(?<id>\S+)(?:\s*(?:<<|\[\[)(?<sign>\w+)(?:>>|\]\]))?$/u,
      ({ id = '', sign = '' }) => {
        draft.node(state(id), SIGNS[sign.toLowerCase()] ?? {});
      },
    ],
    [
      /^note\s+(?:right|left)\s+of\s+(?<of>[^\s:]+)\s*:(?<text>.*)$/iu,
      ({ of = '', text = '' }) => {
        count += 1;
        const [at, id] = [state(of), `note ${String(count)}`];
        draft.node(id, { label: labelOf(text), shape: 'note', group: draft.nodes.get(at)?.group });
        const look = { dash: [3, 3] };
        draft.edges.push({ from: at, to: id, label: '', start: 'none', end: 'none', look });
      },
    ],
    [
      /^\}$/u,
      () => {
        inside.pop();
        return draft.closeGroup();
      },
    ],
    [
      /^--$/u,
      () => {
        count += 1;
        inside[inside.length - 1] = `${inside.at(-1) ?? ''} ${String(count)}`;
      },
    ],
    [/^direction\s+(?<to>\w+)$/u, ({ to }) => draft.turn(directionOf(to) ?? 'down')],
    [/^(?<line>(?:classDef|class|style)\s.*)$/u, ({ line = '' }) => looks.read(line)],
    [/^(?:accTitle|accDescr|title|hide|scale|click)\b/u, () => undefined],
    [
      /^(?<id>[^\s:{}]+(?::::[\w-]+)?)\s*(?::(?<label>.+))?$/u,
      ({ id = '', label }) => {
        const named = state(id);
        const group = draft.groups.get(named);
        if (label === undefined) return;
        if (group === undefined) draft.node(named, { label: labelOf(label) });
        else draft.groups.set(named, { ...group, label: labelOf(label) });
      },
    ],
  ]);
  for (const [id, look] of looks.looksOf(draft.nodes.keys())) draft.node(id, { look });
  return draft.finish();
}

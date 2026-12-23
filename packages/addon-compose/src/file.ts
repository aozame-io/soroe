/** Reads and writes `*.screen.json`. */
import { isLayoutName, LAYOUTS, type LayoutName } from './layouts';
import type { Props, ScreenNode } from './tree';

export type ScreenFileNode = ({ layout: LayoutName } | { story: string }) & {
  props?: Props;
  children?: ScreenFileNode[];
};

/** Everything may be left out: `{}` is an empty screen, titled after its file. */
export type ScreenFile = { title?: string; root?: ScreenFileNode };

export type Screen = { title: string | undefined; root: ScreenNode };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function readNode(value: unknown, where: string): ScreenNode {
  if (!isRecord(value)) throw new Error(`${where}: a part must be an object`);
  const { layout, story, props = {}, children = [] } = value;
  if (!isRecord(props)) throw new Error(`${where}: "props" must be an object`);
  if (!Array.isArray(children)) throw new Error(`${where}: "children" must be a list`);
  const rest = {
    id: where,
    props,
    children: children.map((child: unknown, i) => readNode(child, `${where}.${String(i)}`)),
  };
  if (typeof story === 'string') return { ...rest, part: { story } };
  if (isLayoutName(layout)) return { ...rest, part: { layout } };
  throw new Error(`${where}: a part needs "story" (an id) or "layout" (${LAYOUTS.join(', ')})`);
}

/** Checks a file. The nodes get their place in it as ids (`root.0.1`), the same on every reading. */
export function readScreen(file: unknown): Screen {
  if (!isRecord(file)) throw new Error('A screen file must hold an object');
  const { title, root = { layout: 'column', props: { padding: 24 } } } = file;
  if (title !== undefined && typeof title !== 'string') throw new Error('"title" must be a text');
  return { title, root: readNode(root, 'root') };
}

function writeNode({ part, props, children }: ScreenNode): ScreenFileNode {
  return {
    ...part,
    ...(Object.keys(props).length === 0 ? {} : { props }),
    ...(children.length === 0 ? {} : { children: children.map((child) => writeNode(child)) }),
  };
}

export function writeScreen({ title, root }: Screen): string {
  const file: ScreenFile = { ...(title === undefined ? {} : { title }), root: writeNode(root) };
  return `${JSON.stringify(file, null, 2)}\n`;
}

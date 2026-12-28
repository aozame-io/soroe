/** Reads and writes `*.screen.json`. */
import type { LayoutName } from './layouts';
import { readFile, readFileText } from './model/screenFile';
import type { Props, ScreenNode } from './tree';

export type ScreenFileNode = ({ layout: LayoutName } | { story: string }) & {
  props?: Props;
  children?: ScreenFileNode[];
};

/** Everything may be left out: `{}` is an empty screen, titled after its file. */
export type ScreenFile = { title?: string; root?: ScreenFileNode };

export type Screen = { title: string | undefined; root: ScreenNode };

type Content = ReturnType<typeof readFile>;

function named(node: NonNullable<Content['root']>, id: string): ScreenNode {
  const { props = {}, children = [] } = node;
  return {
    id,
    part: 'story' in node ? { story: node.story } : { layout: node.layout },
    props,
    children: children.map((child, i) => named(child, `${id}.${String(i)}`)),
  };
}

const EMPTY = { layout: 'column', props: { padding: 24 } } as const;

const screenOf = ({ title, root = EMPTY }: Content): Screen => ({
  title,
  root: named(root, 'root'),
});

/** Checks a file. The nodes get their place in it as ids (`root.0.1`), the same on every reading. */
export const readScreen = (file: unknown): Screen => screenOf(readFile(file));
export const readScreenText = (json: string): Screen => screenOf(readFileText(json));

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

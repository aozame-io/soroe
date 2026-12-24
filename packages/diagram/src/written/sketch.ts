/**
 * A diagram as a text tells it: what there is and what is joined, without places. Each kind of text is read into this,
 * and things.ts makes shapes and lines of it.
 */

/** What a text says of the look of one thing. What is left out is as in any new one. */
export type SketchLook = {
  readonly fill?: string | undefined;
  readonly stroke?: string | undefined;
  readonly strokeWidth?: number | undefined;
  readonly color?: string | undefined;
  readonly dash?: readonly number[] | undefined;
};
export type SketchNode = {
  readonly id: string;
  readonly label: string;
  /** The name of the form, as in `Shape`. */
  readonly shape: string;
  /** Lines of text below the title, in blocks with a rule between them: the fields and methods of a class. */
  readonly rows?: readonly (readonly string[])[] | undefined;
  /** The size where the text does not say how large it is: the dot where a machine starts. */
  readonly size?: { readonly width: number; readonly height: number } | undefined;
  readonly flipped?: boolean | undefined;
  /** The group that it lies in. */
  readonly group: string | undefined;
  readonly look?: SketchLook | undefined;
};
export type SketchEdge = {
  readonly from: string;
  readonly to: string;
  readonly label: string;
  /** The heads at both ends, by their names in looks.ts. */
  readonly start: string;
  readonly end: string;
  readonly look?: SketchLook | undefined;
  /** What stands beside each end: how many of them there are. */
  readonly startLabel?: string | undefined;
  readonly endLabel?: string | undefined;
  /** Only holds the two together. */
  readonly hidden?: boolean | undefined;
};
export type Direction = 'down' | 'up' | 'right' | 'left';
export type SketchGroup = {
  readonly id: string;
  readonly label: string;
  readonly group: string | undefined;
  readonly direction?: Direction | undefined;
};
export type Sketch = {
  readonly nodes: readonly SketchNode[];
  readonly edges: readonly SketchEdge[];
  readonly groups: readonly SketchGroup[];
  readonly direction: Direction;
  /** How far apart two rows are at least. */
  readonly between?: number | undefined;
};

const DIRECTIONS: Readonly<Record<string, Direction>> = {
  TB: 'down',
  TD: 'down',
  BT: 'up',
  LR: 'right',
  RL: 'left',
};
export const directionOf = (name: string | undefined): Direction | undefined =>
  name === undefined ? undefined : DIRECTIONS[name.toUpperCase()];

/** A sketch while a text is read: things are named again and again, and each time a little more is known. */
export function drafting() {
  const nodes = new Map<string, SketchNode>();
  const groups = new Map<string, SketchGroup>();
  const edges: SketchEdge[] = [];
  /** The groups that are open, the innermost last. */
  const open: string[] = [];
  let direction: Direction = 'down';
  return {
    nodes,
    groups,
    edges,
    /** What is told of a node, added to what is known. It lies in the first group that names it. */
    node(id: string, what: Partial<SketchNode> = {}): void {
      if (groups.has(id)) return;
      const known = nodes.get(id) ?? { id, label: id, shape: 'rectangle', group: undefined };
      const group = known.group ?? open.at(-1);
      nodes.set(id, { ...known, group, ...what, look: { ...known.look, ...what.look } });
    },
    openGroup(id: string, label: string): void {
      // A line may have named it before
      nodes.delete(id);
      // One that is opened again stays where it was, so that none can come to lie in itself
      groups.set(id, { group: open.at(-1), ...groups.get(id), id, label });
      open.push(id);
    },
    /** `false` where none is open. */
    closeGroup: (): boolean => open.pop() !== undefined,
    turn(to: Direction): void {
      const id = open.at(-1);
      const group = id === undefined ? undefined : groups.get(id);
      if (group === undefined) direction = to;
      else groups.set(group.id, { ...group, direction: to });
    },
    finish: (): Sketch => ({
      nodes: [...nodes.values()],
      groups: [...groups.values()],
      edges: edges.filter(
        ({ from, to }) =>
          (nodes.has(from) || groups.has(from)) && (nodes.has(to) || groups.has(to)),
      ),
      direction,
    }),
  };
}
export type Draft = ReturnType<typeof drafting>;

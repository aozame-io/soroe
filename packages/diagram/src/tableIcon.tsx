/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { TableAxis } from './editor/tableEdits';

type LineIconName = 'before' | 'after' | 'back' | 'on' | 'remove' | 'select';
export type TableIconName = `${TableAxis}-${LineIconName}` | 'merge' | 'split' | 'table';

const FRAME = 'M2 2.5h12v11H2z';
/** Drawn for rows; those for columns are the same, turned. */
const ROWS: Readonly<Record<LineIconName, string>> = {
  before: 'M2 9h12v5H2z M8 1.5v5 M5.5 4h5',
  after: 'M2 2h12v5H2z M8 9.5v5 M5.5 12h5',
  back: 'M2 9.5h12v4.5H2z M8 7.5v-6 M5.5 4 8 1.5 10.5 4',
  on: 'M2 2h12v4.5H2z M8 8.5v6 M5.5 12 8 14.5 10.5 12',
  remove: 'M2 2h12v5H2z M6 9.8l4 4 M10 9.8l-4 4',
  select: 'M2 2v12h12V2z M2 6h12 M2 10h12 M4 8h8',
};
const WHOLE: Readonly<Record<'merge' | 'split' | 'table', string>> = {
  merge: `${FRAME} M4 8h2.8 M5.4 6.4 7 8 5.4 9.6 M12 8H9.2 M10.6 6.4 9 8l1.6 1.6`,
  split: `${FRAME} M8 2.5v11 M6.5 8H3.7 M5.2 6.4 3.6 8l1.6 1.6 M9.5 8h2.8 M10.8 6.4 12.4 8l-1.6 1.6`,
  table: `${FRAME} M2 6.2h12 M2 9.8h12 M6 2.5v11 M10 2.5v11`,
};

const isWhole = (name: TableIconName): name is keyof typeof WHOLE => name in WHOLE;
function pathOf(name: TableIconName): { d: string; turned: boolean } {
  if (isWhole(name)) return { d: WHOLE[name], turned: false };
  const [axis, action] = name.split('-');
  const found = Object.entries(ROWS).find(([key]) => key === action);
  return { d: found?.[1] ?? FRAME, turned: axis === 'column' };
}

export function TableIcon({ name }: { name: TableIconName }) {
  const { d, turned } = pathOf(name);
  return (
    <svg
      width="1em"
      height="1em"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} transform={turned ? 'matrix(0 1 1 0 0 0)' : undefined} />
    </svg>
  );
}

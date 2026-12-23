/** The parts that come with the addon: what holds the components, and text between them. */
import type { Props } from './tree';

export const LAYOUTS = ['column', 'row', 'grid', 'heading', 'text'] as const;
export type LayoutName = (typeof LAYOUTS)[number];

export type Field = {
  name: string;
  kind: 'boolean' | 'json' | 'number' | 'select' | 'text';
  options?: (boolean | number | string)[];
};

type Layout = { tag: string; defaults: Props; fields: Field[] };

const number = (name: string): Field => ({ name, kind: 'number' });
const text: Field = { name: 'text', kind: 'text' };

const layouts: Record<LayoutName, Layout> = {
  column: {
    tag: 'Column',
    defaults: { gap: 16, padding: 0, align: 'stretch' },
    fields: [
      number('gap'),
      number('padding'),
      { name: 'align', kind: 'select', options: ['stretch', 'start', 'center', 'end'] },
    ],
  },
  row: {
    tag: 'Row',
    defaults: { gap: 16, align: 'center', justify: 'start' },
    fields: [
      number('gap'),
      { name: 'align', kind: 'select', options: ['start', 'center', 'end', 'stretch'] },
      { name: 'justify', kind: 'select', options: ['start', 'center', 'end', 'space-between'] },
    ],
  },
  grid: {
    tag: 'Grid',
    defaults: { columns: 3, gap: 16, minWidth: 200 },
    fields: [number('columns'), number('gap'), number('minWidth')],
  },
  heading: {
    tag: 'Heading',
    defaults: { text: 'Heading', level: 2 },
    fields: [text, { name: 'level', kind: 'select', options: [1, 2, 3, 4] }],
  },
  text: { tag: 'Text', defaults: { text: 'Text' }, fields: [text] },
};

export const layoutOf = (name: LayoutName): Layout => layouts[name];

export const isLayoutName = (name: unknown): name is LayoutName =>
  LAYOUTS.some((layout) => layout === name);

export const layoutHolds = (name: LayoutName): boolean => name !== 'heading' && name !== 'text';

const size = (value: unknown): number => (typeof value === 'number' ? Math.max(0, value) : 0);
/** With the unit: not every renderer adds one to a number. */
const px = (value: number): string => `${String(value)}px`;

type Element = { tag: string; style?: Record<string, string>; text?: string };

/** The HTML element of a layout: the canvas draws it, and the code shows it. */
export function layoutElement(name: LayoutName, changes: Props): Element {
  const props = { ...layouts[name].defaults, ...changes };
  const gap = size(props['gap']);
  switch (name) {
    case 'heading': {
      return { tag: `h${String(props['level'])}`, text: String(props['text']) };
    }
    case 'text': {
      return { tag: 'p', text: String(props['text']) };
    }
    case 'row': {
      return {
        tag: 'div',
        style: {
          display: 'flex',
          flexWrap: 'wrap',
          gap: px(gap),
          alignItems: String(props['align']),
          justifyContent: String(props['justify']),
        },
      };
    }
    case 'grid': {
      const columns = Math.max(1, Math.round(size(props['columns'])));
      // As many columns as asked for, and fewer where they would get narrower than `minWidth`
      const share = `(100% - ${String((columns - 1) * gap)}px) / ${String(columns)}`;
      const least = `max(${String(size(props['minWidth']))}px, ${share})`;
      return {
        tag: 'div',
        style: {
          display: 'grid',
          gap: px(gap),
          gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${least}), 1fr))`,
        },
      };
    }
    case 'column': {
      break;
    }
  }
  const padding = size(props['padding']);
  return {
    tag: 'div',
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: px(gap),
      alignItems: String(props['align']),
      ...(padding === 0 ? {} : { padding: px(padding) }),
    },
  };
}

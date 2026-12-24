/** What is read of a Word file: its text and structure, without what only a printed page needs. */

export type TextLook = {
  bold?: boolean | undefined;
  italic?: boolean | undefined;
  underline?: boolean | undefined;
  strike?: boolean | undefined;
  /** Raised or lowered. */
  shift?: 'super' | 'sub' | undefined;
  color?: string | undefined;
  /** Behind the text: a marker, or a shade. */
  fill?: string | undefined;
  /** In CSS pixels. */
  size?: number | undefined;
  caps?: boolean | undefined;
};

export type Inline =
  | { type: 'text'; text: string; look: TextLook }
  | { type: 'break' }
  | { type: 'tab' }
  /** To an address (`href`), or to a place in the file (`to`, the name of a bookmark). */
  | { type: 'link'; href?: string | undefined; to?: string | undefined; children: Inline[] }
  /** Small letters over the text that say how it is read. */
  | { type: 'ruby'; base: Inline[]; over: string }
  /** A picture by the name of its part; `part` is left out for one that is not in the file. */
  | { type: 'picture'; part?: string | undefined; alt: string; width?: number; height?: number }
  /** A chart or a drawing, which is not shown. */
  | { type: 'drawing'; alt: string }
  /** The sign of a note, by its place in `notes`. */
  | { type: 'note'; note: number };

export type Paragraph = {
  type: 'paragraph';
  /** From 1 to 6 for a heading. */
  heading?: number | undefined;
  /** The number or the bullet in front, as the file writes it. */
  mark?: string | undefined;
  /** It is an item of a list, this deep from 0. A numbered heading is none. */
  list?: number | undefined;
  align?: 'center' | 'end' | 'justify' | undefined;
  /** In CSS pixels, from the start of the page. */
  indent?: number | undefined;
  fill?: string | undefined;
  /** The names of the bookmarks in it, which links lead to. */
  places: string[];
  children: Inline[];
};

export type TableCell = {
  columns: number;
  rows: number;
  fill?: string | undefined;
  blocks: Block[];
};

export type Table = {
  type: 'table';
  /** Whether lines are drawn between its cells. */
  lined: boolean;
  rows: { isHead: boolean; cells: TableCell[] }[];
};

/** A box of text that stands beside the text of the page. */
export type TextBox = { type: 'box'; blocks: Block[] };

export type Block = Paragraph | Table | TextBox | { type: 'page' };

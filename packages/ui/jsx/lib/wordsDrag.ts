/** The words of what is moved by dragging. They are part of `Words` (./words.ts). */
export type DragWords = {
  /** The name of a handle. */
  move: (title: string) => string;
  moveUp: string;
  moveDown: string;
  /** Said after a move in its own list. */
  moved: (title: string, place: number, count: number) => string;
  /** The buttons that take it to another list, and what is said after that. */
  moveTo: (list: string) => string;
  movedTo: (title: string, list: string, place: number, count: number) => string;
  /** Said after something came onto a place without an order: `Milk, Bin`. */
  movedOnto: (title: string, place: string) => string;
  /** Said in place of the title, when more than one was moved: `3 items`. */
  several: (count: number) => string;
};

export const enDrag: DragWords = {
  move: (title) => `Move ${title}`,
  moveUp: 'Move up',
  moveDown: 'Move down',
  moved: (title, place, count) => `${title}, ${String(place)} of ${String(count)}`,
  moveTo: (column) => `Move to ${column}`,
  movedTo: (title, column, place, count) =>
    `${title}, ${column}, ${String(place)} of ${String(count)}`,
  movedOnto: (title, place) => `${title}, ${place}`,
  several: (count) => `${String(count)} items`,
};

export const jaDrag: DragWords = {
  move: (title) => `${title}を移動`,
  moveUp: '上へ',
  moveDown: '下へ',
  moved: (title, place, count) => `${title}、${String(count)} 件中 ${String(place)} 番目`,
  moveTo: (column) => `${column}へ移動`,
  movedTo: (title, column, place, count) =>
    `${title}、${column}、${String(count)} 件中 ${String(place)} 番目`,
  movedOnto: (title, place) => `${title}、${place}へ移動しました`,
  several: (count) => `${String(count)} 件`,
};

export const zhHansDrag: DragWords = {
  move: (title) => `移动${title}`,
  moveUp: '上移',
  moveDown: '下移',
  moved: (title, place, count) => `${title}，第 ${String(place)} 项，共 ${String(count)} 项`,
  moveTo: (column) => `移到${column}`,
  movedTo: (title, column, place, count) =>
    `${title}，${column}，第 ${String(place)} 项，共 ${String(count)} 项`,
  movedOnto: (title, place) => `${title}，已移到${place}`,
  several: (count) => `${String(count)} 项`,
};

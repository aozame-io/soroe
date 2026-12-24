/** The words of what is moved by dragging. They are part of `Words` (./words.ts). */
export type DragWords = {
  /** Said after something came onto a place without an order: `Milk, Bin`. */
  movedOnto: (title: string, place: string) => string;
  /** Said in place of the title, when more than one was moved: `3 items`. */
  several: (count: number) => string;
};

export const enDrag: DragWords = {
  movedOnto: (title, place) => `${title}, ${place}`,
  several: (count) => `${String(count)} items`,
};

export const jaDrag: DragWords = {
  movedOnto: (title, place) => `${title}、${place}へ移動しました`,
  several: (count) => `${String(count)} 件`,
};

export const zhHansDrag: DragWords = {
  movedOnto: (title, place) => `${title}，已移到${place}`,
  several: (count) => `${String(count)} 项`,
};

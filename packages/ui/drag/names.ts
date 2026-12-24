/**
 * What the elements of a drag area are, written on them as attributes. They are plain functions, so
 * they fit any element of any framework, and a server can draw them.
 */

export type DragListOptions = {
  /** Items only go to lists of the same group. For lists in the items of another list. */
  group?: string;
};
export type DragItemOptions = {
  /** What it is called when it was moved. Else the title of its handle, or its text. */
  title?: string;
  /** It cannot be moved. The others still go past it. */
  locked?: boolean;
};

type Attributes = Readonly<Record<`data-${string}`, string | undefined>>;

/** For the element whose children are put in order. `label` is said when something came to it. */
export const dragList = (
  id: string,
  label: string,
  { group }: DragListOptions = {},
): Attributes => ({ 'data-drag-list': id, 'data-drag-label': label, 'data-drag-group': group });

/** For each thing that moves. Without a handle in it, it is dragged by itself. */
export const dragItem = (id: string, { title, locked }: DragItemOptions = {}): Attributes => ({
  'data-drag-item': id,
  'data-drag-title': title,
  'data-drag-locked': locked === true ? '' : undefined,
});

/** For the button that an item is dragged by, and moved with the keys. */
export const dragHandle = (title: string): Attributes => ({
  'data-drag-handle': '',
  'data-drag-title': title,
});

/** For a place that takes items and has no order: a folder, a bin, a canvas. */
export const dropPlace = (id: string, label: string): Attributes => ({
  'data-drop-place': id,
  'data-drag-label': label,
});

export const AREA = '[data-drag-area]';
export const LIST = '[data-drag-list]';
export const ITEM = '[data-drag-item]';
export const HANDLE = '[data-drag-handle]';
export const PLACE = '[data-drop-place]';

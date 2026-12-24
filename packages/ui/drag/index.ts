/**
 * Drag and drop for any framework or none: `@soroe/ui/drag`. Mark the elements, call `dragArea` on what
 * is around them, and change your data in `onMove`. It knows nothing of the components of Soroe UI, and
 * imports nothing from outside of this folder.
 */
export { dragArea } from './area';
export {
  moveBetween,
  moveInTree,
  moveItems,
  type DragDrop,
  type DragMove,
  type DragPlace,
} from './move';
export {
  dragHandle,
  dragItem,
  dragList,
  dropPlace,
  type DragItemOptions,
  type DragListOptions,
} from './names';
export type { DragWords } from './say';
export type { DragArea, DragChoices, DragOptions, DragStep } from './types';

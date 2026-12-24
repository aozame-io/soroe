import { type Board, createBoard, type Told } from './board';
import { createLayer } from './layer';

/**
 * Drawing over the whole page, or over `within`, a part of it that shows more than one element. Each
 * shape stays with the element it was drawn over, so the drawing is for the time the page is open. A
 * drawing to keep is one over an area (./area.ts).
 */
export const drawOnPage = (told: Told, within?: HTMLElement): Board =>
  createBoard(told, createLayer(within));

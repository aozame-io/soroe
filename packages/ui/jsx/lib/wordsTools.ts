/** The words of the tools that also come without a framework, as one part of `Words` (./words.ts). */
import { enDraw, type DrawWords } from './wordsDraw';
import { enPage, type PageToolWords } from './wordsPage';
import { enPicture, type PictureWords } from './wordsPicture';

export type ToolWords = DrawWords & PageToolWords & PictureWords;

export const enTools: ToolWords = { ...enDraw, ...enPage, ...enPicture };

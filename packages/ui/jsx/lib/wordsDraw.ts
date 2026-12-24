/** The words of drawing over something. They are part of `Words` (./words.ts), like `undo` (./wordsCrop.ts). */
import type { Tool } from '../../draw/index';

export type DrawWords = {
  /** What a screen reader calls the element while someone draws on it. */
  drawOver: string;
  /** The bar, and its groups. */
  drawTools: string;
  drawColor: string;
  drawWidth: string;
  drawing: string;
  drawTool: Record<Tool, string>;
  drawColors: Record<'red' | 'yellow' | 'green' | 'blue' | 'black' | 'white', string>;
  drawWidths: Record<'thin' | 'medium' | 'thick', string>;
  redo: string;
  eraseAll: string;
};

export const enDraw: DrawWords = {
  drawOver: 'Draw here: the arrow keys move, Enter starts and ends',
  drawTools: 'Drawing tools',
  drawColor: 'Color',
  drawWidth: 'Thickness',
  drawing: 'Drawing',
  drawTool: {
    none: 'Do not draw',
    laser: 'Laser pointer',
    pen: 'Pen',
    line: 'Line',
    arrow: 'Arrow',
    rectangle: 'Rectangle',
    ellipse: 'Ellipse',
    text: 'Text',
    eraser: 'Eraser',
  },
  drawColors: {
    red: 'Red',
    yellow: 'Yellow',
    green: 'Green',
    blue: 'Blue',
    black: 'Black',
    white: 'White',
  },
  drawWidths: { thin: 'Thin', medium: 'Medium', thick: 'Thick' },
  redo: 'Redo',
  eraseAll: 'Erase everything',
};

export const jaDraw: DrawWords = {
  drawOver: '書き込む場所。矢印キーで動かし、Enter で書き始めて、もう一度押すと書き終わります',
  drawTools: '書き込みの道具',
  drawColor: '色',
  drawWidth: '太さ',
  drawing: '書き込み',
  drawTool: {
    none: '書き込まない',
    laser: 'ポインター',
    pen: 'ペン',
    line: '直線',
    arrow: '矢印',
    rectangle: '四角',
    ellipse: '丸',
    text: '文字',
    eraser: '消しゴム',
  },
  drawColors: { red: '赤', yellow: '黄', green: '緑', blue: '青', black: '黒', white: '白' },
  drawWidths: { thin: '細い', medium: '中くらい', thick: '太い' },
  redo: 'やり直す',
  eraseAll: 'すべて消す',
};

export const zhHansDraw: DrawWords = {
  drawOver: '在此处绘制：用方向键移动，按 Enter 开始，再按一次结束',
  drawTools: '绘图工具',
  drawColor: '颜色',
  drawWidth: '粗细',
  drawing: '绘图',
  drawTool: {
    none: '不绘制',
    laser: '激光笔',
    pen: '画笔',
    line: '直线',
    arrow: '箭头',
    rectangle: '矩形',
    ellipse: '椭圆',
    text: '文字',
    eraser: '橡皮擦',
  },
  drawColors: {
    red: '红色',
    yellow: '黄色',
    green: '绿色',
    blue: '蓝色',
    black: '黑色',
    white: '白色',
  },
  drawWidths: { thin: '细', medium: '中', thick: '粗' },
  redo: '重做',
  eraseAll: '全部擦除',
};

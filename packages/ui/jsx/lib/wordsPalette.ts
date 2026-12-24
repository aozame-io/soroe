/** The words of the parts that make colors from a color and say how well they are read. */
export type PaletteWords = {
  /** The list of the ways to find the colors that go with one. */
  harmony: string;
  complementary: string;
  analogous: string;
  triadic: string;
  splitComplementary: string;
  square: string;
  contrast: string;
  /** What the contrast is enough for, and the word for when it is not enough for it. */
  text: string;
  largeText: string;
  graphics: string;
  tooLow: string;
};

export const paletteEn: PaletteWords = {
  harmony: 'Harmony',
  complementary: 'Complementary',
  analogous: 'Analogous',
  triadic: 'Triadic',
  splitComplementary: 'Split complementary',
  square: 'Square',
  contrast: 'Contrast',
  text: 'Text',
  largeText: 'Large text',
  graphics: 'Icons and lines',
  tooLow: 'Too low',
};

export const paletteJa: PaletteWords = {
  harmony: '配色',
  complementary: '補色',
  analogous: '類似色',
  triadic: '3 色配色',
  splitComplementary: '分裂補色',
  square: '4 色配色',
  contrast: 'コントラスト',
  text: '文字',
  largeText: '大きい文字',
  graphics: 'アイコンと線',
  tooLow: '不足',
};

export const paletteZhHans: PaletteWords = {
  harmony: '配色',
  complementary: '互补色',
  analogous: '类似色',
  triadic: '三色配色',
  splitComplementary: '分裂互补色',
  square: '四色配色',
  contrast: '对比度',
  text: '文字',
  largeText: '大号文字',
  graphics: '图标和线条',
  tooLow: '不足',
};

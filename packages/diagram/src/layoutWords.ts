/** The names of the layouts, in each language. */
import type { LayoutName } from './editor/layouts';

export type LayoutWords = {
  /** The title over the buttons. */
  layout: string;
  layouts: Readonly<Record<LayoutName, string>>;
};

export const LAYOUT_WORDS: Readonly<Record<'en' | 'ja' | 'zh', LayoutWords>> = {
  en: {
    layout: 'Arrange by the lines',
    layouts: {
      down: 'Flow down',
      right: 'Flow to the right',
      radial: 'Rings around the first one',
      circle: 'One circle',
      organic: 'Groups by their lines',
      apart: 'Move apart what overlaps',
    },
  },
  ja: {
    layout: '線のつながりで並べる',
    layouts: {
      down: '上から下へ並べる',
      right: '左から右へ並べる',
      radial: '最初の図形を囲む輪に並べる',
      circle: '1 つの円に並べる',
      organic: 'つながりの近いものを集める',
      apart: '重なっている図形を離す',
    },
  },
  zh: {
    layout: '按连线排列',
    layouts: {
      down: '从上到下排列',
      right: '从左到右排列',
      radial: '围绕起点排成环形',
      circle: '排成一个圆',
      organic: '按连线聚集',
      apart: '分开重叠的图形',
    },
  },
};

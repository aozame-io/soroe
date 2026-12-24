/** The words of the tools for looking at a page. They are part of `Words` (./words.ts). */
import type { PageWords, Vision } from '../../page/index';

type LookWords = {
  colorScheme: string;
  /** For a choice that is left to the device. */
  asIs: string;
  light: string;
  dark: string;
  textSize: string;
  animations: string;
  stopped: string;
  vision: string;
  visions: Record<Exclude<Vision, 'tritanopiaMachado' | 'grayscale'>, string>;
  reducedMotion: string;
  contrast: string;
  print: string;
};

export type PageToolWords = {
  /** The bar. */
  pageTools: string;
  pageTool: Record<'measure' | 'inspect' | 'color' | 'look', string>;
  pickedColor: string;
  /** Beside each way to write the color, which are buttons that copy it. */
  copyColor: string;
  colorVariables: string;
  /** The menu that shows the page under other conditions. */
  look: LookWords;
  /** What the tools say over the page, by the English text. */
  pageTexts: PageWords;
};

export const enPage: PageToolWords = {
  pageTools: 'Page tools',
  pageTool: {
    measure: 'Measure',
    inspect: 'Inspect styles',
    color: 'Pick a color',
    look: 'How it looks',
  },
  pickedColor: 'Picked color',
  copyColor: 'Copy the color',
  colorVariables: 'CSS variables with this color',
  look: {
    colorScheme: 'Color scheme',
    asIs: 'As it is',
    light: 'Light',
    dark: 'Dark',
    textSize: 'Text size',
    animations: 'Animations',
    stopped: 'Stopped',
    vision: 'Vision',
    visions: {
      blurred: 'Blurred',
      reducedContrast: 'Reduced contrast',
      deuteranopia: 'Deuteranopia (red-green)',
      protanopia: 'Protanopia (red-green)',
      tritanopia: 'Tritanopia (blue-yellow)',
      achromatopsia: 'Achromatopsia (no colors)',
    },
    reducedMotion: 'Reduced motion',
    contrast: 'More contrast',
    print: 'Print styles',
  },
  pageTexts: {},
};

export const jaPage: PageToolWords = {
  pageTools: 'ページを調べる道具',
  pageTool: {
    measure: '寸法を測る',
    inspect: 'スタイルを見る',
    color: '色を取る',
    look: '見え方を変える',
  },
  pickedColor: '取った色',
  copyColor: '色をコピーする',
  colorVariables: 'この色の CSS 変数',
  look: {
    colorScheme: '配色',
    asIs: 'そのまま',
    light: 'ライト',
    dark: 'ダーク',
    textSize: '文字の大きさ',
    animations: 'アニメーション',
    stopped: '停止',
    vision: '色や形の見え方',
    visions: {
      blurred: 'かすみ目',
      reducedContrast: 'コントラスト低下',
      deuteranopia: '2 型 2 色覚（赤と緑）',
      protanopia: '1 型 2 色覚（赤と緑）',
      tritanopia: '3 型 2 色覚（青と黄）',
      achromatopsia: '1 色覚（色がない）',
    },
    reducedMotion: '動きを減らす',
    contrast: 'コントラストを上げる',
    print: '印刷用のスタイル',
  },
  pageTexts: {
    'Horizontal ruler: add a vertical guide': '上のルーラー: 縦のガイド線を足す',
    'Vertical ruler: add a horizontal guide': '左のルーラー: 横のガイド線を足す',
    'Click to add a guide, or drag one out': 'クリックするか、引き出してガイド線を足す',
    'Remove all guides': 'ガイド線をすべて消す',
    'Vertical guide': '縦のガイド線',
    'Horizontal guide': '横のガイド線',
    'Drag or use the arrow keys. Delete removes the guide.':
      'ドラッグか矢印キーで動かします。Delete で消します。',
    'Drag to measure. Hold {key} and move to another element for the gap. Click a ruler for a guide.':
      'ドラッグで長さを測れます。{key} を押したまま別の要素に動かすと、間の距離が出ます。ルーラーをクリックするとガイド線を引けます。',
    Close: '閉じる',
    Contrast: 'コントラスト',
    'Click to pick a color. Esc cancels.': 'クリックで色を取ります。Esc でやめます。',
    'Text color': '文字の色',
    'Background color': '背景色',
    'Fill color': '塗りの色',
    'Stroke color': '線の色',
  },
};

export const zhHansPage: PageToolWords = {
  pageTools: '页面检查工具',
  pageTool: { measure: '测量', inspect: '查看样式', color: '拾取颜色', look: '改变显示效果' },
  pickedColor: '拾取的颜色',
  copyColor: '复制颜色',
  colorVariables: '使用此颜色的 CSS 变量',
  look: {
    colorScheme: '配色方案',
    asIs: '保持原样',
    light: '浅色',
    dark: '深色',
    textSize: '文字大小',
    animations: '动画',
    stopped: '停止',
    vision: '视觉模拟',
    visions: {
      blurred: '视力模糊',
      reducedContrast: '对比度降低',
      deuteranopia: '绿色盲（红绿）',
      protanopia: '红色盲（红绿）',
      tritanopia: '蓝色盲（蓝黄）',
      achromatopsia: '全色盲（无色彩）',
    },
    reducedMotion: '减少动态效果',
    contrast: '提高对比度',
    print: '打印样式',
  },
  pageTexts: {
    'Horizontal ruler: add a vertical guide': '水平标尺：添加垂直参考线',
    'Vertical ruler: add a horizontal guide': '垂直标尺：添加水平参考线',
    'Click to add a guide, or drag one out': '点击或拖出以添加参考线',
    'Remove all guides': '删除所有参考线',
    'Vertical guide': '垂直参考线',
    'Horizontal guide': '水平参考线',
    'Drag or use the arrow keys. Delete removes the guide.': '拖动或用方向键移动，按 Delete 删除。',
    'Drag to measure. Hold {key} and move to another element for the gap. Click a ruler for a guide.':
      '拖动即可测量。按住 {key} 移到另一个元素可查看间距。点击标尺可添加参考线。',
    Close: '关闭',
    Contrast: '对比度',
    'Click to pick a color. Esc cancels.': '点击拾取颜色，按 Esc 取消。',
    'Text color': '文字颜色',
    'Background color': '背景颜色',
    'Fill color': '填充颜色',
    'Stroke color': '描边颜色',
  },
};

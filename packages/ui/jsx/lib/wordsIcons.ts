/** The words of the icon picker. They are part of `Words` (./words.ts). */
import type { ICON_COLORS, IconStyle } from './iconList';

type Color = (typeof ICON_COLORS)[number]['name'];
type Group =
  | 'found'
  | 'arrows'
  | 'actions'
  | 'status'
  | 'people'
  | 'files'
  | 'layout'
  | 'devices'
  | 'media'
  | 'time'
  | 'business';

export type IconWords = {
  iconPicker: {
    /** The name of the picker and of the button that opens it. */
    icon: string;
    search: string;
    style: string;
    styles: Record<IconStyle, string>;
    color: string;
    /** The color of the text around the icon, which changes with the theme. */
    textColor: string;
    colors: Record<Color, string>;
    otherColor: string;
    /** The headings of the groups. */
    groups: Record<Group, string>;
    /** Shown where the icons could not be loaded. */
    failed: string;
  };
};

export const enIcons: IconWords = {
  iconPicker: {
    icon: 'Icon',
    search: 'Search icons',
    style: 'Style',
    styles: {
      line: 'Line',
      solid: 'Solid',
      duotone: 'Two-tone',
      sharp: 'Sharp',
      thin: 'Thin',
      bold: 'Bold',
    },
    color: 'Color',
    textColor: 'Text color',
    colors: {
      red: 'Red',
      orange: 'Orange',
      yellow: 'Yellow',
      green: 'Green',
      blue: 'Blue',
      purple: 'Purple',
      pink: 'Pink',
    },
    otherColor: 'Another color',
    groups: {
      found: 'Search results',
      arrows: 'Arrows and directions',
      actions: 'Actions',
      status: 'Status',
      people: 'People and messages',
      files: 'Files and content',
      layout: 'Layout',
      devices: 'Devices and code',
      media: 'Media',
      time: 'Time and places',
      business: 'Business',
    },
    failed: 'The icons could not be loaded.',
  },
};

export const jaIcons: IconWords = {
  iconPicker: {
    icon: 'アイコン',
    search: 'アイコンを検索',
    style: 'スタイル',
    styles: {
      line: '線',
      solid: 'ソリッド',
      duotone: '2 トーン',
      sharp: 'シャープ',
      thin: '細い線',
      bold: '太い線',
    },
    color: '色',
    textColor: '文字の色',
    colors: {
      red: '赤',
      orange: 'オレンジ',
      yellow: '黄',
      green: '緑',
      blue: '青',
      purple: '紫',
      pink: 'ピンク',
    },
    otherColor: 'ほかの色',
    groups: {
      found: '検索結果',
      arrows: '矢印と向き',
      actions: '操作',
      status: '状態',
      people: '人とメッセージ',
      files: 'ファイルと内容',
      layout: 'レイアウト',
      devices: '機器とコード',
      media: 'メディア',
      time: '時間と場所',
      business: 'ビジネス',
    },
    failed: 'アイコンを読み込めませんでした。',
  },
};

export const zhHansIcons: IconWords = {
  iconPicker: {
    icon: '图标',
    search: '搜索图标',
    style: '样式',
    styles: {
      line: '线条',
      solid: '实心',
      duotone: '双色调',
      sharp: '锐角',
      thin: '细线',
      bold: '粗线',
    },
    color: '颜色',
    textColor: '文字颜色',
    colors: {
      red: '红色',
      orange: '橙色',
      yellow: '黄色',
      green: '绿色',
      blue: '蓝色',
      purple: '紫色',
      pink: '粉色',
    },
    otherColor: '其他颜色',
    groups: {
      found: '搜索结果',
      arrows: '箭头与方向',
      actions: '操作',
      status: '状态',
      people: '人物与消息',
      files: '文件与内容',
      layout: '布局',
      devices: '设备与代码',
      media: '媒体',
      time: '时间与地点',
      business: '商务',
    },
    failed: '无法加载图标。',
  },
};

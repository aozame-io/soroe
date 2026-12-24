/** The words of the button that makes a picture. They are part of `Words` (./words.ts). */
import type { PictureFormat, Skipped } from '../../picture/index';

export type PictureWords = {
  savePicture: string;
  /** The choices of the menu. */
  pictureAs: Record<PictureFormat | 'copy', string>;
  pictureMaking: string;
  pictureSaved: string;
  pictureFailed: string;
  /** Saved, but the SVG does not show these. */
  pictureLeftOut: (names: readonly string[]) => string;
  /** What it does not show, by the English text. */
  pictureSkipped: Partial<Record<Skipped, string>>;
};

export const enPicture: PictureWords = {
  savePicture: 'Save as a picture',
  pictureAs: {
    png: 'Save as PNG',
    webp: 'Save as WebP',
    svg: 'Save as SVG',
    copy: 'Copy the picture',
  },
  pictureMaking: 'Making the picture…',
  pictureSaved: 'Picture saved',
  pictureFailed: 'The picture could not be made.',
  pictureLeftOut: (names) => `Picture saved. Not in the SVG: ${names.join(', ')}`,
  pictureSkipped: {},
};

export const jaPicture: PictureWords = {
  savePicture: '画像として保存',
  pictureAs: {
    png: 'PNG で保存',
    webp: 'WebP で保存',
    svg: 'SVG で保存',
    copy: '画像をコピー',
  },
  pictureMaking: '画像を作成中…',
  pictureSaved: '画像を保存しました',
  pictureFailed: '画像を作れませんでした。',
  pictureLeftOut: (names) => `画像を保存しました。SVG に入っていないもの: ${names.join('、')}`,
  pictureSkipped: {
    'Inset shadows': '内側の影',
    'Some gradients': '一部のグラデーション',
    'Background images that repeat': '繰り返す背景画像',
    'Text shadows': '文字の影',
    'Vertical text': '縦書きの文字',
    'Some list markers': '一部のリストの記号',
    'Rotated and skewed elements': '回転や傾きのある要素',
    'Fields that the browser draws itself':
      'ブラウザーが描く入力欄（スライダー、日付、色、ファイル）',
    'Line breaks that a text area adds': 'テキストエリアの折り返し',
    'Images that are not scaled to their box': '枠に合わせて拡大縮小しない画像',
    'A canvas with pictures from another site': '別のサイトの画像を描いた canvas',
    'Frames, videos and plug-ins': 'iframe、動画、プラグイン',
    'Images that could not be read': '読み込めなかった画像',
  },
};

export const zhHansPicture: PictureWords = {
  savePicture: '保存为图片',
  pictureAs: {
    png: '保存为 PNG',
    webp: '保存为 WebP',
    svg: '保存为 SVG',
    copy: '复制图片',
  },
  pictureMaking: '正在生成图片…',
  pictureSaved: '图片已保存',
  pictureFailed: '无法生成图片。',
  pictureLeftOut: (names) => `图片已保存。未包含在 SVG 中：${names.join('、')}`,
  pictureSkipped: {
    'Inset shadows': '内阴影',
    'Some gradients': '部分渐变',
    'Background images that repeat': '重复的背景图片',
    'Text shadows': '文字阴影',
    'Vertical text': '竖排文字',
    'Some list markers': '部分列表符号',
    'Rotated and skewed elements': '旋转和倾斜的元素',
    'Fields that the browser draws itself': '浏览器自行绘制的输入控件（滑块、日期、颜色、文件）',
    'Line breaks that a text area adds': '文本框的自动换行',
    'Images that are not scaled to their box': '未按容器缩放的图片',
    'A canvas with pictures from another site': '绘有其他网站图片的 canvas',
    'Frames, videos and plug-ins': 'iframe、视频和插件',
    'Images that could not be read': '无法读取的图片',
  },
};

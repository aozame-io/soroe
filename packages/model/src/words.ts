/** The words of the viewer, in English, Japanese and Chinese. `words` of the viewer replaces any of them. */
import type { ModelErrorKind } from './engine';
import type { ModelViewName, Side } from './orbit';
import { enAvatar, jaAvatar, zhAvatar, type AvatarWords } from './wordsAvatar';

type Height = 'top' | 'above' | 'level' | 'below' | 'bottom';

export type ModelWords = AvatarWords & {
  /** What the picture is, for screen readers. */
  picture: string;
  /** The name of the bar of buttons. */
  tools: string;
  turnLeft: string;
  turnRight: string;
  zoomIn: string;
  zoomOut: string;
  /** The name of the list of views, and what it says while the model is seen from between them. */
  view: string;
  freeView: string;
  views: Readonly<Record<ModelViewName, string>>;
  /** Where the model is seen from, said when it was turned: `Front, from above`. */
  sight: (side: Side, height: Height) => string;
  /** The button that shows only the edges of the triangles. */
  lines: string;
  /** The button that shows what there is to know of the model, and the name of that part. */
  details: string;
  play: string;
  pause: string;
  /** The name of the list of the movements in the file. */
  animation: string;
  /** How to use the keyboard, told with the name of the picture. */
  keys: string;
  format: string;
  size: string;
  triangles: string;
  points: string;
  loading: string;
  retry: string;
  /** While the reader points at the place of a comment, and the button for one on no place. */
  pickHint: string;
  commentOnView: string;
  /** Why the model could not be shown. */
  errors: Readonly<Record<ModelErrorKind, string>>;
};

const sightIn =
  (sides: Readonly<Record<Side, string>>, heights: Readonly<Record<Height, string>>, gap: string) =>
  (side: Side, height: Height): string => {
    if (height === 'level') return sides[side];
    // Straight from above there is no side
    if (height === 'top' || height === 'bottom') return heights[height];
    return `${sides[side]}${gap}${heights[height]}`;
  };

export const en: ModelWords = {
  ...enAvatar,
  picture: '3D model',
  tools: '3D tools',
  turnLeft: 'Turn left',
  turnRight: 'Turn right',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  view: 'View',
  freeView: 'Free view',
  views: {
    corner: 'Corner',
    front: 'Front',
    back: 'Back',
    left: 'Left side',
    right: 'Right side',
    top: 'Top',
    bottom: 'Bottom',
  },
  sight: sightIn(
    {
      front: 'Front',
      frontRight: 'Front right',
      right: 'Right side',
      backRight: 'Back right',
      back: 'Back',
      backLeft: 'Back left',
      left: 'Left side',
      frontLeft: 'Front left',
    },
    { top: 'Top', above: 'from above', level: '', below: 'from below', bottom: 'Bottom' },
    ', ',
  ),
  lines: 'Show edges',
  details: 'Details',
  play: 'Play',
  pause: 'Pause',
  animation: 'Animation',
  keys: 'Arrow keys turn it, with Shift they move it. Plus and minus zoom, Home goes back to the start.',
  format: 'Format',
  size: 'Size',
  triangles: 'Triangles',
  points: 'Points',
  loading: 'Loading the 3D model…',
  retry: 'Try again',
  pickHint: 'Press the place on the model, or Enter for the middle of the picture.',
  commentOnView: 'Comment on this view',
  errors: {
    missing: 'The 3D model was not found.',
    network: 'The 3D model could not be loaded. Check the connection and try again.',
    invalid: 'This file is not a 3D model that can be shown, or it is damaged.',
    parts: 'This 3D model needs other files that did not come with it.',
    compressed: 'This 3D model is compressed in a way that cannot be shown here.',
    large: 'This 3D model is too large to show here.',
    engine: 'This browser could not start the 3D view.',
    unknown: 'The 3D model could not be shown.',
  },
};

export const ja: ModelWords = {
  ...jaAvatar,
  picture: '3D モデル',
  tools: '3D の操作',
  turnLeft: '左へ回す',
  turnRight: '右へ回す',
  zoomIn: '拡大',
  zoomOut: '縮小',
  view: '見る向き',
  freeView: '自由な向き',
  views: {
    corner: '斜め',
    front: '正面',
    back: '背面',
    left: '左側',
    right: '右側',
    top: '真上',
    bottom: '真下',
  },
  sight: sightIn(
    {
      front: '正面',
      frontRight: '右前',
      right: '右側',
      backRight: '右後ろ',
      back: '背面',
      backLeft: '左後ろ',
      left: '左側',
      frontLeft: '左前',
    },
    { top: '真上', above: 'やや上から', level: '', below: 'やや下から', bottom: '真下' },
    '、',
  ),
  lines: '辺だけを表示',
  details: '詳細',
  play: '再生',
  pause: '一時停止',
  animation: 'アニメーション',
  keys: '矢印キーで回転、Shift を押しながらで移動。プラスとマイナスで拡大と縮小、Home で最初の向きに戻ります。',
  format: '形式',
  size: '大きさ',
  triangles: '三角形',
  points: '点',
  loading: '3D モデルを読み込んでいます…',
  retry: 'もう一度試す',
  pickHint:
    'コメントを付ける場所をモデルの上で押してください。キーボードなら Enter で画面の中央に付きます。',
  commentOnView: 'この向きにコメント',
  errors: {
    missing: '3D モデルが見つかりません。',
    network: '3D モデルを読み込めませんでした。接続を確かめて、もう一度試してください。',
    invalid: 'このファイルは表示できる 3D モデルではないか、壊れています。',
    parts: 'この 3D モデルの表示に必要な、ほかのファイルがありません。',
    compressed: 'この 3D モデルの圧縮方式は、ここでは表示できません。',
    large: 'この 3D モデルは大きすぎて、ここでは表示できません。',
    engine: 'このブラウザーでは 3D の表示を始められませんでした。',
    unknown: '3D モデルを表示できませんでした。',
  },
};

export const zh: ModelWords = {
  ...zhAvatar,
  picture: '3D 模型',
  tools: '3D 工具',
  turnLeft: '向左转',
  turnRight: '向右转',
  zoomIn: '放大',
  zoomOut: '缩小',
  view: '视角',
  freeView: '自由视角',
  views: {
    corner: '斜角',
    front: '正面',
    back: '背面',
    left: '左侧',
    right: '右侧',
    top: '顶部',
    bottom: '底部',
  },
  sight: sightIn(
    {
      front: '正面',
      frontRight: '右前方',
      right: '右侧',
      backRight: '右后方',
      back: '背面',
      backLeft: '左后方',
      left: '左侧',
      frontLeft: '左前方',
    },
    { top: '顶部', above: '从上方看', level: '', below: '从下方看', bottom: '底部' },
    '，',
  ),
  lines: '只显示边线',
  details: '详细信息',
  play: '播放',
  pause: '暂停',
  animation: '动画',
  keys: '方向键旋转，按住 Shift 则移动。加号和减号缩放，Home 回到最初的视角。',
  format: '格式',
  size: '尺寸',
  triangles: '三角形',
  points: '点',
  loading: '正在加载 3D 模型…',
  retry: '重试',
  pickHint: '请点按模型上要评论的位置，或按 Enter 选择画面中央。',
  commentOnView: '评论此视角',
  errors: {
    missing: '找不到该 3D 模型。',
    network: '无法加载 3D 模型。请检查网络连接后重试。',
    invalid: '该文件不是可以显示的 3D 模型，或者已损坏。',
    parts: '缺少显示该 3D 模型所需的其他文件。',
    compressed: '此处无法显示该 3D 模型的压缩方式。',
    large: '该 3D 模型过大，无法在此显示。',
    engine: '此浏览器无法启动 3D 视图。',
    unknown: '无法显示该 3D 模型。',
  },
};

/** Words of the app's own: any of ours, and any of the names and reasons in them. */
export type ModelOwnWords = Partial<Omit<ModelWords, 'errors' | 'views'>> & {
  errors?: Partial<ModelWords['errors']>;
  views?: Partial<ModelWords['views']>;
};

const KNOWN: Readonly<Record<string, ModelWords>> = { en, ja, zh };

/** The words for a locale such as `ja-JP`, with the app's own in place of ours. English for what we do not know. */
export function wordsOf(locale: string, own: ModelOwnWords | undefined): ModelWords {
  const words = KNOWN[locale.split('-')[0]?.toLowerCase() ?? ''] ?? en;
  return own === undefined
    ? words
    : {
        ...words,
        ...own,
        errors: { ...words.errors, ...own.errors },
        views: { ...words.views, ...own.views },
      };
}

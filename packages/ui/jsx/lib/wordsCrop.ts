/** The words of cutting a picture and of setting an avatar. They are part of `Words` (./words.ts). */
export type CropWords = {
  /** ImageCrop: its sliders and buttons. */
  zoom: string;
  zoomIn: string;
  zoomOut: string;
  /** The slider that turns the picture a little, to set a horizon straight. */
  straighten: string;
  turnLeft: string;
  turnRight: string;
  flip: string;
  undo: string;
  reset: string;
  /** The four buttons that move the picture behind the frame, and their group. */
  movePicture: string;
  moveLeft: string;
  moveRight: string;
  /** The choice between shapes of the frame. */
  shape: string;
  /** What is said after a button changed it: `150%, 90°`. */
  cropNow: (zoom: string, degrees: string, flipped: boolean) => string;
  /** A format this browser does not open: `HEIC`. */
  cannotOpen: (format: string) => string;
  /** A file that is broken, or no picture at all. */
  cannotRead: string;
  /** AvatarUpload */
  choosePicture: string;
  changePicture: string;
  takePhoto: string;
  removePicture: string;
  /** The title of the dialog in which the picture is cut. */
  adjustPicture: string;
  save: string;
  /** While a picture is dragged over it. */
  dropPicture: string;
  /** A file that is larger than allowed: `5 MB`. */
  tooLarge: (most: string) => string;
  cannotSave: string;
  cannotRemove: string;
  /** Said once it is done. */
  pictureSaved: string;
  pictureRemoved: string;
  /** The camera did not start: not allowed, in use, or there is none. */
  noCamera: string;
};

export const enCrop: CropWords = {
  zoom: 'Zoom',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  straighten: 'Straighten',
  turnLeft: 'Turn left',
  turnRight: 'Turn right',
  flip: 'Flip',
  undo: 'Undo',
  reset: 'Reset',
  movePicture: 'Move the picture',
  moveLeft: 'Move left',
  moveRight: 'Move right',
  shape: 'Shape',
  cropNow: (zoom, degrees, flipped) => `${zoom}, ${degrees}${flipped ? ', flipped' : ''}`,
  cannotOpen: (format) =>
    `This browser cannot open ${format} pictures. Choose a JPEG, PNG or WebP file.`,
  cannotRead: 'This file could not be read as a picture. Choose another one.',
  choosePicture: 'Choose a picture',
  changePicture: 'Change picture',
  takePhoto: 'Take a photo',
  removePicture: 'Remove picture',
  adjustPicture: 'Adjust the picture',
  save: 'Save',
  dropPicture: 'Drop the picture here',
  tooLarge: (most) => `The file is larger than ${most}. Choose a smaller one.`,
  cannotSave: 'The picture could not be saved. Try again.',
  cannotRemove: 'The picture could not be removed. Try again.',
  pictureSaved: 'Picture saved',
  pictureRemoved: 'Picture removed',
  noCamera: 'The camera could not be used. Allow it in the browser, or choose a file.',
};

export const jaCrop: CropWords = {
  zoom: '拡大',
  zoomIn: '拡大する',
  zoomOut: '縮小する',
  straighten: '傾きを直す',
  turnLeft: '左に回す',
  turnRight: '右に回す',
  flip: '左右を反転',
  undo: '元に戻す',
  reset: '最初に戻す',
  movePicture: '画像を動かす',
  moveLeft: '左へ動かす',
  moveRight: '右へ動かす',
  shape: '形',
  cropNow: (zoom, degrees, flipped) => `${zoom}、${degrees}${flipped ? '、左右反転' : ''}`,
  cannotOpen: (format) =>
    `このブラウザーでは ${format} の画像を開けません。JPEG、PNG、WebP のファイルを選んでください。`,
  cannotRead: 'このファイルを画像として読み込めませんでした。別のファイルを選んでください。',
  choosePicture: '画像を選ぶ',
  changePicture: '画像を変える',
  takePhoto: '写真を撮る',
  removePicture: '画像を削除',
  adjustPicture: '画像を調整',
  save: '保存',
  dropPicture: 'ここに画像を置いてください',
  tooLarge: (most) => `ファイルが ${most} を超えています。小さいファイルを選んでください。`,
  cannotSave: '画像を保存できませんでした。もう一度試してください。',
  cannotRemove: '画像を削除できませんでした。もう一度試してください。',
  pictureSaved: '画像を保存しました',
  pictureRemoved: '画像を削除しました',
  noCamera: 'カメラを使えませんでした。ブラウザーで許可するか、ファイルを選んでください。',
};

export const zhHansCrop: CropWords = {
  zoom: '缩放',
  zoomIn: '放大',
  zoomOut: '缩小',
  straighten: '校正倾斜',
  turnLeft: '向左旋转',
  turnRight: '向右旋转',
  flip: '左右翻转',
  undo: '撤销',
  reset: '重置',
  movePicture: '移动图片',
  moveLeft: '向左移动',
  moveRight: '向右移动',
  shape: '形状',
  cropNow: (zoom, degrees, flipped) => `${zoom}，${degrees}${flipped ? '，已左右翻转' : ''}`,
  cannotOpen: (format) => `此浏览器无法打开 ${format} 图片。请选择 JPEG、PNG 或 WebP 文件。`,
  cannotRead: '无法将此文件作为图片读取。请选择其他文件。',
  choosePicture: '选择图片',
  changePicture: '更换图片',
  takePhoto: '拍照',
  removePicture: '删除图片',
  adjustPicture: '调整图片',
  save: '保存',
  dropPicture: '将图片拖放到此处',
  tooLarge: (most) => `文件超过 ${most}。请选择较小的文件。`,
  cannotSave: '无法保存图片。请重试。',
  cannotRemove: '无法删除图片。请重试。',
  pictureSaved: '图片已保存',
  pictureRemoved: '图片已删除',
  noCamera: '无法使用相机。请在浏览器中允许，或选择文件。',
};

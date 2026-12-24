/** The words of the parts for files. They are part of `Words` (./words.ts). */
import type { FileKind } from './files';

export type FileWords = {
  /** The heads of the columns of a FileBrowser. */
  fileName: string;
  fileModified: string;
  fileSize: string;
  /** What a file is, for those who do not see its sign. */
  fileKinds: Record<FileKind, string>;
  /** The box that chooses a file, and the button with its actions. */
  chooseFile: (name: string) => string;
  fileActions: (name: string) => string;
  /** The ring on a file that is on its way. */
  sendingFile: (name: string) => string;
  /** Beside the pointer while files are moved, and over the place where files from outside land. */
  movingFiles: (count: number) => string;
  dropFiles: string;
  /** SelectionBar: how many are chosen, and the button that lets them go. */
  selectedCount: (count: number) => string;
  clearSelection: string;
  /** FilePreview: the buttons, and what shows for a file that cannot be shown. */
  previousFile: string;
  nextFile: string;
  noPreview: string;
  /** FileContent: a file that did not come, and one with more bytes than its viewer takes. */
  fileFailed: string;
  fileTooLarge: string;
};

const plural = (count: number, one: string): string =>
  `${String(count)} ${one}${count === 1 ? '' : 's'}`;

export const enFiles: FileWords = {
  fileName: 'Name',
  fileModified: 'Modified',
  fileSize: 'Size',
  fileKinds: {
    folder: 'Folder',
    image: 'Picture',
    video: 'Video',
    audio: 'Audio',
    pdf: 'PDF',
    document: 'Document',
    spreadsheet: 'Spreadsheet',
    presentation: 'Presentation',
    archive: 'Archive',
    font: 'Font',
    model: '3D model',
    code: 'Code',
    other: 'File',
  },
  chooseFile: (name) => `Choose ${name}`,
  fileActions: (name) => `Actions for ${name}`,
  sendingFile: (name) => `Uploading ${name}`,
  movingFiles: (count) => plural(count, 'item'),
  dropFiles: 'Drop to upload here',
  selectedCount: (count) => `${String(count)} selected`,
  clearSelection: 'Clear the selection',
  previousFile: 'Previous file',
  nextFile: 'Next file',
  noPreview: 'There is no preview for this file.',
  fileFailed: 'The file could not be loaded.',
  fileTooLarge: 'This file is too large to show here.',
};

export const jaFiles: FileWords = {
  fileName: '名前',
  fileModified: '更新日',
  fileSize: 'サイズ',
  fileKinds: {
    folder: 'フォルダ',
    image: '画像',
    video: '動画',
    audio: '音声',
    pdf: 'PDF',
    document: '文書',
    spreadsheet: '表計算',
    presentation: 'スライド',
    archive: '圧縮ファイル',
    font: 'フォント',
    model: '3D モデル',
    code: 'コード',
    other: 'ファイル',
  },
  chooseFile: (name) => `${name}を選択`,
  fileActions: (name) => `${name}の操作`,
  sendingFile: (name) => `${name}をアップロード中`,
  movingFiles: (count) => `${String(count)} 件`,
  dropFiles: 'ここに置くとアップロードします',
  selectedCount: (count) => `${String(count)} 件を選択中`,
  clearSelection: '選択を解除',
  previousFile: '前のファイル',
  nextFile: '次のファイル',
  noPreview: 'このファイルはプレビューできません。',
  fileFailed: 'ファイルを読み込めませんでした。',
  fileTooLarge: 'このファイルは大きすぎるため、ここでは表示できません。',
};

export const zhHansFiles: FileWords = {
  fileName: '名称',
  fileModified: '修改日期',
  fileSize: '大小',
  fileKinds: {
    folder: '文件夹',
    image: '图片',
    video: '视频',
    audio: '音频',
    pdf: 'PDF',
    document: '文档',
    spreadsheet: '电子表格',
    presentation: '演示文稿',
    archive: '压缩文件',
    font: '字体',
    model: '3D 模型',
    code: '代码',
    other: '文件',
  },
  chooseFile: (name) => `选择${name}`,
  fileActions: (name) => `${name}的操作`,
  sendingFile: (name) => `正在上传${name}`,
  movingFiles: (count) => `${String(count)} 项`,
  dropFiles: '拖放到此处即可上传',
  selectedCount: (count) => `已选择 ${String(count)} 项`,
  clearSelection: '取消选择',
  previousFile: '上一个文件',
  nextFile: '下一个文件',
  noPreview: '此文件无法预览。',
  fileFailed: '无法加载文件。',
  fileTooLarge: '此文件过大，无法在此显示。',
};

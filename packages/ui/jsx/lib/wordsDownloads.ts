/** The words of files on their way, down and up. They are part of `Words` (./words.ts). */
export type DownloadWords = {
  /** Said when a file has arrived, and the names of its bar and of the button that stops it. */
  downloaded: (name: string) => string;
  downloading: (name: string) => string;
  /** Beside the check, in the row of a file that has arrived. */
  downloadDone: string;
  cancelDownload: (name: string) => string;
  /** useDownloads: why a file is not there, when the app does not say it itself. */
  downloadFailed: string;
  /** UploadList: said when a file has arrived, and the names of its bar and of the button that stops it. */
  uploaded: (name: string) => string;
  uploading: (name: string) => string;
  /** Beside the check, in the row of a file that has arrived. */
  uploadDone: string;
  cancelUpload: (name: string) => string;
};

export const enDownloads: DownloadWords = {
  downloaded: (name) => `${name} downloaded`,
  downloading: (name) => `Downloading ${name}`,
  downloadDone: 'Downloaded',
  cancelDownload: (name) => `Cancel the download of ${name}`,
  downloadFailed: 'It could not be downloaded.',
  uploaded: (name) => `${name} uploaded`,
  uploading: (name) => `Uploading ${name}`,
  uploadDone: 'Uploaded',
  cancelUpload: (name) => `Cancel the upload of ${name}`,
};

export const jaDownloads: DownloadWords = {
  downloaded: (name) => `${name}をダウンロードしました`,
  downloading: (name) => `${name}をダウンロード中`,
  downloadDone: 'ダウンロード済み',
  cancelDownload: (name) => `${name}のダウンロードをやめる`,
  downloadFailed: 'ダウンロードできませんでした。',
  uploaded: (name) => `${name}をアップロードしました`,
  uploading: (name) => `${name}をアップロード中`,
  uploadDone: 'アップロード済み',
  cancelUpload: (name) => `${name}のアップロードをやめる`,
};

export const zhHansDownloads: DownloadWords = {
  downloaded: (name) => `${name} 已下载`,
  downloading: (name) => `正在下载 ${name}`,
  downloadDone: '已下载',
  cancelDownload: (name) => `取消下载 ${name}`,
  downloadFailed: '下载失败。',
  uploaded: (name) => `${name} 已上传`,
  uploading: (name) => `正在上传 ${name}`,
  uploadDone: '已上传',
  cancelUpload: (name) => `取消上传 ${name}`,
};

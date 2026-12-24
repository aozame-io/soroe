/** The words of what is being downloaded. They are part of `Words` (./words.ts). */
export type DownloadWords = {
  /** Said when a file has arrived, and the names of its bar and of the button that stops it. */
  downloaded: (name: string) => string;
  downloading: (name: string) => string;
  /** Beside the check, in the row of a file that has arrived. */
  downloadDone: string;
  cancelDownload: (name: string) => string;
  /** useDownloads: why a file is not there, when the app does not say it itself. */
  downloadFailed: string;
};

export const enDownloads: DownloadWords = {
  downloaded: (name) => `${name} downloaded`,
  downloading: (name) => `Downloading ${name}`,
  downloadDone: 'Downloaded',
  cancelDownload: (name) => `Cancel the download of ${name}`,
  downloadFailed: 'It could not be downloaded.',
};

export const jaDownloads: DownloadWords = {
  downloaded: (name) => `${name}をダウンロードしました`,
  downloading: (name) => `${name}をダウンロード中`,
  downloadDone: 'ダウンロード済み',
  cancelDownload: (name) => `${name}のダウンロードをやめる`,
  downloadFailed: 'ダウンロードできませんでした。',
};

export const zhHansDownloads: DownloadWords = {
  downloaded: (name) => `${name} 已下载`,
  downloading: (name) => `正在下载 ${name}`,
  downloadDone: '已下载',
  cancelDownload: (name) => `取消下载 ${name}`,
  downloadFailed: '下载失败。',
};

/** The words of the video player. They are part of `Words` (./words.ts). */
export type VideoWords = {
  /** The buttons that go back and on by so many seconds, and the rest of the bar. */
  back: (seconds: number) => string;
  ahead: (seconds: number) => string;
  speed: string;
  captions: string;
  off: string;
  pictureInPicture: string;
  theater: string;
  fullScreen: string;
  exitFullScreen: string;
  /** When it cannot be played (with the format: `WebM`), when it did not come, and the link to the file. */
  cannotPlayVideo: (format: string) => string;
  cannotLoad: string;
  download: string;
};

export const enVideo: VideoWords = {
  back: (seconds) => `Back ${String(seconds)} seconds`,
  ahead: (seconds) => `Forward ${String(seconds)} seconds`,
  speed: 'Speed',
  captions: 'Captions',
  off: 'Off',
  pictureInPicture: 'Picture in picture',
  theater: 'Theater view',
  fullScreen: 'Full screen',
  exitFullScreen: 'Exit full screen',
  cannotPlayVideo: (format) => `This browser cannot play this video (${format}).`,
  cannotLoad: 'The video could not be loaded.',
  download: 'Download',
};

export const jaVideo: VideoWords = {
  back: (seconds) => `${String(seconds)} 秒戻す`,
  ahead: (seconds) => `${String(seconds)} 秒進める`,
  speed: '速度',
  captions: '字幕',
  off: 'オフ',
  pictureInPicture: 'ピクチャー イン ピクチャー',
  theater: 'シアター表示',
  fullScreen: '全画面',
  exitFullScreen: '全画面を終える',
  cannotPlayVideo: (format) => `このブラウザーでは、この動画（${format}）を再生できません。`,
  cannotLoad: '動画を読み込めませんでした。',
  download: 'ダウンロード',
};

export const zhHansVideo: VideoWords = {
  back: (seconds) => `后退 ${String(seconds)} 秒`,
  ahead: (seconds) => `前进 ${String(seconds)} 秒`,
  speed: '速度',
  captions: '字幕',
  off: '关闭',
  pictureInPicture: '画中画',
  theater: '影院模式',
  fullScreen: '全屏',
  exitFullScreen: '退出全屏',
  cannotPlayVideo: (format) => `此浏览器无法播放这个视频（${format}）。`,
  cannotLoad: '无法加载视频。',
  download: '下载',
};

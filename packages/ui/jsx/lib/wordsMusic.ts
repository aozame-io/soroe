/** The words of the parts of a music player. They are part of `Words` (./words.ts). */
export type MusicWords = {
  /** The name of the bar that stays on the page, and the buttons of a player. */
  player: string;
  previousTrack: string;
  nextTrack: string;
  shuffle: string;
  /** The button that goes through off, all and one, with what it is now: `Repeat: all tracks`. */
  repeat: (mode: 'off' | 'all' | 'one') => string;
  /** Said while a track waits for its data, and when it cannot be played. */
  buffering: string;
  cannotPlay: string;
  /** Said of the track in a list that is the one playing. */
  nowPlaying: string;
  /** The button on the cover and the title that opens the large view. */
  openPlayer: string;
  /** The name of the words of a song, and the heading over what plays next. */
  lyrics: string;
  upNext: string;
  /** The button on the cover of an album: `Play Small Hours`. */
  playItem: (title: string) => string;
  pauseItem: (title: string) => string;
};

export const enMusic: MusicWords = {
  player: 'Player',
  previousTrack: 'Previous',
  nextTrack: 'Next',
  shuffle: 'Shuffle',
  repeat: (mode) => `Repeat: ${{ off: 'off', all: 'all tracks', one: 'this track' }[mode]}`,
  buffering: 'Loading…',
  cannotPlay: 'This track cannot be played.',
  nowPlaying: 'Now playing',
  openPlayer: 'Open the player',
  lyrics: 'Lyrics',
  upNext: 'Up next',
  playItem: (title) => `Play ${title}`,
  pauseItem: (title) => `Pause ${title}`,
};

export const jaMusic: MusicWords = {
  player: 'プレイヤー',
  previousTrack: '前の曲',
  nextTrack: '次の曲',
  shuffle: 'シャッフル',
  repeat: (mode) => `リピート: ${{ off: 'オフ', all: 'すべての曲', one: 'この曲' }[mode]}`,
  buffering: '読み込み中…',
  cannotPlay: 'この曲は再生できません。',
  nowPlaying: '再生中',
  openPlayer: 'プレイヤーを開く',
  lyrics: '歌詞',
  upNext: '次に再生',
  playItem: (title) => `${title}を再生`,
  pauseItem: (title) => `${title}を一時停止`,
};

export const zhHansMusic: MusicWords = {
  player: '播放器',
  previousTrack: '上一首',
  nextTrack: '下一首',
  shuffle: '随机播放',
  repeat: (mode) => `循环：${{ off: '关闭', all: '全部曲目', one: '单曲' }[mode]}`,
  buffering: '加载中…',
  cannotPlay: '无法播放这首曲目。',
  nowPlaying: '正在播放',
  openPlayer: '打开播放器',
  lyrics: '歌词',
  upNext: '接下来播放',
  playItem: (title) => `播放${title}`,
  pauseItem: (title) => `暂停${title}`,
};

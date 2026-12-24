/** The words of the components in Japanese: `words={{ ja }}` on the provider. */
import type { Words } from './words';
import { jaAssistant } from './wordsAssistant';
import { jaCalc } from './wordsCalc';
import { jaChat } from './wordsChat';
import { jaComments } from './wordsComments';
import { jaCrop } from './wordsCrop';
import { jaDashboard } from './wordsDashboard';
import { jaDevice } from './wordsDevice';
import { jaDownloads } from './wordsDownloads';
import { jaEmoji } from './wordsEmoji';
import { errorsJa } from './wordsErrors';
import { jaFiles } from './wordsFiles';
import { jaInstall } from './wordsInstall';
import { jaKeyboard } from './wordsKeyboard';
import { jaMedia } from './wordsMedia';
import { jaMessages } from './wordsMessages';
import { jaMusic } from './wordsMusic';
import { paletteJa } from './wordsPalette';
import { jaTime } from './wordsTime';
import { jaVideo } from './wordsVideo';
import { jaViewers } from './wordsViewers';
import { jaVoice } from './wordsVoice';

export const ja: Words = {
  ...jaChat,
  ...jaMessages,
  ...jaCrop,
  ...jaComments,
  ...jaAssistant,
  ...jaEmoji,
  ...jaVoice,
  ...jaViewers,
  ...jaMusic,
  ...jaFiles,
  ...jaInstall,
  ...jaDashboard,
  ...jaDevice,
  ...jaDownloads,
  ...jaMedia,
  ...jaVideo,
  ...jaKeyboard,
  ...jaTime,
  ...jaCalc,
  previousMonth: '前の月',
  nextMonth: '次の月',
  openCalendar: 'カレンダーを開く',
  chooseFirstDay: '最初の日を選んでください',
  chooseLastDay: '最後の日を選んでください',
  from: '開始',
  to: '終了',
  previousPage: '前のページ',
  nextPage: '次のページ',
  openList: '一覧を開く',
  found: (count) => (count === 0 ? '見つかりません' : `${String(count)} 件`),
  chosen: '選んだもの',
  selectAll: 'すべて選ぶ',
  remove: (title) => `${title}を外す`,
  clear: '消す',
  showPassword: 'パスワードを表示',
  decrease: '減らす',
  increase: '増やす',
  hue: '色相',
  saturation: '彩度',
  brightness: '明るさ',
  colorCode: 'カラーコード',
  opacity: '不透明度',
  red: '赤',
  green: '緑',
  blue: '青',
  colorFormat: '書き方',
  pickFromScreen: '画面から色を取る',
  palette: paletteJa,
  close: '閉じる',
  menu: 'メニュー',
  skipToContent: '本文へ移動',
  cancel: 'キャンセル',
  done: '完了',
  move: (title) => `${title}を移動`,
  moveUp: '上へ',
  moveDown: '下へ',
  moved: (title, place, count) => `${title}、${String(count)} 件中 ${String(place)} 番目`,
  moveTo: (column) => `${column}へ移動`,
  movedTo: (title, column, place, count) =>
    `${title}、${column}、${String(count)} 件中 ${String(place)} 番目`,
  today: '今日',
  previousWeek: '前の週',
  nextWeek: '次の週',
  previousDay: '前の日',
  nextDay: '次の日',
  view: '表示',
  allDay: '終日',
  addOn: (day) => `${day}に追加`,
  moreEvents: (count) => `ほか ${String(count)} 件`,
  movedEvent: (title, when) => `${title}、${when}`,
  outOf: (value, max) => `${String(max)} のうち ${String(value)}`,
  more: (count) => `ほか ${String(count)} 人`,
  levels: (count) => `ほか ${String(count)} 階層`,
  edit: (label) => `${label}を編集`,
  errors: errorsJa,
  details: '詳細',
  seek: '再生位置',
  timeOf: (time, total) => `${total} のうち ${time}`,
  play: '再生',
  pause: '一時停止',
  volume: '音量',
  mute: 'ミュート',
  sidePanel: 'サイドパネル',
  resize: (label) => `${label}の幅を変える`,
  enlarge: '拡大',
  picture: '画像',
  retry: 'やり直す',
  unsaved: '保存していない変更があります',
  putBack: '元に戻す',
  filterBy: (column) => `${column}で絞り込む`,
  filteredBy: (column) => `${column}で絞り込み中`,
  clearFilters: '絞り込みをやめる',
  minimum: '最小',
  maximum: '最大',
  sortedBy: (column, direction) => `${column}、${direction === 'ascending' ? '昇順' : '降順'}`,
  loading: '読み込み中',
  loadMore: 'もっと見る',
  uploaded: (name) => `${name}をアップロードしました`,
  uploading: (name) => `${name}をアップロード中`,
  uploadDone: 'アップロード済み',
  cancelUpload: (name) => `${name}のアップロードをやめる`,
  frameFailed: 'ページを読み込めませんでした。',
  frameOpen: '新しいタブで開く',
  frameLoad: (title) => `${title}を読み込む`,
};

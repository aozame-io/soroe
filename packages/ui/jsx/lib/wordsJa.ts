/** The words of the components in Japanese: `words={{ ja }}` on the provider. */
import type { Words } from './words';
import { jaAssistant } from './wordsAssistant';
import { jaCalc } from './wordsCalc';
import { jaCamera } from './wordsCamera';
import { jaCards } from './wordsCards';
import { jaChat } from './wordsChat';
import { jaCodes } from './wordsCodes';
import { jaComments } from './wordsComments';
import { jaCrop } from './wordsCrop';
import { jaDashboard } from './wordsDashboard';
import { jaDevice } from './wordsDevice';
import { jaDice } from './wordsDice';
import { jaDownloads } from './wordsDownloads';
import { jaDrag } from './wordsDrag';
import { jaDraw } from './wordsDraw';
import { jaEmoji } from './wordsEmoji';
import { errorsJa } from './wordsErrors';
import { jaFiles } from './wordsFiles';
import { jaGuide } from './wordsGuide';
import { jaIcons } from './wordsIcons';
import { jaInstall } from './wordsInstall';
import { jaKeyboard } from './wordsKeyboard';
import { jaMedia } from './wordsMedia';
import { jaMessages } from './wordsMessages';
import { jaMusic } from './wordsMusic';
import { jaPage } from './wordsPage';
import { paletteJa } from './wordsPalette';
import { jaPicture } from './wordsPicture';
import { jaTime } from './wordsTime';
import { jaVideo } from './wordsVideo';
import { jaViewers } from './wordsViewers';
import { jaVoice } from './wordsVoice';

export const ja: Words = {
  ...jaChat,
  ...jaMessages,
  ...jaCamera,
  ...jaCrop,
  ...jaCodes,
  ...jaComments,
  ...jaAssistant,
  ...jaEmoji,
  ...jaVoice,
  ...jaViewers,
  ...jaMusic,
  ...jaFiles,
  ...jaGuide,
  ...jaIcons,
  ...jaInstall,
  ...jaDashboard,
  ...jaCards,
  ...jaDevice,
  ...jaDice,
  ...jaDownloads,
  ...jaDrag,
  ...jaDraw,
  ...jaPage,
  ...jaPicture,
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
  frameFailed: 'ページを読み込めませんでした。',
  frameOpen: '新しいタブで開く',
  frameLoad: (title) => `${title}を読み込む`,
};

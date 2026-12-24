/**
 * The words the components say themselves, such as the name of a button with only an icon. English
 * comes along; other languages are given to the provider: `words={{ ja, 'zh-Hans': zhHans }}`. An app
 * carries only the ones it names.
 */
import { enAssistant, type AssistantWords } from './wordsAssistant';
import { enCalc, type CalcWords } from './wordsCalc';
import { enChat, type ChatWords } from './wordsChat';
import { enComments, type CommentWords } from './wordsComments';
import { enCrop, type CropWords } from './wordsCrop';
import { enDashboard, type DashboardWords } from './wordsDashboard';
import { enDevice, type DeviceWords } from './wordsDevice';
import { enDownloads, type DownloadWords } from './wordsDownloads';
import { enEmoji, type EmojiWords } from './wordsEmoji';
import { errorsEn, type ErrorWords } from './wordsErrors';
import { enFiles, type FileWords } from './wordsFiles';
import { enInstall, type InstallWords } from './wordsInstall';
import { enKeyboard, type KeyboardWords } from './wordsKeyboard';
import { enMedia, type MediaWords } from './wordsMedia';
import { enMessages, type MessagesWords } from './wordsMessages';
import { enMusic, type MusicWords } from './wordsMusic';
import { paletteEn, type PaletteWords } from './wordsPalette';
import { enTime, type TimeWords } from './wordsTime';
import { enVideo, type VideoWords } from './wordsVideo';
import { enViewers, type ViewerWords } from './wordsViewers';
import { enVoice, type VoiceWords } from './wordsVoice';

export type Words = ChatWords &
  AssistantWords &
  MessagesWords &
  CropWords &
  CommentWords &
  EmojiWords &
  VoiceWords &
  ViewerWords &
  MusicWords &
  DashboardWords &
  DeviceWords &
  DownloadWords &
  FileWords &
  InstallWords &
  MediaWords &
  KeyboardWords &
  TimeWords &
  VideoWords &
  CalcWords & {
    /** Calendar */
    previousMonth: string;
    nextMonth: string;
    openCalendar: string;
    chooseFirstDay: string;
    chooseLastDay: string;
    /** The two ends of a range, of days or of numbers. */
    from: string;
    to: string;
    /** Pagination */
    previousPage: string;
    nextPage: string;
    /** Lists to choose from */
    openList: string;
    /** What a search came to, also for 0. */
    found: (count: number) => string;
    chosen: string;
    selectAll: string;
    remove: (title: string) => string;
    /** Fields */
    clear: string;
    showPassword: string;
    decrease: string;
    increase: string;
    hue: string;
    saturation: string;
    brightness: string;
    colorCode: string;
    /** The parts of a color picker */
    opacity: string;
    red: string;
    green: string;
    blue: string;
    colorFormat: string;
    pickFromScreen: string;
    palette: PaletteWords;
    /** Dialogs, notices and the rest */
    close: string;
    /** The button that opens the pages of the app on a small screen, and their list. */
    menu: string;
    skipToContent: string;
    cancel: string;
    done: string;
    /** SortableList */
    move: (title: string) => string;
    moveUp: string;
    moveDown: string;
    moved: (title: string, place: number, count: number) => string;
    /** Board: the buttons that take a card to the column beside, and what is said after a move. */
    moveTo: (column: string) => string;
    movedTo: (title: string, column: string, place: number, count: number) => string;
    /** Schedule */
    today: string;
    previousWeek: string;
    nextWeek: string;
    previousDay: string;
    nextDay: string;
    view: string;
    allDay: string;
    /** The button that adds an event to a day: `Add on Tuesday, December 22, 2026`. */
    addOn: (day: string) => string;
    /** The events of a day that have no room: `2 more`. */
    moreEvents: (count: number) => string;
    movedEvent: (title: string, when: string) => string;
    /** Rating: `3 of 5`. Also a rating that is only shown, which may be `4.5`. */
    outOf: (value: number, max: number) => string;
    /** AvatarGroup: the people that are not shown. */
    more: (count: number) => string;
    /** Breadcrumbs: the button that shows the levels that are folded away. */
    levels: (count: number) => string;
    /** InlineEdit: the button that turns the text into a field. */
    edit: (label: string) => string;
    /** ErrorPage: what each kind of error says when the app gives no words of its own. */
    errors: ErrorWords;
    /** ErrorPage: the line that opens the technical message. */
    details: string;
    /** Players: the name of the line that shows where a sound or a video is, and of its volume. */
    seek: string;
    /** Where it is, of how long it is: `1 minute, 5 seconds of 3 minutes, 20 seconds`. */
    timeOf: (time: string, total: string) => string;
    play: string;
    pause: string;
    volume: string;
    mute: string;
    /** AppLayout: the part beside the content where the app gives it no name. */
    sidePanel: string;
    /** AppLayout: the edge of that part, which changes how wide it is: `Resize Details`. */
    resize: (label: string) => string;
    /** Image: the button that shows the picture large, and the name of a large picture that has no `alt`. */
    enlarge: string;
    picture: string;
    /** The button that loads again what could not be loaded. */
    retry: string;
    /** UnsavedBar: what it says, and the button that puts the saved values back. */
    unsaved: string;
    putBack: string;
    /** DataTable: the button in the head of a column that opens its filter, and its name while it filters. */
    filterBy: (column: string) => string;
    filteredBy: (column: string) => string;
    clearFilters: string;
    /** The two ends of a range of numbers. */
    minimum: string;
    maximum: string;
    /** What is said after the rows were sorted: `Name, ascending`. */
    sortedBy: (column: string, direction: 'ascending' | 'descending') => string;
    /** Lists and tables that load part by part */
    loading: string;
    loadMore: string;
    /** UploadList: said when a file has arrived, and the names of its bar and of the button that stops it. */
    uploaded: (name: string) => string;
    uploading: (name: string) => string;
    /** Beside the check, in the row of a file that has arrived. */
    uploadDone: string;
    cancelUpload: (name: string) => string;
    /** Frame: when the page did not come, the link that opens it elsewhere, and the button of a poster. */
    frameFailed: string;
    frameOpen: string;
    frameLoad: (title: string) => string;
  };

export const en: Words = {
  ...enChat,
  ...enMessages,
  ...enCrop,
  ...enComments,
  ...enAssistant,
  ...enEmoji,
  ...enVoice,
  ...enViewers,
  ...enMusic,
  ...enFiles,
  ...enInstall,
  ...enDashboard,
  ...enDevice,
  ...enDownloads,
  ...enMedia,
  ...enVideo,
  ...enKeyboard,
  ...enTime,
  ...enCalc,
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  openCalendar: 'Open the calendar',
  chooseFirstDay: 'Choose the first day',
  chooseLastDay: 'Choose the last day',
  from: 'From',
  to: 'To',
  previousPage: 'Previous page',
  nextPage: 'Next page',
  openList: 'Show the list',
  found: (count) => {
    if (count === 0) return 'No results';
    return count === 1 ? '1 result' : `${String(count)} results`;
  },
  chosen: 'Chosen',
  selectAll: 'Choose all',
  remove: (title) => `Remove ${title}`,
  clear: 'Clear',
  showPassword: 'Show password',
  decrease: 'Decrease',
  increase: 'Increase',
  hue: 'Hue',
  saturation: 'Saturation',
  brightness: 'Brightness',
  colorCode: 'Color code',
  opacity: 'Opacity',
  red: 'Red',
  green: 'Green',
  blue: 'Blue',
  colorFormat: 'Format',
  pickFromScreen: 'Pick a color from the screen',
  palette: paletteEn,
  close: 'Close',
  menu: 'Menu',
  skipToContent: 'Skip to the content',
  cancel: 'Cancel',
  done: 'Done',
  move: (title) => `Move ${title}`,
  moveUp: 'Move up',
  moveDown: 'Move down',
  moved: (title, place, count) => `${title}, ${String(place)} of ${String(count)}`,
  moveTo: (column) => `Move to ${column}`,
  movedTo: (title, column, place, count) =>
    `${title}, ${column}, ${String(place)} of ${String(count)}`,
  today: 'Today',
  previousWeek: 'Previous week',
  nextWeek: 'Next week',
  previousDay: 'Previous day',
  nextDay: 'Next day',
  view: 'View',
  allDay: 'All day',
  addOn: (day) => `Add on ${day}`,
  moreEvents: (count) => `${String(count)} more`,
  movedEvent: (title, when) => `${title}, ${when}`,
  outOf: (value, max) => `${String(value)} of ${String(max)}`,
  more: (count) => `${String(count)} more`,
  levels: (count) => `${String(count)} more levels`,
  edit: (label) => `Edit ${label}`,
  errors: errorsEn,
  details: 'Details',
  seek: 'Seek',
  timeOf: (time, total) => `${time} of ${total}`,
  play: 'Play',
  pause: 'Pause',
  volume: 'Volume',
  mute: 'Mute',
  sidePanel: 'Side panel',
  resize: (label) => `Resize ${label}`,
  enlarge: 'Enlarge',
  picture: 'Picture',
  retry: 'Try again',
  unsaved: 'You have unsaved changes',
  putBack: 'Reset',
  filterBy: (column) => `Filter by ${column}`,
  filteredBy: (column) => `Filtered by ${column}`,
  clearFilters: 'Clear filters',
  minimum: 'Minimum',
  maximum: 'Maximum',
  sortedBy: (column, direction) => `${column}, ${direction}`,
  loading: 'Loading',
  loadMore: 'Load more',
  uploaded: (name) => `${name} uploaded`,
  uploading: (name) => `Uploading ${name}`,
  uploadDone: 'Uploaded',
  cancelUpload: (name) => `Cancel the upload of ${name}`,
  frameFailed: 'This page did not load.',
  frameOpen: 'Open in a new tab',
  frameLoad: (title) => `Load ${title}`,
};

export { ja } from './wordsJa';
export { zhHans } from './wordsZhHans';

/** The words of each language, by its tag: `ja`, `zh-Hans`, `pt-BR`. What is left out stays English. */
export type WordsByLanguage = Partial<Record<string, Partial<Words>>>;

const whole = new WeakMap<Partial<Words>, Words>();
/** The words for a locale: `zh-CN` finds `zh-CN`, `zh-Hans` or `zh`, in this order. */
export function wordsFor(locale: string | undefined, all: WordsByLanguage | undefined): Words {
  if (locale === undefined || all === undefined) return en;
  const { baseName, language, script } = new Intl.Locale(locale).maximize();
  const { region = '' } = new Intl.Locale(baseName);
  const own =
    all[new Intl.Locale(locale).baseName] ??
    all[`${language}-${region}`] ??
    all[`${language}-${script ?? ''}`] ??
    all[language];
  if (own === undefined) return en;
  // The same object as before, so that nothing is drawn again for it
  const words = whole.get(own) ?? { ...en, ...own };
  whole.set(own, words);
  return words;
}

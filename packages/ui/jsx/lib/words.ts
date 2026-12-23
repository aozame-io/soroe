/**
 * The words the components say themselves, such as the name of a button with only an icon. English
 * comes along; other languages are given to the provider: `words={{ ja, 'zh-Hans': zhHans }}`. An app
 * carries only the ones it names.
 */
import { enChat, type ChatWords } from './wordsChat';

export type Words = ChatWords & {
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
  /** Dialogs, notices and the rest */
  close: string;
  /** The button that opens the pages of the app on a small screen, and their list. */
  menu: string;
  skipToContent: string;
  cancel: string;
  copy: string;
  copied: string;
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
  /** Music: the name of the bar that stays on the page, and the buttons of a player. */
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

export const en: Words = {
  ...enChat,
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
  close: 'Close',
  menu: 'Menu',
  skipToContent: 'Skip to the content',
  cancel: 'Cancel',
  copy: 'Copy',
  copied: 'Copied',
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
  seek: 'Seek',
  timeOf: (time, total) => `${time} of ${total}`,
  play: 'Play',
  pause: 'Pause',
  volume: 'Volume',
  mute: 'Mute',
  sidePanel: 'Side panel',
  resize: (label) => `Resize ${label}`,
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

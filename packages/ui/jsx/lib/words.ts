/**
 * The words the components say themselves, such as the name of a button with only an icon. English
 * comes along; other languages are given to the provider: `words={{ ja, 'zh-Hans': zhHans }}`. An app
 * carries only the ones it names.
 */
export type Words = {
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
  retry: string;
};

export const en: Words = {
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
  filterBy: (column) => `Filter by ${column}`,
  filteredBy: (column) => `Filtered by ${column}`,
  clearFilters: 'Clear filters',
  minimum: 'Minimum',
  maximum: 'Maximum',
  sortedBy: (column, direction) => `${column}, ${direction}`,
  loading: 'Loading',
  loadMore: 'Load more',
  retry: 'Try again',
};

export const ja: Words = {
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
  close: '閉じる',
  menu: 'メニュー',
  skipToContent: '本文へ移動',
  cancel: 'キャンセル',
  copy: 'コピー',
  copied: 'コピーしました',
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
  filterBy: (column) => `${column}で絞り込む`,
  filteredBy: (column) => `${column}で絞り込み中`,
  clearFilters: '絞り込みをやめる',
  minimum: '最小',
  maximum: '最大',
  sortedBy: (column, direction) => `${column}、${direction === 'ascending' ? '昇順' : '降順'}`,
  loading: '読み込み中',
  loadMore: 'もっと見る',
  retry: 'やり直す',
};

export const zhHans: Words = {
  previousMonth: '上个月',
  nextMonth: '下个月',
  openCalendar: '打开日历',
  chooseFirstDay: '请选择开始日期',
  chooseLastDay: '请选择结束日期',
  from: '从',
  to: '到',
  previousPage: '上一页',
  nextPage: '下一页',
  openList: '展开列表',
  found: (count) => (count === 0 ? '没有结果' : `${String(count)} 条结果`),
  chosen: '已选择',
  selectAll: '全选',
  remove: (title) => `移除${title}`,
  clear: '清除',
  showPassword: '显示密码',
  decrease: '减少',
  increase: '增加',
  hue: '色相',
  saturation: '饱和度',
  brightness: '亮度',
  colorCode: '颜色代码',
  close: '关闭',
  menu: '菜单',
  skipToContent: '跳到正文',
  cancel: '取消',
  copy: '复制',
  copied: '已复制',
  done: '已完成',
  move: (title) => `移动${title}`,
  moveUp: '上移',
  moveDown: '下移',
  moved: (title, place, count) => `${title}，第 ${String(place)} 项，共 ${String(count)} 项`,
  moveTo: (column) => `移到${column}`,
  movedTo: (title, column, place, count) =>
    `${title}，${column}，第 ${String(place)} 项，共 ${String(count)} 项`,
  today: '今天',
  previousWeek: '上一周',
  nextWeek: '下一周',
  previousDay: '前一天',
  nextDay: '后一天',
  view: '视图',
  allDay: '全天',
  addOn: (day) => `在${day}添加`,
  moreEvents: (count) => `另外 ${String(count)} 项`,
  movedEvent: (title, when) => `${title}，${when}`,
  outOf: (value, max) => `${String(value)}（满分 ${String(max)}）`,
  more: (count) => `另外 ${String(count)} 人`,
  levels: (count) => `另外 ${String(count)} 级`,
  edit: (label) => `编辑${label}`,
  filterBy: (column) => `按${column}筛选`,
  filteredBy: (column) => `已按${column}筛选`,
  clearFilters: '清除筛选',
  minimum: '最小值',
  maximum: '最大值',
  sortedBy: (column, direction) => `${column}，${direction === 'ascending' ? '升序' : '降序'}`,
  loading: '正在加载',
  loadMore: '加载更多',
  retry: '重试',
};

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

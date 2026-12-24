/** The words of the components in Simplified Chinese: `words={{ 'zh-Hans': zhHans }}` on the provider. */
import type { Words } from './words';
import { zhHansAssistant } from './wordsAssistant';
import { zhHansCalc } from './wordsCalc';
import { zhHansCamera } from './wordsCamera';
import { zhHansCards } from './wordsCards';
import { zhHansChat } from './wordsChat';
import { zhHansCodes } from './wordsCodes';
import { zhHansComments } from './wordsComments';
import { zhHansCrop } from './wordsCrop';
import { zhHansDashboard } from './wordsDashboard';
import { zhHansDevice } from './wordsDevice';
import { zhHansDice } from './wordsDice';
import { zhHansDownloads } from './wordsDownloads';
import { zhHansDrag } from './wordsDrag';
import { zhHansDraw } from './wordsDraw';
import { zhHansEmoji } from './wordsEmoji';
import { errorsZhHans } from './wordsErrors';
import { zhHansFiles } from './wordsFiles';
import { zhHansGuide } from './wordsGuide';
import { zhHansIcons } from './wordsIcons';
import { zhHansInstall } from './wordsInstall';
import { zhHansKeyboard } from './wordsKeyboard';
import { zhHansMedia } from './wordsMedia';
import { zhHansMessages } from './wordsMessages';
import { zhHansMusic } from './wordsMusic';
import { zhHansPage } from './wordsPage';
import { paletteZhHans } from './wordsPalette';
import { zhHansPicture } from './wordsPicture';
import { zhHansTime } from './wordsTime';
import { zhHansVideo } from './wordsVideo';
import { zhHansViewers } from './wordsViewers';
import { zhHansVoice } from './wordsVoice';

export const zhHans: Words = {
  ...zhHansChat,
  ...zhHansMessages,
  ...zhHansCamera,
  ...zhHansCrop,
  ...zhHansCodes,
  ...zhHansComments,
  ...zhHansAssistant,
  ...zhHansEmoji,
  ...zhHansVoice,
  ...zhHansViewers,
  ...zhHansMusic,
  ...zhHansFiles,
  ...zhHansGuide,
  ...zhHansIcons,
  ...zhHansInstall,
  ...zhHansDashboard,
  ...zhHansCards,
  ...zhHansDevice,
  ...zhHansDice,
  ...zhHansDownloads,
  ...zhHansDrag,
  ...zhHansDraw,
  ...zhHansPage,
  ...zhHansPicture,
  ...zhHansMedia,
  ...zhHansVideo,
  ...zhHansKeyboard,
  ...zhHansTime,
  ...zhHansCalc,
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
  opacity: '不透明度',
  red: '红',
  green: '绿',
  blue: '蓝',
  colorFormat: '格式',
  pickFromScreen: '从屏幕取色',
  palette: paletteZhHans,
  close: '关闭',
  menu: '菜单',
  skipToContent: '跳到正文',
  cancel: '取消',
  done: '已完成',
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
  errors: errorsZhHans,
  details: '详情',
  seek: '播放位置',
  timeOf: (time, total) => `${time}，共 ${total}`,
  play: '播放',
  pause: '暂停',
  volume: '音量',
  mute: '静音',
  sidePanel: '侧边栏',
  resize: (label) => `调整${label}的宽度`,
  enlarge: '放大',
  picture: '图片',
  retry: '重试',
  unsaved: '有尚未保存的更改',
  putBack: '还原',
  filterBy: (column) => `按${column}筛选`,
  filteredBy: (column) => `已按${column}筛选`,
  clearFilters: '清除筛选',
  minimum: '最小值',
  maximum: '最大值',
  sortedBy: (column, direction) => `${column}，${direction === 'ascending' ? '升序' : '降序'}`,
  loading: '正在加载',
  loadMore: '加载更多',
  frameFailed: '页面未能加载。',
  frameOpen: '在新标签页中打开',
  frameLoad: (title) => `加载${title}`,
};

/** The words of a dashboard and of the periods it shows. They are part of `Words` (./words.ts). */
export type DashboardWords = {
  /** The buttons that take a widget to another place in the order. */
  moveEarlier: string;
  moveLater: string;
  /** The corner of a widget, which changes its size: `Resize Orders`. */
  resizeWidget: (title: string) => string;
  narrower: string;
  wider: string;
  shorter: string;
  taller: string;
  /** Said after its size changed: `Orders, 2 wide, 1 high`. */
  resized: (title: string, width: number, height: number) => string;
  /** Said after it was taken away. */
  removed: (title: string) => string;
  /** DateRangePicker: the name of the periods that are chosen with one press. */
  periods: string;
  /** Stat: said before the number it was, and before the number it is now. */
  statBefore: string;
  statNow: string;
};

export const enDashboard: DashboardWords = {
  moveEarlier: 'Move earlier',
  moveLater: 'Move later',
  resizeWidget: (title) => `Resize ${title}`,
  narrower: 'Narrower',
  wider: 'Wider',
  shorter: 'Shorter',
  taller: 'Taller',
  resized: (title, width, height) => `${title}, ${String(width)} wide, ${String(height)} high`,
  removed: (title) => `${title} removed`,
  periods: 'Periods',
  statBefore: 'Before',
  statNow: 'Now',
};

export const jaDashboard: DashboardWords = {
  moveEarlier: '前へ',
  moveLater: '後ろへ',
  resizeWidget: (title) => `${title}の大きさを変える`,
  narrower: '幅を狭く',
  wider: '幅を広く',
  shorter: '高さを低く',
  taller: '高さを高く',
  resized: (title, width, height) => `${title}、幅 ${String(width)}、高さ ${String(height)}`,
  removed: (title) => `${title}を外しました`,
  periods: '期間',
  statBefore: '前',
  statNow: '今',
};

export const zhHansDashboard: DashboardWords = {
  moveEarlier: '前移',
  moveLater: '后移',
  resizeWidget: (title) => `调整${title}的大小`,
  narrower: '变窄',
  wider: '变宽',
  shorter: '变矮',
  taller: '变高',
  resized: (title, width, height) => `${title}，宽 ${String(width)}，高 ${String(height)}`,
  removed: (title) => `已移除${title}`,
  periods: '时间段',
  statBefore: '之前',
  statNow: '现在',
};

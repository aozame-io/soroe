import { enEvents, jaEvents, zhHansEvents, type EventWords } from './wordsEvents';

/** The words of the stopwatch and the timer. They are part of `Words` (./words.ts). */
export type TimeWords = EventWords & {
  /** The names of the two for screen readers, where the app gives none. */
  stopwatch: string;
  timer: string;
  start: string;
  /** The start button of one that was paused. */
  resume: string;
  reset: string;
  /** The button that ends a lap, and the name of a lap: `Lap 3`. */
  lap: string;
  lapOf: (lap: number) => string;
  /** The column of the time since the start, in the list of laps. */
  total: string;
  /** Said when a timer passes a mark: `1 minute left`. */
  timeLeft: (time: string) => string;
  timeUp: string;
  /** The button that gives a timer more time: `Add 1 minute`. */
  addTime: (time: string) => string;
};

export const enTime: TimeWords = {
  ...enEvents,
  stopwatch: 'Stopwatch',
  timer: 'Timer',
  start: 'Start',
  resume: 'Resume',
  reset: 'Reset',
  lap: 'Lap',
  lapOf: (lap) => `Lap ${String(lap)}`,
  total: 'Total',
  timeLeft: (time) => `${time} left`,
  timeUp: 'Time is up',
  addTime: (time) => `Add ${time}`,
};

export const jaTime: TimeWords = {
  ...jaEvents,
  stopwatch: 'ストップウォッチ',
  timer: 'タイマー',
  start: 'スタート',
  resume: '再開',
  reset: 'リセット',
  lap: 'ラップ',
  lapOf: (lap) => `ラップ ${String(lap)}`,
  total: '合計',
  timeLeft: (time) => `残り ${time}`,
  timeUp: '時間になりました',
  addTime: (time) => `${time} 延長`,
};

export const zhHansTime: TimeWords = {
  ...zhHansEvents,
  stopwatch: '秒表',
  timer: '计时器',
  start: '开始',
  resume: '继续',
  reset: '重置',
  lap: '计次',
  lapOf: (lap) => `计次 ${String(lap)}`,
  total: '总计',
  timeLeft: (time) => `还剩 ${time}`,
  timeUp: '时间到',
  addTime: (time) => `增加 ${time}`,
};

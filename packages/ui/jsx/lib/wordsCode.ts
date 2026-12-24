/** The words of the part that runs code. They are part of `ViewerWords` (./wordsViewers.ts). */
export type CodeWords = {
  runCode: string;
  codeRunning: string;
  codeDone: (ms: number) => string;
  codeFailed: string;
  codeTimeout: string;
  codeStopped: string;
  codeBlocked: string;
  /** The name of the list of what the code wrote and gave. */
  codeOutput: string;
  codeLine: (line: number) => string;
  /** Before what the code gave, for those who do not see its sign. */
  codeResult: string;
  codeFull: (count: number) => string;
};

export const enCode: CodeWords = {
  runCode: 'Run',
  codeRunning: 'Running',
  codeDone: (ms) => `Done in ${String(ms)} ms`,
  codeFailed: 'Stopped by an error',
  codeTimeout: 'Ended: it took too long',
  codeStopped: 'Stopped',
  codeBlocked: 'This page does not allow code to run here.',
  codeOutput: 'Output',
  codeLine: (line) => `line ${String(line)}`,
  codeResult: 'Result:',
  codeFull: (count) => `Only the first ${String(count)} lines are shown.`,
};

export const jaCode: CodeWords = {
  runCode: '実行',
  codeRunning: '実行中',
  codeDone: (ms) => `${String(ms)} ms で完了`,
  codeFailed: 'エラーで止まりました',
  codeTimeout: '時間がかかりすぎたため終了しました',
  codeStopped: '止めました',
  codeBlocked: 'このページではコードを実行できません。',
  codeOutput: '出力',
  codeLine: (line) => `${String(line)} 行目`,
  codeResult: '結果:',
  codeFull: (count) => `最初の ${String(count)} 行だけを表示しています。`,
};

export const zhHansCode: CodeWords = {
  runCode: '运行',
  codeRunning: '正在运行',
  codeDone: (ms) => `已完成，用时 ${String(ms)} 毫秒`,
  codeFailed: '因错误而停止',
  codeTimeout: '用时过长，已结束',
  codeStopped: '已停止',
  codeBlocked: '此页面不允许在这里运行代码。',
  codeOutput: '输出',
  codeLine: (line) => `第 ${String(line)} 行`,
  codeResult: '结果：',
  codeFull: (count) => `仅显示前 ${String(count)} 行。`,
};

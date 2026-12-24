/** The words for the signs of BPMN shapes in the format panel. */
import type { GatewayKind } from './editor/bpmnShapes';
import type { WordOf } from './shapes/bpmnWords';

/** The marks at the foot of a task, by their names in the files. */
export const FOOT_MARKS = [
  'isLoopStandard',
  'isLoopMultiParallel',
  'isLoopMultiSeq',
  'isLoopComp',
  'isLoopSub',
  'isAdHoc',
] as const;
type Of<Name extends string> = Readonly<Record<Name, string>>;

export type BpmnWords = {
  /** Where an event stands in the process. */
  eventAt: string;
  eventsAt: Of<Exclude<WordOf<'outline'>, 'none' | 'eventInt'>>;
  eventSign: string;
  eventSigns: Of<Exclude<WordOf<'symbol'>, 'none' | `${string}Gw`>>;
  taskKind: string;
  taskKinds: Of<WordOf<'taskMarker'>>;
  taskEdge: string;
  taskEdges: Of<WordOf<'bpmnShapeType'>>;
  taskMarks: Of<(typeof FOOT_MARKS)[number]>;
  gatewayKind: string;
  gatewayKinds: Of<GatewayKind>;
  dataWay: string;
  dataWays: Of<WordOf<'bpmnTransferType'>>;
  dataMany: string;
};
const en: BpmnWords = {
  eventAt: 'Event',
  eventsAt: {
    standard: 'Start',
    eventNonint: 'Start, not interrupting',
    catching: 'Intermediate, waits',
    boundInt: 'On an edge',
    boundNonint: 'On an edge, not interrupting',
    throwing: 'Intermediate, sends',
    end: 'End',
  },
  eventSign: 'Sign',
  eventSigns: {
    general: 'None',
    message: 'Message',
    timer: 'Timer',
    escalation: 'Escalation',
    conditional: 'Condition',
    link: 'Link',
    error: 'Error',
    cancel: 'Cancel',
    compensation: 'Compensation',
    signal: 'Signal',
    multiple: 'Multiple',
    parallelMultiple: 'All of several',
    terminate: 'Terminate',
  },
  taskKind: 'Task',
  taskKinds: {
    abstract: 'No sign',
    user: 'User',
    service: 'Service',
    send: 'Send',
    receive: 'Receive',
    manual: 'By hand',
    businessRule: 'Business rule',
    script: 'Script',
  },
  taskEdge: 'Edge',
  taskEdges: {
    none: 'Plain',
    subprocess: 'Event subprocess',
    call: 'Call',
    transaction: 'Transaction',
  },
  taskMarks: {
    isLoopStandard: 'Repeats',
    isLoopMultiParallel: 'Several at once',
    isLoopMultiSeq: 'Several in turn',
    isLoopComp: 'Compensates',
    isLoopSub: 'Has steps inside',
    isAdHoc: 'In any order',
  },
  gatewayKind: 'Gateway',
  gatewayKinds: {
    exclusive: 'Exclusive',
    parallel: 'Parallel',
    inclusive: 'Inclusive',
    event: 'By event',
    complex: 'Complex',
  },
  dataWay: 'Data',
  dataWays: { none: 'Plain', input: 'Input', output: 'Output' },
  dataMany: 'Several',
};
const ja: BpmnWords = {
  eventAt: 'イベント',
  eventsAt: {
    standard: '開始',
    eventNonint: '開始（非中断）',
    catching: '中間（受け取る）',
    boundInt: '境界',
    boundNonint: '境界（非中断）',
    throwing: '中間（送る）',
    end: '終了',
  },
  eventSign: '記号',
  eventSigns: {
    general: 'なし',
    message: 'メッセージ',
    timer: 'タイマー',
    escalation: 'エスカレーション',
    conditional: '条件',
    link: 'リンク',
    error: 'エラー',
    cancel: 'キャンセル',
    compensation: '補償',
    signal: 'シグナル',
    multiple: '複数',
    parallelMultiple: '複数のすべて',
    terminate: '強制終了',
  },
  taskKind: 'タスク',
  taskKinds: {
    abstract: '記号なし',
    user: 'ユーザー',
    service: 'サービス',
    send: '送信',
    receive: '受信',
    manual: '手作業',
    businessRule: 'ビジネスルール',
    script: 'スクリプト',
  },
  taskEdge: '枠',
  taskEdges: {
    none: 'ふつう',
    subprocess: 'イベントサブプロセス',
    call: '呼び出し',
    transaction: 'トランザクション',
  },
  taskMarks: {
    isLoopStandard: '繰り返す',
    isLoopMultiParallel: '複数を同時に行う',
    isLoopMultiSeq: '複数を順に行う',
    isLoopComp: '補償する',
    isLoopSub: '中に手順がある',
    isAdHoc: '順番を決めない',
  },
  gatewayKind: 'ゲートウェイ',
  gatewayKinds: {
    exclusive: '排他',
    parallel: '並列',
    inclusive: '包含',
    event: 'イベントベース',
    complex: '複合',
  },
  dataWay: 'データ',
  dataWays: { none: 'ふつう', input: '入力', output: '出力' },
  dataMany: '複数ある',
};
const zh: BpmnWords = {
  eventAt: '事件',
  eventsAt: {
    standard: '开始',
    eventNonint: '开始（非中断）',
    catching: '中间（捕获）',
    boundInt: '边界',
    boundNonint: '边界（非中断）',
    throwing: '中间（抛出）',
    end: '结束',
  },
  eventSign: '标记',
  eventSigns: {
    general: '无',
    message: '消息',
    timer: '定时器',
    escalation: '升级',
    conditional: '条件',
    link: '链接',
    error: '错误',
    cancel: '取消',
    compensation: '补偿',
    signal: '信号',
    multiple: '多重',
    parallelMultiple: '并行多重',
    terminate: '终止',
  },
  taskKind: '任务',
  taskKinds: {
    abstract: '无标记',
    user: '用户',
    service: '服务',
    send: '发送',
    receive: '接收',
    manual: '手工',
    businessRule: '业务规则',
    script: '脚本',
  },
  taskEdge: '边框',
  taskEdges: { none: '普通', subprocess: '事件子流程', call: '调用', transaction: '事务' },
  taskMarks: {
    isLoopStandard: '循环',
    isLoopMultiParallel: '多实例并行',
    isLoopMultiSeq: '多实例顺序',
    isLoopComp: '补偿',
    isLoopSub: '内含步骤',
    isAdHoc: '不定顺序',
  },
  gatewayKind: '网关',
  gatewayKinds: {
    exclusive: '排他',
    parallel: '并行',
    inclusive: '包容',
    event: '基于事件',
    complex: '复杂',
  },
  dataWay: '数据',
  dataWays: { none: '普通', input: '输入', output: '输出' },
  dataMany: '集合',
};
export const BPMN_WORDS = { en, ja, zh };

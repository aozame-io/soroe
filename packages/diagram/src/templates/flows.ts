/** Drawings to begin with: ways that something takes. */
import { lanesWith } from './builders';
import { fromMermaid, type Template } from './template';

export const FLOWS: readonly Template[] = [
  {
    kind: 'flows',
    words: {
      en: [
        'Approval',
        'Something is needed',
        'Write the request',
        'Approved?',
        'yes',
        'Order it',
        'no',
        'Change the request',
      ],
      ja: [
        '承認の流れ',
        '必要なものがある',
        '申請を書く',
        '承認された？',
        'はい',
        '発注する',
        'いいえ',
        '申請を直す',
      ],
      zh: ['审批流程', '有采购需求', '填写申请', '是否批准？', '是', '下单', '否', '修改申请'],
    },
    draw: fromMermaid(`flowchart TD
start([$1]):::blue --> write[$2] --> ask{$3}:::yellow
ask -- $4 --> done([$5]):::green
ask -- $6 --> change[$7]:::red --> write`),
  },
  {
    kind: 'flows',
    words: {
      en: [
        'Finding a fault',
        'Does it turn on?',
        'no',
        'Is it plugged in?',
        'yes',
        'Is there a picture?',
        'Plug it in',
        'Have it repaired',
        'Check the cable',
        'Start it again',
      ],
      ja: [
        '故障の調べ方',
        '電源は入る？',
        'いいえ',
        'コンセントに\nつながっている？',
        'はい',
        '画面は映る？',
        'コンセントにつなぐ',
        '修理に出す',
        'ケーブルを確かめる',
        '再起動する',
      ],
      zh: [
        '故障排查',
        '能开机吗？',
        '否',
        '插上电源了吗？',
        '是',
        '有画面吗？',
        '插上电源',
        '送修',
        '检查连接线',
        '重新启动',
      ],
    },
    draw: fromMermaid(`flowchart TD
on{"$1"}:::yellow
on -- $2 --> plug{"$3"}:::yellow
on -- $4 --> picture{"$5"}:::yellow
plug -- $2 --> a["$6"]:::green
plug -- $4 --> b["$7"]:::red
picture -- $2 --> c["$8"]:::green
picture -- $4 --> d["$9"]:::green`),
  },
  {
    kind: 'flows',
    words: {
      en: [
        'Flow across departments',
        'Customer',
        'Sales',
        'Warehouse',
        'Order',
        'Check the order',
        'Pack',
        'Send',
        'Receive',
      ],
      ja: [
        '部門をまたぐ流れ',
        'お客さま',
        '営業',
        '倉庫',
        '注文する',
        '注文を確かめる',
        '梱包する',
        '発送する',
        '受け取る',
      ],
      zh: ['跨部门流程', '客户', '销售', '仓库', '下单', '核对订单', '打包', '发货', '收货'],
    },
    draw: ([, customer = '', sales = '', store = '', ...steps], home) =>
      lanesWith(
        [customer, sales, store],
        [
          [0, 0, 'ellipse'],
          [1, 1, 'rectangle'],
          [2, 2, 'rectangle'],
          [2, 3, 'rectangle'],
          [0, 4, 'ellipse'],
        ],
        steps,
        home,
      ),
  },
];

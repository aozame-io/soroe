/** Drawings to begin with: people, ideas and plans. */
import { boardWith, comparedIn, mindMap, quarters, timeline } from './builders';
import { fromText, type Template } from './template';

export const PLANS: readonly Template[] = [
  {
    kind: 'plans',
    words: {
      en: ['Mind map', 'Idea', 'Who', 'What', 'When', 'How', 'one', 'two'],
      ja: ['マインドマップ', 'アイデア', 'だれ', '何を', 'いつ', 'どうやって', '1つ目', '2つ目'],
      zh: ['思维导图', '想法', '谁', '什么', '何时', '如何', '第一点', '第二点'],
    },
    draw: ([, root = '', a = '', b = '', c = '', d = '', ...leaves], home) =>
      mindMap(root, [a, b, c, d], leaves, home),
  },
  {
    kind: 'plans',
    words: {
      en: [
        'Organization',
        'Management',
        'Product',
        'Sales',
        'Office',
        'Design',
        'Engineering',
        'Support',
      ],
      ja: ['組織図', '経営', '製品', '営業', '総務', 'デザイン', '開発', 'サポート'],
      zh: ['组织结构图', '管理层', '产品', '销售', '行政', '设计', '研发', '客服'],
    },
    draw: fromText(`# label: %name%
# style: rounded=1;fillColor=%fill%;strokeColor=%stroke%;
# connect: {"from": "over", "to": "id", "invert": true, "style": "endArrow=none;edgeStyle=orthogonalEdgeStyle;"}
# width: 120
# height: 40
# layout: verticalflow
# levelspacing: 40
# ignore: id,over,fill,stroke
id,name,over,fill,stroke
a,$1,,#d6e8fb,#1f5fbf
b,$2,a,#d8f0dc,#1e7a3c
c,$3,a,#fdeccf,#b45f06
d,$4,a,#e6defa,#6b3fc4
e,$5,b,#ffffff,#1e7a3c
f,$6,b,#ffffff,#1e7a3c
g,$7,c,#ffffff,#b45f06`),
  },
  {
    kind: 'plans',
    words: {
      en: [
        'Board of tasks',
        'To do',
        'Doing',
        'Done',
        'Write the text',
        'Choose pictures',
        'Draw the page',
        'Agree on the goal',
      ],
      ja: [
        '作業のボード',
        'これから',
        '作業中',
        '完了',
        '文章を書く',
        '写真を選ぶ',
        'ページを描く',
        '目標を決める',
      ],
      zh: ['任务看板', '待办', '进行中', '已完成', '撰写文字', '挑选图片', '绘制页面', '确定目标'],
    },
    draw: ([, todo = '', doing = '', done = '', a = '', b = '', c = '', d = ''], home) =>
      boardWith(
        [
          [todo, a, b],
          [doing, c],
          [done, d],
        ],
        home,
      ),
  },
  {
    kind: 'plans',
    words: {
      en: ['Timeline', 'January', 'February', 'March', 'April', 'Plan', 'Build', 'Try out', 'Open'],
      ja: ['タイムライン', '1月', '2月', '3月', '4月', '計画する', '作る', '試す', '公開する'],
      zh: ['时间线', '1月', '2月', '3月', '4月', '规划', '制作', '试用', '上线'],
    },
    draw: ([, ...words], home) => timeline(words.slice(0, 4), words.slice(4), home),
  },
  {
    kind: 'plans',
    words: {
      en: [
        'Strengths and weaknesses (SWOT)',
        'Strengths',
        'Weaknesses',
        'Opportunities',
        'Threats',
        'What do we do well?',
        'What do others do better?',
        'What could help us?',
        'What could stop us?',
      ],
      ja: [
        '強みと弱み（SWOT）',
        '強み',
        '弱み',
        '機会',
        '脅威',
        '得意なことは？',
        'ほかに負けていることは？',
        '追い風になることは？',
        '妨げになることは？',
      ],
      zh: [
        '优势与劣势（SWOT）',
        '优势',
        '劣势',
        '机会',
        '威胁',
        '我们擅长什么？',
        '别人哪里做得更好？',
        '什么能帮助我们？',
        '什么会阻碍我们？',
      ],
    },
    draw: ([, ...words], home) => quarters(words.slice(0, 4), words.slice(4), home),
  },
  {
    kind: 'plans',
    words: {
      en: [
        'Comparison',
        'What to choose',
        'Choice A',
        'Choice B',
        'Choice C',
        'Price',
        'Time',
        'Risk',
      ],
      ja: ['比較の表', 'どれを選ぶか', '案 A', '案 B', '案 C', '費用', '期間', 'リスク'],
      zh: ['对比表', '如何选择', '方案 A', '方案 B', '方案 C', '费用', '时间', '风险'],
    },
    draw: ([, title = '', a = '', b = '', c = '', ...rows], home) =>
      comparedIn(title, [a, b, c], rows, home),
  },
];

/**
 * The words of the generated docs pages in the other languages. English stands in the comments of the
 * code. A description of a component or a story is under its id, everything else under its English text.
 */
const ja: Record<string, string> = {
  'On this page': 'このページの内容',

  'pages-dashboard':
    'チームが最初に見るページです。集計した数字、最近のタスク、進み具合、手の空いている人が並びます。',
  'Days to look back': '何日前までさかのぼるか',
  'Last 7 days': '直近 7 日間',
  'Last 30 days': '直近 30 日間',
  'Lists who works here, next to the tasks': 'タスクの横に、チームのメンバーを並べる',
  'pages-tasks': 'チームの全タスクです。状態で絞り込んだり、ページをめくったりできます。',
  'pages-projects':
    'チームの全プロジェクトです。段階で絞り込んだり、追いかけたいものをピン留めしたりできます。',
  'pages-member': 'チームの 1 人のページです。直近 30 日間の数字とタスクを表示します。',
  'Tasks of the whole team': 'チーム全体のタスク',
  'pages-newproject':
    '新しいプロジェクトを 3 ステップで作ります。名前を付け、メンバーを招待すれば完了です。',
  'pages-task':
    '`/tasks/:taskId` のページです。タスクはルートの loader から、開いているタブは URL から決まります。',

  'components-button':
    'ボタンは操作を始めるためのものです。`primary` のボタンは、1 つの画面に **1 つ**だけ置きます。',
  'What happens on click, as a verb: "Add a task"':
    '押すと何が起きるかを動詞で書く（例: "Add a task"）',
  'One primary per view': 'primary は 1 つの画面に 1 つ',
  'Shown before the label': 'ラベルの前に表示する',
  'Shows a spinner and ignores clicks': 'スピナーを表示し、クリックを受け付けない',
  'components-button--overview':
    'ボタンのすべての形を 1 ページに並べています。コントロールを変えると、全部が変わります。',
  'components-button--danger': '取り消せない操作に使います。実行する前に確認してください。',
  'components-button--every-state':
    'ホバー・フォーカス・押した状態を横に並べています。ポインターは要りません。',
  'components-button--click-is-tested':
    'クリックはテストになっています。ストーリーを開いたときと、CI の `soroe test` で動きます。',
  'components-button--legacy': '以前の見た目です。すべてのページの移行が終わるまで残しています。',

  'components-appbar': 'どのページでも一番上にある、アプリの名前とメニューです。',
  'The page you are on. Left out on pages that are not in the menu':
    '今いるページ。メニューに無いページでは省く',
  'Stands at the end of the bar': 'バーの端に置くもの',

  'components-focustimer':
    '休まずに作業しているあいだ回り続け、起きたことをコンソールに書き出します。',
  'components-focustimer--reduced-motion': '動きを減らす設定を、ストーリー自身が固定しています。',

  'components-progresschart':
    '週ごとに終わったタスクの数です。ライブラリーを使わず、SVG だけで描いています。',
  'Tasks done each week, oldest first': '週ごとに終わったタスクの数。古い順',
  'How many of the latest weeks to draw': '直近の何週間分を描くか',
  'Draws the average as a dashed line': '平均を破線で描く',
  'components-progresschart--from-loader':
    'ストーリーを描画する前に、loader が数字を取ってきます。',

  'components-projectcard':
    'チームのプロジェクト 1 件です。ロケールのメニューで選んだ言語で表示します。',

  'components-promobanner': 'アプリの一番上で、キャンペーンを知らせます。',
  'Percent off, 0 to 70': '割引率（%）。0 から 70 まで',
  'Background. Pick a dark one: the text is white': '背景の色。文字が白いので、暗い色を選ぶ',
  'Who sees the banner': 'バナーを見せる相手',
  'Last day of the offer': 'キャンペーンの最終日',
  'Text and link of the button': 'ボタンの文字とリンク先',
  Content: '内容',
  Look: '見た目',
  Deadline: '期限',
  'Free plan': '無料プラン',
  'Team plan': 'チームプラン',
  Enterprise: 'エンタープライズ',
  Left: '左',
  Center: '中央',
  'components-promobanner--split-test':
    '`experimental` タグが付いているので、フィルターで選ぶまでサイドバーに出ません。',
  'components-promobanner--on-phone':
    'ツールバーで何を選んでも、スマートフォンのビューポートで表示します。',

  'components-quantitypicker':
    'CSF ファクトリーで書いたストーリーです。`preview.meta()` と `meta.story()` を使い、テストもストーリーに付けています。',
  'How many are chosen now': '今選んでいる数',

  'components-statcard': 'ダッシュボードの数字 1 つ分です。',
  'Percent, compared with the period before': '前の期間と比べた増減（%）',

  'components-statusbadge':
    'タスクの今の状態です。アクセントカラー以外の色を使うのは、状態を示すところだけです。',

  'components-taskstable': 'タスクを新しい順に、1 ページずつ表示します。',
  'Tasks on one page': '1 ページに表示するタスクの数',
  'Makes each title a link to the task': 'タイトルを、そのタスクへのリンクにする',

  'components-teamlist': 'チームのメンバーの一覧です。名前を押すと、その人のページに移ります。',

  'components-workload':
    '今週まだ時間のある人を、`GET /api/workload` から取ってきて表示します。マネージャーは仕事を割り振り直せます。',

  'quality-accessibility': '同じヒントの、アクセシビリティのチェックを受ける前と後です。',
  'quality-accessibility--too-faint':
    'わざと違反させています。白地にグレーの文字で、コントラスト比は 1.9 です。`todo` にしてあるので、報告はされますが CI は落ちません。',
};

const zh: Record<string, string> = {
  'On this page': '本页内容',

  'pages-dashboard': '团队最先看到的页面：各项数字、最近的任务、进度，以及谁还有空。',
  'Days to look back': '回看多少天',
  'Last 7 days': '最近 7 天',
  'Last 30 days': '最近 30 天',
  'Lists who works here, next to the tasks': '在任务旁列出团队成员',
  'pages-tasks': '团队的全部任务：可以按状态筛选，也可以翻页。',
  'pages-projects': '团队的全部项目：可以按阶段筛选，并固定你关注的项目。',
  'pages-member': '团队中一位成员的页面：最近 30 天的数字和任务。',
  'Tasks of the whole team': '整个团队的任务',
  'pages-newproject': '三步新建一个项目：取名、邀请成员、完成。',
  'pages-task': '`/tasks/:taskId`：任务来自路由的 loader，打开的标签页来自 URL。',

  'components-button': '按钮用于开始一个操作。每个界面只用**一个** `primary` 按钮。',
  'What happens on click, as a verb: "Add a task"': '用动词写明点击后会发生什么，例如 "Add a task"',
  'One primary per view': '每个界面只用一个 primary',
  'Shown before the label': '显示在标签前面',
  'Shows a spinner and ignores clicks': '显示加载动画，并忽略点击',
  'components-button--overview': '在一页上展示按钮的所有样子。修改控件，全部都会跟着变。',
  'components-button--danger': '用于无法撤销的操作。执行前请先确认。',
  'components-button--every-state': '悬停、聚焦和按下的状态并排显示，不需要用指针操作。',
  'components-button--click-is-tested':
    '这次点击就是一个测试：打开故事时会运行，在 CI 中用 `soroe test` 也会运行。',
  'components-button--legacy': '旧的外观，保留到所有页面都迁移完为止。',

  'components-appbar': '每个页面的顶部：应用名称和菜单。',
  'The page you are on. Left out on pages that are not in the menu':
    '当前所在的页面。不在菜单中的页面则省略',
  'Stands at the end of the bar': '放在顶栏末尾的内容',

  'components-focustimer': '有人不间断工作时会一直转动，并把发生的事写到控制台。',
  'components-focustimer--reduced-motion': '由故事自己固定“减少动态效果”的设置。',

  'components-progresschart': '每周完成的任务数，只用 SVG 绘制。',
  'Tasks done each week, oldest first': '每周完成的任务数，从最早的一周开始',
  'How many of the latest weeks to draw': '绘制最近多少周',
  'Draws the average as a dashed line': '用虚线画出平均值',
  'components-progresschart--from-loader': '在故事渲染之前，由 loader 获取数字。',

  'components-projectcard': '团队的一个项目，以“区域设置”菜单中所选的语言显示。',

  'components-promobanner': '在应用顶部宣布一项优惠。',
  'Percent off, 0 to 70': '折扣百分比，0 到 70',
  'Background. Pick a dark one: the text is white': '背景色。文字是白色的，请选深色',
  'Who sees the banner': '谁会看到这条横幅',
  'Last day of the offer': '优惠的最后一天',
  'Text and link of the button': '按钮的文字和链接',
  Content: '内容',
  Look: '外观',
  Deadline: '截止日期',
  'Free plan': '免费版',
  'Team plan': '团队版',
  Enterprise: '企业版',
  Left: '左',
  Center: '居中',
  'components-promobanner--split-test':
    '带有 `experimental` 标签，在筛选器中选中它之前不会出现在侧边栏。',
  'components-promobanner--on-phone': '无论工具栏选了什么，都固定用手机视口显示。',

  'components-quantitypicker':
    '用 CSF 工厂函数编写：`preview.meta()`、`meta.story()`，以及附加在故事上的测试。',
  'How many are chosen now': '当前选择的数量',

  'components-statcard': '仪表盘上的一个数字。',
  'Percent, compared with the period before': '与上一时段相比的百分比变化',

  'components-statusbadge': '任务当前的状态。只有状态会使用强调色以外的颜色。',

  'components-taskstable': '任务列表，最新的在前，每次显示一页。',
  'Tasks on one page': '每页显示的任务数',
  'Makes each title a link to the task': '让每个标题都链接到对应的任务',

  'components-teamlist': '团队成员列表。点击名字会打开那个人的页面。',

  'components-workload': '本周谁还有时间，数据来自 `GET /api/workload`。经理可以重新分配工作。',

  'quality-accessibility': '同一条提示，在无障碍检查之前和之后的样子。',
  'quality-accessibility--too-faint':
    '故意不通过：白底灰字，对比度只有 1.9。设为 `todo` 后会报告问题，但不会让 CI 失败。',
};

export const docsTexts: Record<string, Record<string, string>> = { ja, 'zh-CN': zh };

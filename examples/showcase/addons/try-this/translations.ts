/** The panel's texts in the other languages of Soroe's own screens. English stands in the stories. */
export const translations: Record<string, Record<string, string>> = {
  ja: {
    'Try this': '試してみよう',
    'Read the docs': 'ドキュメントを読む',
    'Nothing special here: open Controls and play.':
      '特別な仕掛けはありません。コントロールを開いて、自由に触ってみてください。',
    'Objects as controls, and generated docs':
      'オブジェクトのコントロールと、自動で作られるドキュメント',
    'Controls: edit the coffee as JSON, for example its price or color.':
      'コントロール: コーヒーを JSON のまま編集できます。値段や色を変えてみてください。',
    'Press I, then hover the card: fonts, colors and contrast of each element.':
      'I キーを押してカードにポインターを重ねると、要素ごとの書体・色・コントラストが出ます。',
    'Docs, above the stories: the page is made from the types and comments in the code.':
      'ストーリーの上にあるドキュメントは、コードの型とコメントから作られたページです。',
    'Code: the source of the story you see, with your values in it.':
      'コード: 見ているストーリーのソースです。変えた値も入っています。',
    'Live props': '動かしながら変える props',
    'Controls: drag weeks and switch kind. The chart redraws without a reload.':
      'コントロール: weeks をドラッグしたり、kind を切り替えたりすると、再読み込みなしでグラフが描き直されます。',
    'Theme: without a color of its own, the chart takes the brand color.':
      'テーマ: 色を指定しないと、グラフはブランドの色になります。',
    'Vision simulator in the toolbar: see it as people with color blindness do.':
      'ツールバーの視覚フィルター: 色覚の違う人にどう見えるかを確かめられます。',
    'Every kind of control': 'あらゆる種類のコントロール',
    'Drag the discount, pick a color, check another audience, change the date.':
      '割引率をドラッグし、色を選び、対象の客層を足し、日付を変えてみてください。',
    'Turn showDeadline off: the date control goes away with it.':
      'showDeadline をオフにすると、日付のコントロールも一緒に消えます。',
    'Copy the link from the toolbar: your values are in it, so a colleague sees the same banner.':
      'ツールバーからリンクをコピーすると、変えた値も入ります。受け取った人にも同じバナーが見えます。',
    'Mocked requests and modules': 'リクエストとモジュールのモック',
    'The component really calls fetch: Mock Service Worker answers. There is no server.':
      'コンポーネントは本当に fetch を呼び、Mock Service Worker が答えます。サーバーはありません。',
    'Loading, Server error and Empty are the same component with another answer.':
      'Loading・Server Error・Empty は、返ってくる答えだけが違う同じコンポーネントです。',
    'As manager: the session module is replaced, so another role is signed in.':
      'As Manager: セッションのモジュールを差し替えて、別の役割でログインした状態にしています。',
    'Color blindness and backgrounds': '色覚の違いと背景',
    'Vision simulator in the toolbar: the words still tell the states apart.':
      'ツールバーの視覚フィルター: 色が見分けにくくても、言葉で状態がわかります。',
    'Background menu: see it on paper, mint or night.':
      '背景のメニュー: Paper・Mint・Night の上に置いて見比べられます。',
    'Pages that need a router': 'ルーターが必要なページ',
    'Click Delivery: the page navigates, inside the story.':
      'Delivery を押すと、ストーリーの中でページが移動します。',
    'Open the React Router panel: the loader call and each navigation are listed.':
      'React Router のパネルを開くと、loader の呼び出しと移動の記録が並びます。',
    'Themes, languages and screen sizes': 'テーマ・言語・画面の大きさ',
    'Theme menu: Indigo, Forest or Sunset.':
      'テーマのメニュー: Indigo・Forest・Sunset から選べます。',
    'Sun / moon button: the catalog and the shop turn dark together.':
      '太陽・月のボタン: カタログと店の画面が一緒に暗くなります。',
    'Locale menu: Japanese, Chinese, or Arabic, which also turns the page right to left.':
      'ロケールのメニュー: 日本語・中国語・アラビア語に変えられます。アラビア語ではページが右から左になります。',
    'Viewport menu: look at it on a phone, and rotate it.':
      'ビューポートのメニュー: スマートフォンの大きさで見たり、回転させたりできます。',
    'Accessibility checks': 'アクセシビリティのチェック',
    'Too faint: open Accessibility. The violation names the element and the rule.':
      'Too Faint: アクセシビリティを開くと、違反した要素とルールの名前が出ます。',
    'Highlight it on the canvas with the eye button.':
      '目のボタンで、キャンバスの該当箇所を目立たせられます。',
    'Fixed: the same text passes. In CI, `soroe test` fails on violations.':
      'Fixed: 同じ文章が合格します。CI では、違反があると `soroe test` が失敗します。',
    'Vision simulator in the toolbar: blur, color blindness, grayscale.':
      'ツールバーの視覚フィルター: かすみ目・色覚の違い・グレースケールを試せます。',
    'A whole page in the catalog': 'カタログの中の、まるごと 1 ページ',
    'Controls: rename the shop, look at the last 7 days, or hide the team.':
      'コントロール: 店の名前を変えたり、直近 7 日間に切り替えたり、チームを隠したりできます。',
    'Sun / moon button: the catalog and the page turn dark together.':
      '太陽・月のボタン: カタログとページが一緒に暗くなります。',
    'Locale menu: the same page in Japanese, Chinese or Arabic.':
      'ロケールのメニュー: 同じページを、英語・中国語・アラビア語でも見られます。',
    'Viewport menu: the same page on a phone.':
      'ビューポートのメニュー: 同じページをスマートフォンの大きさで見られます。',
    'The stock at the end of the page comes from a mocked server.':
      'ページの最後にある在庫は、モックのサーバーから届いています。',
    'Interaction tests': 'インタラクションテスト',
    'Open Interactions: every click and check of the play function is listed, in steps.':
      'インタラクションを開くと、play 関数のクリックと確認が、ステップごとに並びます。',
    'Step back and forward through them and watch the form change.':
      'ステップを行き来して、フォームが変わるようすを見てください。',
    'Run it again with the rerun button. `soroe test` runs the same in CI.':
      '再実行のボタンでもう一度動かせます。CI では `soroe test` が同じものを動かします。',
    'Rendering in the toolbar: ask for reduced motion, more contrast or print styles.':
      'ツールバーの表示環境: 動きを減らす設定、強いコントラスト、印刷用のスタイルを試せます。',
    'Measure and inspect': '寸法を測って、要素を調べる',
    'Press M and hover a cell: its margin, border, padding and size.':
      'M キーを押してセルにポインターを重ねると、マージン・枠線・パディング・大きさが出ます。',
    'Press I and hover again: fonts, colors and contrast.':
      'I キーを押してもう一度重ねると、書体・色・コントラストが出ます。',
    'Toolbar: outline every element of the table.':
      'ツールバー: 表のすべての要素に枠線を付けられます。',
    'Controls, actions, design specs and tag badges':
      'コントロール・アクション・デザインの仕様・タグのバッジ',
    'Controls: type another label, pick a variant and an icon.':
      'コントロール: ラベルを書き換えて、種類とアイコンを選んでみてください。',
    'Click the button, then open Actions: every call is logged with its arguments.':
      'ボタンを押してからアクションを開くと、呼び出しが引数つきで記録されています。',
    'Design: the spec sits next to the component.':
      'デザイン: 仕様をコンポーネントの隣で見られます。',
    'Toolbar: measure the button, outline its elements, or switch the Theme.':
      'ツールバー: ボタンの寸法を測る、要素に枠線を付ける、テーマを切り替える、ができます。',
    'One component, every look': '1 つのコンポーネントの、すべての見た目',
    'Controls: type another label or pick an icon. Every button follows.':
      'コントロール: ラベルを書き換えたりアイコンを選んだりすると、すべてのボタンが変わります。',
    'Theme menu: Indigo, Forest or Sunset. The sun / moon button turns it all dark.':
      'テーマのメニュー: Indigo・Forest・Sunset から選べます。太陽・月のボタンで全体が暗くなります。',
    'Hover, focus and pressed are held in place by the pseudo states addon.':
      'ホバー・フォーカス・押した状態は、疑似状態のアドオンが保っています。',
    'Open Accessibility: contrast and names of all the buttons are checked at once.':
      'アクセシビリティを開くと、すべてのボタンのコントラストと名前をまとめて確かめられます。',
    'Pseudo states': '疑似状態',
    'Nothing is hovered or focused here: the addon forces the CSS states.':
      '実際にはホバーもフォーカスもしていません。アドオンが CSS の状態を作っています。',
    'Toolbar: turn a state on for every element of the story.':
      'ツールバー: ストーリーのすべての要素を、まとめて同じ状態にできます。',
    'Switch Theme to Sunset, then the catalog to dark: all states follow.':
      'テーマを Sunset に、カタログをダークに切り替えると、すべての状態が付いてきます。',
    'Links between stories': 'ストーリーどうしのリンク',
    'Click the button: it opens the Checkout page, like a click-through prototype.':
      'ボタンを押すと、クリックで進むプロトタイプのように Checkout のページが開きます。',
  },
  'zh-CN': {
    'Try this': '试一试',
    'Read the docs': '阅读文档',
    'Nothing special here: open Controls and play.': '这里没有特别之处：打开“控件”随意试试吧。',
    'Objects as controls, and generated docs': '对象类型的控件，以及自动生成的文档',
    'Controls: edit the coffee as JSON, for example its price or color.':
      '控件：以 JSON 形式编辑咖啡数据，例如价格或颜色。',
    'Press I, then hover the card: fonts, colors and contrast of each element.':
      '按 I 键后将指针移到卡片上：查看每个元素的字体、颜色和对比度。',
    'Docs, above the stories: the page is made from the types and comments in the code.':
      '故事上方的文档：这个页面由代码中的类型和注释生成。',
    'Code: the source of the story you see, with your values in it.':
      '代码：当前故事的源代码，其中包含你修改过的值。',
    'Live props': '实时修改属性',
    'Controls: drag weeks and switch kind. The chart redraws without a reload.':
      '控件：拖动 weeks、切换 kind，图表无需重新加载即可重绘。',
    'Theme: without a color of its own, the chart takes the brand color.':
      '主题：未指定颜色时，图表会使用品牌色。',
    'Vision simulator in the toolbar: see it as people with color blindness do.':
      '工具栏中的视觉滤镜：体验色觉障碍人士看到的效果。',
    'Every kind of control': '各种类型的控件',
    'Drag the discount, pick a color, check another audience, change the date.':
      '拖动折扣、选择颜色、勾选其他受众、修改日期。',
    'Turn showDeadline off: the date control goes away with it.':
      '关闭 showDeadline：日期控件会随之消失。',
    'Copy the link from the toolbar: your values are in it, so a colleague sees the same banner.':
      '从工具栏复制链接：其中包含你修改的值，同事打开后会看到同样的横幅。',
    'Mocked requests and modules': '模拟请求与模块',
    'The component really calls fetch: Mock Service Worker answers. There is no server.':
      '组件确实调用了 fetch，由 Mock Service Worker 应答。并没有服务器。',
    'Loading, Server error and Empty are the same component with another answer.':
      'Loading、Server Error 和 Empty 是同一个组件，只是收到的应答不同。',
    'As manager: the session module is replaced, so another role is signed in.':
      'As Manager：会话模块被替换，因此以另一种角色登录。',
    'Color blindness and backgrounds': '色觉障碍与背景',
    'Vision simulator in the toolbar: the words still tell the states apart.':
      '工具栏中的视觉滤镜：即使颜色难以分辨，文字仍能区分各个状态。',
    'Background menu: see it on paper, mint or night.':
      '背景菜单：在 Paper、Mint 或 Night 背景上查看。',
    'Pages that need a router': '需要路由的页面',
    'Click Delivery: the page navigates, inside the story.': '点击 Delivery：页面在故事内部导航。',
    'Open the React Router panel: the loader call and each navigation are listed.':
      '打开 React Router 面板：列出 loader 调用和每次导航。',
    'Themes, languages and screen sizes': '主题、语言与屏幕尺寸',
    'Theme menu: Indigo, Forest or Sunset.': '主题菜单：Indigo、Forest 或 Sunset。',
    'Sun / moon button: the catalog and the shop turn dark together.':
      '太阳 / 月亮按钮：目录和店铺页面会一起变暗。',
    'Locale menu: Japanese, Chinese, or Arabic, which also turns the page right to left.':
      '区域设置菜单：日语、中文或阿拉伯语，其中阿拉伯语会让页面从右到左排列。',
    'Viewport menu: look at it on a phone, and rotate it.': '视口菜单：以手机尺寸查看，并可旋转。',
    'Accessibility checks': '无障碍检查',
    'Too faint: open Accessibility. The violation names the element and the rule.':
      'Too Faint：打开“无障碍”，违规项会指出元素和规则。',
    'Highlight it on the canvas with the eye button.': '用眼睛按钮在画布上高亮该元素。',
    'Fixed: the same text passes. In CI, `soroe test` fails on violations.':
      'Fixed：同样的文字可以通过。在 CI 中，存在违规时 `soroe test` 会失败。',
    'Vision simulator in the toolbar: blur, color blindness, grayscale.':
      '工具栏中的视觉滤镜：模糊、色觉障碍、灰度。',
    'A whole page in the catalog': '目录中的完整页面',
    'Controls: rename the shop, look at the last 7 days, or hide the team.':
      '控件：修改店名、查看最近 7 天，或隐藏团队。',
    'Sun / moon button: the catalog and the page turn dark together.':
      '太阳 / 月亮按钮：目录和页面会一起变暗。',
    'Locale menu: the same page in Japanese, Chinese or Arabic.':
      '区域设置菜单：同一页面的英语、日语或阿拉伯语版本。',
    'Viewport menu: the same page on a phone.': '视口菜单：在手机尺寸下查看同一页面。',
    'The stock at the end of the page comes from a mocked server.':
      '页面末尾的库存数据来自模拟服务器。',
    'Interaction tests': '交互测试',
    'Open Interactions: every click and check of the play function is listed, in steps.':
      '打开“交互”：play 函数的每次点击和检查都按步骤列出。',
    'Step back and forward through them and watch the form change.':
      '前后逐步执行，观察表单的变化。',
    'Run it again with the rerun button. `soroe test` runs the same in CI.':
      '用重新运行按钮再执行一次。在 CI 中，`soroe test` 会运行同样的内容。',
    'Rendering in the toolbar: ask for reduced motion, more contrast or print styles.':
      '工具栏中的呈现环境：可模拟减少动态效果、提高对比度或打印样式。',
    'Measure and inspect': '测量与检查',
    'Press M and hover a cell: its margin, border, padding and size.':
      '按 M 键并将指针移到单元格上：查看外边距、边框、内边距和尺寸。',
    'Press I and hover again: fonts, colors and contrast.':
      '按 I 键再次移上去：查看字体、颜色和对比度。',
    'Toolbar: outline every element of the table.': '工具栏：为表格的每个元素显示轮廓。',
    'Controls, actions, design specs and tag badges': '控件、操作、设计规范与标签徽章',
    'Controls: type another label, pick a variant and an icon.':
      '控件：输入其他标签文字，选择变体和图标。',
    'Click the button, then open Actions: every call is logged with its arguments.':
      '点击按钮，然后打开“操作”：每次调用及其参数都会被记录。',
    'Design: the spec sits next to the component.': '设计：规范就在组件旁边。',
    'Toolbar: measure the button, outline its elements, or switch the Theme.':
      '工具栏：测量按钮、显示元素轮廓，或切换主题。',
    'One component, every look': '一个组件，所有外观',
    'Controls: type another label or pick an icon. Every button follows.':
      '控件：输入其他标签文字或选择图标，所有按钮都会随之变化。',
    'Theme menu: Indigo, Forest or Sunset. The sun / moon button turns it all dark.':
      '主题菜单：Indigo、Forest 或 Sunset。太阳 / 月亮按钮会让整体变暗。',
    'Hover, focus and pressed are held in place by the pseudo states addon.':
      '悬停、聚焦和按下状态由伪状态插件保持。',
    'Open Accessibility: contrast and names of all the buttons are checked at once.':
      '打开“无障碍”：一次检查所有按钮的对比度和名称。',
    'Pseudo states': '伪状态',
    'Nothing is hovered or focused here: the addon forces the CSS states.':
      '这里并没有真正悬停或聚焦：插件强制应用了 CSS 状态。',
    'Toolbar: turn a state on for every element of the story.':
      '工具栏：为故事中的所有元素启用某个状态。',
    'Switch Theme to Sunset, then the catalog to dark: all states follow.':
      '将主题切换为 Sunset，再把目录切换为深色：所有状态都会随之变化。',
    'Links between stories': '故事之间的链接',
    'Click the button: it opens the Checkout page, like a click-through prototype.':
      '点击按钮：像可点击的原型一样打开 Checkout 页面。',
  },
};

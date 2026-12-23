// oxlint-disable max-lines -- 1 行 1 文言の辞書
/** The panel's texts in the other languages of Soroe's own screens. English stands in the stories. */
export const translations: Record<string, Record<string, string>> = {
  ja: {
    'Try this': '試してみよう',
    'Read the docs': 'ドキュメントを読む',
    'Nothing special here: open Controls and play.':
      '特別な仕掛けはありません。コントロールを開いて、自由に触ってみてください。',
    'Objects as controls, and generated docs':
      'オブジェクトのコントロールと、自動で作られるドキュメント',
    'Controls: edit the coffee as a tree, for example its price or color. The pencil shows it as JSON.':
      'コントロール: コーヒーを木の形のまま編集できます。値段や色を変えてみてください。鉛筆のボタンで JSON に切り替わります。',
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
    'Vision simulator in the toolbar: the words still tell the states apart.':
      'ツールバーの視覚フィルター: 色が見分けにくくても、言葉で状態がわかります。',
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
    'The number at the right of the toolbar is the render time. A catalog turns it on in its settings.':
      'ツールバーの右側の数字は描画時間です。カタログの設定でオンにすると出ます。',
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
    'Design: the spec sits next to the component. Lay it over the story, then switch on Difference to see where the two differ.':
      'デザイン: 仕様の図がコンポーネントの隣に出ます。「ストーリーに重ねる」で上に重ね、「差分」をオンにすると、違う所が分かります。',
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
    'With M on, drag across the table to measure any distance, or click a ruler to leave a guide line.':
      'M をオンにしたまま表の上をドラッグすると、好きな距離を測れます。定規をクリックすると、ガイド線が残ります。',
    'Still with M: point at one cell, hold Alt and move to another. You see the gap between them.':
      'M をオンにしたままセルにポインターを置き、Alt を押しながら別のセルへ動かすと、2 つの間隔が出ます。',
    'Density menu: a menu this project adds to the toolbar itself.':
      'Density のメニュー: このプロジェクトがツールバーに足した、独自のメニューです。',
    'Colors, contrast and backgrounds': '色とコントラストと背景',
    'Press C and click the badge, then its text: the CSS variable of the color, and the contrast.':
      'C キーを押してバッジをクリックし、もう一度押して文字をクリックすると、色の CSS 変数とコントラストが出ます。',
    'Background menu: see it on paper, mint or night, or with a grid.':
      '背景のメニュー: Paper・Mint・Night の上に置いたり、グリッドを重ねたりできます。',
    'Turn off "Run when a story opens" in the panel: stories then wait until you press Run.':
      'パネルの「ストーリーを開いたら実行」をオフにすると、「実行」を押すまでストーリーが待ちます。',
    'Docs, above the stories: every screen the tests pass through, drawn as a flow.':
      'ストーリーの上にあるドキュメントには、テストが通る画面が流れ図で並びます。',
    'Viewport menu: look at it on a phone, or choose Custom size and drag the edges.':
      'ビューポートのメニュー: スマートフォンの大きさで見たり、「自由なサイズ」を選んで端をドラッグしたりできます。',
    'In a device, from any side': '端末の枠に入れて、好きな角度から',
    'Device button above the canvas: puts the shop in a phone.':
      'キャンバスの上にある「端末の枠」のボタンを押すと、店の画面がスマートフォンに入ります。',
    'With the frame on, turn the device by dragging, or pick an angle. The shop keeps working.':
      '枠を付けたまま、ドラッグするか角度を選ぶと、端末の向きが変わります。店の画面はそのまま操作できます。',
    'Open Default to choose real devices, from phones to monitors, in the Viewport menu.':
      'Default を開くと、ビューポートのメニューから、スマートフォンやモニターなど実在の端末を選べます。',
    'More to try: Guide, Everything to try, at the end of the sidebar.':
      'ほかの機能は、サイドバーの最後にある Guide の Everything to try にまとめてあります。',
    'Stories that change their own args': '自分の args を変えるストーリー',
    'Press "One more" and look at Controls: value follows. Drag value there: the picker follows.':
      '「1 つ増やす」を押すと、コントロールの value も変わります。value をドラッグすると、部品のほうも変わります。',
    'Open the arrow of Default in the sidebar: its tests are listed below it.':
      'サイドバーで Default の矢印を開くと、付いているテストが並びます。',
    'Click a test, then open Interactions to see what it did.':
      'テストを選んでインタラクションを開くと、何をしたかがわかります。',
    'Slow motion, media features and the console': 'スローモーションと表示環境とコンソール',
    'Rendering in the toolbar: play the animation at a tenth of its speed.':
      'ツールバーの表示環境: アニメーションを 10 分の 1 の速さで再生できます。',
    'Rendering again: with reduced motion the ring stands still, with more contrast it gets darker.':
      '同じメニューで動きを減らすと輪が止まり、コントラストを強くすると輪の色が濃くなります。',
    'Print styles: the button is not on paper.':
      '印刷用のスタイルにすると、紙に出さないボタンが消えます。',
    'Press the button, then open Console: the messages of the story, without the browser tools.':
      'ボタンを押してコンソールを開くと、ブラウザーの開発者ツールを使わずに、ストーリーの出力を読めます。',
    'Baseline checks': 'Baseline の確認',
    'New CSS: open Baseline. It lists what some browsers do not support yet.':
      'New CSS: Baseline を開くと、まだ対応していないブラウザーがある機能が並びます。',
    'Show on the canvas outlines the elements that use a feature.':
      '「キャンバスに表示」を押すと、その機能を使っている要素が枠で囲まれます。',
    'corner-shape is under "covered", because it stands inside @supports.':
      'corner-shape は @supports の中にあるので、「対策済み」に入ります。',
    'Widely Available: nothing to report. With `test: "error"`, `soroe test` keeps it that way.':
      'Widely Available: 指摘はありません。`test: "error"` を付けると、指摘が出たときに `soroe test` が失敗します。',
    'When a test fails': 'テストが失敗したとき',
    'Open Interactions: the failed check shows the expected and the received value.':
      'インタラクションを開くと、失敗した確認に、期待した値と実際の値が出ます。',
    'Step back to just before it and look at the canvas.':
      '失敗の直前までステップを戻して、キャンバスを見てください。',
    'The picker shows 2, because nobody keeps the new number. That is the mistake.':
      '新しい数をどこにも保存していないので、2 のままです。これが失敗の原因です。',
    'Notes and drawing for a design review': 'デザインレビューのメモと書き込み',
    'Press N and click the figure, then write what should change.':
      'N キーを押して数字をクリックし、直したい点を書きます。',
    'Open another story and add a second note: the Notes panel lists them all.':
      '別のストーリーを開いて 2 つ目のメモを付けると、メモのパネルに全部が並びます。',
    'Copy as Markdown: paste the notes into a pull request, an issue or a chat with an AI agent.':
      '「Markdown でコピー」で、メモをプルリクエストや Issue、AI エージェントとのチャットに貼れます。',
    'The notes stay in your browser. Nobody else sees them.':
      'メモはブラウザーの中だけに保存され、ほかの人には見えません。',
    'Press D to draw over the story while you share your screen: a pen, arrows, text and a laser pointer. The drawing is gone when the page is loaded again.':
      '画面を共有しながら D キーを押すと、ストーリーの上に書き込めます。ペン、矢印、文字、ポインターがあります。書いたものは、ページを読み込み直すと消えます。',
    'Save as a file, in the toolbar: this story as a PNG, WebP, SVG or PDF, and under This catalog the whole built catalog as a ZIP archive.':
      'ツールバーの「ファイルに保存」で、このストーリーを PNG、WebP、SVG、PDF にできます。「このカタログ」の下では、ビルドしたカタログ全体を ZIP ファイルにできます。',
    'Rendering once more: set Browser zoom to 200% and pick a larger Text size, as people do on their own devices.':
      '同じメニューで「ブラウザーのズーム」を 200% にし、「文字サイズ」を大きくします。利用者が自分の端末でする設定と同じです。',
  },
  'zh-CN': {
    'Try this': '试一试',
    'Read the docs': '阅读文档',
    'Nothing special here: open Controls and play.': '这里没有特别之处：打开“控件”随意试试吧。',
    'Objects as controls, and generated docs': '对象类型的控件，以及自动生成的文档',
    'Controls: edit the coffee as a tree, for example its price or color. The pencil shows it as JSON.':
      '控件：以树形编辑咖啡数据，例如价格或颜色。点击铅笔按钮可切换为 JSON。',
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
    'Vision simulator in the toolbar: the words still tell the states apart.':
      '工具栏中的视觉滤镜：即使颜色难以分辨，文字仍能区分各个状态。',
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
    'The number at the right of the toolbar is the render time. A catalog turns it on in its settings.':
      '工具栏右侧的数字是渲染时间，在目录的设置中开启后显示。',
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
    'Design: the spec sits next to the component. Lay it over the story, then switch on Difference to see where the two differ.':
      '设计：规范就在组件旁边。选择“叠加到故事上”，再打开“差异”，就能看出两者的不同之处。',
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
    'With M on, drag across the table to measure any distance, or click a ruler to leave a guide line.':
      '开启 M 后，在表格上拖动即可测量任意距离；点击标尺可留下参考线。',
    'Still with M: point at one cell, hold Alt and move to another. You see the gap between them.':
      '保持 M 开启：指向一个单元格，按住 Alt 再移到另一个，即可看到两者的间距。',
    'Density menu: a menu this project adds to the toolbar itself.':
      'Density 菜单：由本项目自行添加到工具栏的菜单。',
    'Colors, contrast and backgrounds': '颜色、对比度与背景',
    'Press C and click the badge, then its text: the CSS variable of the color, and the contrast.':
      '按 C 键后点击徽章，再按一次并点击文字：查看颜色对应的 CSS 变量和对比度。',
    'Background menu: see it on paper, mint or night, or with a grid.':
      '背景菜单：在 Paper、Mint 或 Night 背景上查看，也可以显示网格。',
    'Turn off "Run when a story opens" in the panel: stories then wait until you press Run.':
      '在面板中关闭“打开故事时运行”：故事会等到您按下“运行”才开始。',
    'Docs, above the stories: every screen the tests pass through, drawn as a flow.':
      '故事上方的文档：以流程图展示测试经过的每个界面。',
    'Viewport menu: look at it on a phone, or choose Custom size and drag the edges.':
      '视口菜单：以手机尺寸查看，或选择“自定义尺寸”并拖动边缘。',
    'In a device, from any side': '放进设备，从任意角度查看',
    'Device button above the canvas: puts the shop in a phone.':
      '画布上方的“设备边框”按钮：把店铺放进手机里。',
    'With the frame on, turn the device by dragging, or pick an angle. The shop keeps working.':
      '显示边框时，可以拖动来转动设备，或选择一个角度。店铺仍可操作。',
    'Open Default to choose real devices, from phones to monitors, in the Viewport menu.':
      '打开 Default，可在视口菜单中选择从手机到显示器的真实设备。',
    'More to try: Guide, Everything to try, at the end of the sidebar.':
      '更多功能：见侧边栏末尾 Guide 中的 Everything to try。',
    'Stories that change their own args': '会修改自身 args 的故事',
    'Press "One more" and look at Controls: value follows. Drag value there: the picker follows.':
      '点击“增加一个”并查看控件：value 会随之变化。拖动 value，组件也会随之变化。',
    'Open the arrow of Default in the sidebar: its tests are listed below it.':
      '展开侧边栏中 Default 的箭头：其下列出了它的测试。',
    'Click a test, then open Interactions to see what it did.':
      '点击一个测试，然后打开“交互”查看它做了什么。',
    'Slow motion, media features and the console': '慢动作、媒体特性与控制台',
    'Rendering in the toolbar: play the animation at a tenth of its speed.':
      '工具栏中的呈现环境：以十分之一的速度播放动画。',
    'Rendering again: with reduced motion the ring stands still, with more contrast it gets darker.':
      '同一菜单：减少动态效果时圆环静止，提高对比度时圆环颜色变深。',
    'Print styles: the button is not on paper.': '打印样式：按钮不会出现在纸上。',
    'Press the button, then open Console: the messages of the story, without the browser tools.':
      '点击按钮，然后打开“控制台”：无需浏览器开发者工具即可查看故事的输出。',
    'Baseline checks': 'Baseline 检查',
    'New CSS: open Baseline. It lists what some browsers do not support yet.':
      'New CSS：打开 Baseline，列出部分浏览器尚不支持的特性。',
    'Show on the canvas outlines the elements that use a feature.':
      '“在画布中显示”会标出使用该特性的元素。',
    'corner-shape is under "covered", because it stands inside @supports.':
      'corner-shape 位于 @supports 之内，因此列在“已有应对”中。',
    'Widely Available: nothing to report. With `test: "error"`, `soroe test` keeps it that way.':
      'Widely Available：没有问题。设置 `test: "error"` 后，一旦出现问题 `soroe test` 就会失败。',
    'When a test fails': '测试失败时',
    'Open Interactions: the failed check shows the expected and the received value.':
      '打开“交互”：失败的检查会显示期望值和实际值。',
    'Step back to just before it and look at the canvas.': '后退到失败前一步，查看画布。',
    'The picker shows 2, because nobody keeps the new number. That is the mistake.':
      '组件仍显示 2，因为没有任何地方保存新的数字。这就是错误所在。',
    'Notes and drawing for a design review': '设计评审的备注与标注',
    'Press N and click the figure, then write what should change.':
      '按 N 键后点击数字，然后写下需要修改的地方。',
    'Open another story and add a second note: the Notes panel lists them all.':
      '打开另一个故事并添加第二条备注：备注面板会列出所有备注。',
    'Copy as Markdown: paste the notes into a pull request, an issue or a chat with an AI agent.':
      '“复制为 Markdown”：把备注粘贴到拉取请求、Issue 或与 AI 代理的对话中。',
    'The notes stay in your browser. Nobody else sees them.':
      '备注只保存在你的浏览器中，其他人看不到。',
    'Press D to draw over the story while you share your screen: a pen, arrows, text and a laser pointer. The drawing is gone when the page is loaded again.':
      '共享屏幕时按 D 键，就能在故事上标注：有画笔、箭头、文字和激光笔。重新加载页面后，标注会消失。',
    'Save as a file, in the toolbar: this story as a PNG, WebP, SVG or PDF, and under This catalog the whole built catalog as a ZIP archive.':
      '工具栏中的“保存为文件”可以把这个故事保存为 PNG、WebP、SVG 或 PDF。在“此目录”下，可以把构建好的整个目录保存为 ZIP 压缩包。',
    'Rendering once more: set Browser zoom to 200% and pick a larger Text size, as people do on their own devices.':
      '同一菜单：把“浏览器缩放”设为 200%，并选择更大的“文字大小”，就像用户在自己的设备上设置的那样。',
  },
};

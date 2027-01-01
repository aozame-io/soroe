/**
 * Chromium でないエンジンでも、ふだんの PR で回す試験の一覧。上が Safari のエンジン（WebKit。`mise run test:e2e:webkit:picked`）、
 * 下が Firefox（`mise run test:e2e:firefox:picked`）。
 *
 * 画面の試験は Chromium で全部回す。ここに書くのは、**エンジンで結果が変わりやすいもの**だけ。
 * 書いていない試験は、版を上げる PR でだけ、CI が WebKit で全部回す（.github/workflows/ci.yml の e2e-webkit）。
 * そこで WebKit でだけ落ちた試験があれば、直すときにここへ足す。
 *
 * 値は、試験の題か、題の変わらない部分。`'all'` はそのファイルの全部。題を変えたのに直し忘れると、
 * 何も言わずに外れるので、tests/repo/enginePicks.test.ts が見張る。
 */
type Picks = Record<string, 'all' | readonly string[]>;

export const WEBKIT_PICKS: Picks = {
  // フォーカスとキー。フォーカスした要素を見える所まで送る時機が違う（WebKit でだけ落ちたことがある）
  'keyboard.spec.ts': 'all',
  // スマホの画面。入力欄での拡大は Safari にしか無い（WebKit でだけ落ちたことがある）
  'phone.spec.ts': 'all',
  // 書かないとブラウザーの既定の色になる（Safari でだけ薄すぎた）
  'accessibility.spec.ts': ['the hint in the filter box should be readable'],
  // クリップボード（WebKit でだけ落ちたことがある）
  'addonPinNotes.spec.ts': ['should copy the notes as Markdown'],
  // スクロールと重なり（スクロールのほうは WebKit でだけ落ちたことがある）
  'addonDraw.spec.ts': [
    'should draw on a docs page, and scroll with it',
    'should write over a modal dialog of the story',
  ],
  // 透明な欄の上でのキー入力と Undo（`execCommand` の動きはエンジンごとに違う）
  'addonControls.spec.ts': [
    'should write code with the keyboard, undo it, and leave the field',
    // エラーの文言もエンジンで違う（WebKit でだけ落ちたことがある）
    'should run the JavaScript written for a function, and go back',
  ],
  'addonCode.spec.ts': ['should draw the edited tags, say what is wrong, and go back'],
  // 保存領域と Service Worker を閉じた枠（何が例外になるかがエンジンごとに違う）
  'sandboxedFrame.spec.ts': 'all',
  'compare.spec.ts': ['should keep the width of the canvas side by side, and scroll both'],
  // スタイルシートを JS から読み書きする所（ルールの種類と、プロパティの名前の並びがエンジンで違う）
  'addonElements.spec.ts': 'all',
  // 画像への書き出し、印刷、ダウンロード（文字の幅の違いで、保存した絵が崩れたことがある）
  'addonExport.spec.ts': 'all',
  // 文字の幅で変わる、入りきるかどうか
  'toolbarFit.spec.ts': [
    'should not scroll sideways at ',
    'should have the tools that do not fit behind one button',
    'should open the menus of tools inside the window at ',
  ],
  'panelRight.spec.ts': ['should show the controls without scrolling sideways'],
  'addonSlides.spec.ts': [
    'should fit the slide into the room, whatever the window is',
    // 別の窓
    'should show the speaker notes in a window of their own',
  ],
  // スクロールバーを動かしたときのイベントが違う（Safari は pointerdown を送らない）
  'sidebarScroll.spec.ts': ['should not go back to the selected story when the list grows'],
  // iframe をまたぐドラッグと、はみ出しのスクロール
  'sidebarResize.spec.ts': [
    'should follow the drag over the canvas and survive a reload',
    'should keep the page in place when scrolling past its end',
    'should not show a scrollbar on the rows of tabs',
  ],
  'addonCompose.spec.ts': [
    'should pick a part by a click on the canvas, and drag parts into what holds them',
    'should drag a part of the list between the others',
  ],
  // 拡大（zoom）、奥行きのある回転、iframe の大きさ
  'addonViewport.spec.ts': [
    // `navigator` の作り（`userAgentData` が無いなど）がエンジンで違う
    'should say that it is the chosen device, also to code that reads it at import',
    'should follow the drag of an edge and of the corner',
    'should keep the edge under the pointer while a framed preview is resized',
    'should turn the device by a drag, and keep it on the canvas',
    'should let the story be used at an angle',
  ],
  'addonMeasure.spec.ts': [
    'should measure a drag from edge to edge',
    'should show the gap between two elements while Alt is held, at any zoom',
    'should keep the size of the rulers when a framed device is turned',
    // Safari にはスポイトが無い
    'should pick from an element where the browser has no eyedropper',
  ],
  'addonDevtools.spec.ts': ['should enlarge all text, and zoom a device'],
  'grid.spec.ts': [
    'should keep the keyboard on the links, not in the previews',
    'should zoom every component as a zoomed browser does',
    'should show the components when it is opened again at once',
  ],
  'storySize.spec.ts': ['should fit the iframe of a page of another origin'],
  // Service Worker と、読み込みに失敗したときの知らせ方
  'addonsBundled.spec.ts': ['msw: should '],
  'canvasWait.spec.ts': [
    'says that the canvas could not start',
    'a script of the page that fails does not count',
  ],
  // 履歴と、ボタンを押したときのフォーカス
  'manager.spec.ts': [
    'goes back to the previous story with the browser history',
    'closes the settings menu when the canvas is pressed',
  ],
  'managerTags.spec.ts': [
    'closes the tag filter when the canvas is pressed',
    'closes the tag filter with Escape and a press elsewhere',
  ],
  // dev サーバーとのつなぎ。2 つめと最初の訪問は、WebKit でだけ揺れたことがある
  'hmr.spec.ts': [
    'should update the story when its file changes',
    'should never write changed controls to the story file',
  ],
  'managerFirstVisit.spec.ts': [
    'should follow the browser until the user or a link says otherwise',
  ],
};

/**
 * Firefox でも、ふだんの PR で回す試験（`mise run test:e2e:firefox:picked`）。Firefox の全部は毎日の実行
 * （.github/workflows/extended.yml）が回すので、ここは **Firefox でだけ落ちたことのある試験**だけにする。
 */
export const FIREFOX_PICKS: Picks = {
  // 見えていない iframe でビュー遷移を始めると、タブ全体が描き直されなくなった
  'grid.spec.ts': [
    'should show each component live, and change them all with the toolbar',
    'should open a story from its cell, and come back to the same place',
    'should close groups, find components by name, and lead back with its button',
    'should list a preview with each name',
  ],
};

const literal = (text: string): string => text.replaceAll(/[$()*+.?[\\\]^{|}]/gu, String.raw`\$&`);

/** Playwright の `grep`。相手の文字列は「プロジェクト ファイル describe の題 試験の題」を空白でつないだもの。 */
const patterns = (picks: Picks): RegExp[] =>
  Object.entries(picks).map(([file, titles]) => {
    const place = `(?:^|[ /])${literal(file)} `;
    return new RegExp(
      titles === 'all' ? place : `${place}.*(?:${titles.map(literal).join('|')})`,
      'u',
    );
  });

export const webkitPicked: RegExp[] = patterns(WEBKIT_PICKS);
export const firefoxPicked: RegExp[] = patterns(FIREFOX_PICKS);

/** The words of `InstallSteps`. They are part of `Words` (./words.ts). */
export type InstallWords = {
  /**
   * What to press, one step each, as the browser calls it in this language. `{share}` is where the sign
   * of the button is drawn.
   */
  installSteps: Record<'ios' | 'mac' | 'browser', readonly string[]>;
};

export const enInstall: InstallWords = {
  installSteps: {
    ios: [
      'Press Share {share} in the browser. If you do not see it, look in the menu beside the address.',
      'Choose “Add to Home Screen”. It may be further down, or in the rest of the list.',
      'Turn on “Open as Web App” if you see it, then press “Add”.',
    ],
    mac: [
      'Open the “File” menu at the top of the screen.',
      'Choose “Add to Dock”.',
      'Press “Add”.',
    ],
    browser: [
      'Press the button with three dots, or the one to share, at the top or the bottom of the screen.',
      'Choose “Open in external browser”, “Open in browser” or the like. If there is none, copy the address of this page and paste it into your browser.',
      'When the page is open in the browser, install the app from there.',
    ],
  },
};

export const jaInstall: InstallWords = {
  installSteps: {
    ios: [
      'ブラウザーの共有ボタン {share} を押します。見あたらないときは、アドレスの横のメニューを開いてください。',
      '「ホーム画面に追加」を選びます。下のほうや、一覧の続きにあることもあります。',
      '「Webアプリとして開く」があればオンにして、「追加」を押します。',
    ],
    mac: [
      '画面のいちばん上にある「ファイル」メニューを開きます。',
      '「Dockに追加」を選びます。',
      '「追加」を押します。',
    ],
    browser: [
      '画面の上か下にある、点が 3 つのボタンか共有ボタンを押します。',
      '「外部ブラウザで開く」「デフォルトのブラウザで開く」などを選びます。見あたらないときは、このページのアドレスをコピーして、ブラウザーに貼り付けてください。',
      'ブラウザーでページが開いたら、そこでインストールします。',
    ],
  },
};

export const zhHansInstall: InstallWords = {
  installSteps: {
    ios: [
      '点按浏览器的共享按钮 {share}。如果没有看到，请打开地址旁边的菜单。',
      '选择“添加到主屏幕”。它可能在列表靠下的位置，或在展开后的列表里。',
      '如果有“作为网页应用打开”之类的开关，请打开它，然后点按“添加”。',
    ],
    mac: ['打开屏幕顶部的“文件”菜单。', '选择“添加到程序坞”。', '点按“添加”。'],
    browser: [
      '点按屏幕上方或下方带三个点的按钮，或共享按钮。',
      '选择“在浏览器打开”“在默认浏览器中打开”之类的选项。如果没有，请复制本页的网址，粘贴到浏览器中打开。',
      '页面在浏览器中打开后，在那里安装应用。',
    ],
  },
};

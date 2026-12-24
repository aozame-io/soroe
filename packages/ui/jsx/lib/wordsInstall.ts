/** The words of `InstallSteps`. They are part of `Words` (./words.ts). */
export type InstallWords = {
  /**
   * What to press, one step each, as the browser calls it in this language. `{share}` is where the sign
   * of the button is drawn.
   */
  installSteps: Record<'ios' | 'mac', readonly string[]>;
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
  },
};

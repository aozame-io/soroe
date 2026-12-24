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
      'Press Share {share} in the browser. If you do not see it, press the button with three dots first.',
      'Choose “Add to Home Screen”. It may be further down.',
      'Press “Add”.',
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
      'ブラウザーの共有ボタン {share} を押します。見あたらないときは、先に「…」のボタンを押してください。',
      '「ホーム画面に追加」を選びます。下のほうにあることもあります。',
      '「追加」を押します。',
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
      '点按浏览器的共享按钮 {share}。如果没有看到，请先点按带三个点的按钮。',
      '选择“添加到主屏幕”。它可能在列表靠下的位置。',
      '点按“添加”。',
    ],
    mac: ['打开屏幕顶部的“文件”菜单。', '选择“添加到程序坞”。', '点按“添加”。'],
  },
};

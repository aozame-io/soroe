/**
 * 使い道のトークンと、その使いどころ。カタログの「トークン」のページが表にする。
 * tokens/purpose.css に足したら、ここにも 1 行書く（tests/tokens.test.ts が両方を突き合わせる）。
 */
export const TOKENS = {
  color: {
    '--soroe-bg': '一番下の地。サイドバー',
    '--soroe-surface': '中身を載せる面。パネル・メニュー・ダイアログ',
    '--soroe-surface-raised':
      '面の上に重なるもの。メニュー・ダイアログ・カード。ダークでは面より少し明るい',
    '--soroe-surface-hover': 'ポインターが乗った行やボタン、控えめな塗り',
    '--soroe-border': '領域の境目と、箱の枠',
    '--soroe-text': '本文',
    '--soroe-text-muted': '補助の文字。説明・件数・表の見出し',
    '--soroe-accent': '選択中・有効・フォーカス、リンク',
    '--soroe-accent-text':
      'アクセント色の文字と、フォーカスの線。明るい色を選んだアプリでは暗くなる',
    '--soroe-accent-soft': '有効なものの背景、入力欄のフォーカスの輪',
    '--soroe-on-accent': 'アクセント色の上の文字とアイコン',
    '--soroe-accent-lightness': '自分のアクセント色を文字にするときの明るさ。部品だけが使う',
    '--soroe-accent-mark':
      'アクセント色だけで見せるもの（スイッチ・スライダー・進み具合）。薄い色を選んだアプリでは濃くなる',
    '--soroe-on-accent-mark': 'その上の文字とアイコン',
    '--soroe-accent-mark-lightness': '上の 2 つを作るときの明るさ。部品だけが使う',
    '--soroe-danger': '失敗・壊れている・入力の間違い',
    '--soroe-danger-soft': '失敗の文字の背景',
    '--soroe-on-danger': '失敗の色で塗ったボタンの上の文字',
    '--soroe-success': '成功・完了',
    '--soroe-success-soft': '成功の文字の背景',
    '--soroe-warning': '確認が要る、または実行中',
    '--soroe-warning-soft': '警告の文字の背景',
    '--soroe-backdrop': 'ダイアログの後ろの幕',
  },
  part: {
    '--soroe-preview-bg': 'ストーリーの後ろのキャンバス',
    '--soroe-bar-bg': 'ツールバーとタブの帯',
    '--soroe-bar-text': '帯の中のアイコンとタブ',
    '--soroe-bar-hover': '同じものにポインターが乗ったとき',
    '--soroe-bar-selected': '同じものが有効なとき',
    '--soroe-button-bg': 'ボタン',
    '--soroe-button-border': 'ボタンの枠',
    '--soroe-switch-off': '切のスイッチ',
    '--soroe-switch-on': '入のスイッチ',
    '--soroe-switch-knob': 'スイッチのつまみ',
    '--soroe-input-bg': '入力欄',
    '--soroe-input-border': '入力欄の枠',
    '--soroe-input-text': '入力欄の文字',
  },
  code: {
    '--soroe-code-comment': 'コメント',
    '--soroe-code-string': '文字列',
    '--soroe-code-keyword': 'キーワード',
    '--soroe-code-number': '数値',
    '--soroe-code-tag': 'タグ',
    '--soroe-code-attr': '属性とプロパティ',
  },
  text: {
    '--soroe-text-s': 'ラベル・件数・コード。これより小さい文字は使わない',
    '--soroe-text-m': 'ふつうの文字',
    '--soroe-text-l': 'ダイアログと節の見出し',
    '--soroe-text-xl': 'ページの見出し',
    '--soroe-text-2xl': 'docs ページの題',
  },
  weight: {
    '--soroe-weight-normal': '本文',
    '--soroe-weight-medium': 'タブ・名前・選択中のもの',
    '--soroe-weight-bold': '見出しと表の見出し',
  },
  font: {
    '--soroe-font': 'コード以外の全部。英字は Geist、日本語と中国語は端末のフォント',
    '--soroe-font-mono': 'コード・値・ファイル名。英字は Geist Mono',
  },
  space: {
    '--soroe-space-2xs': 'くっつけて並べるものの間。ツールバーのボタン',
    '--soroe-space-xs': '小さいものの内側。バッジ・メニューの行',
    '--soroe-space-s': 'アイコンとラベルの間',
    '--soroe-space-m': '部品どうしの間。迷ったらこれ',
    '--soroe-space-l': '行と表のセルの左右',
    '--soroe-space-xl': '箱とダイアログの内側',
    '--soroe-space-2xl': '空の表示のまわり、節の間',
    '--soroe-space-3xl': 'ページのまわり',
  },
  icon: {
    '--soroe-icon-stroke': '線の太さ。16×16 のマスでの値で、アイコンと一緒に大きくなる',
    '--soroe-icon-s': 'ラベルつきのボタンの中',
    '--soroe-icon-m': '単独、または行の中',
    '--soroe-icon-l': '大きな部品の中',
  },
  control: {
    '--soroe-control-s': '行の中に置く部品の高さ',
    '--soroe-control-m': 'ボタン・入力欄・行の高さ',
    '--soroe-control-l': 'ツールバーのボタンの高さ',
    '--soroe-control-xl': '`size="l"` のボタンと入力欄の高さ',
  },
  radius: {
    '--soroe-radius-s': 'ボタンと行',
    '--soroe-radius-m': '箱・メニュー・ダイアログ',
    '--soroe-radius-input': '入力欄',
    '--soroe-radius-full': '丸い端と点',
  },
  shadow: {
    '--soroe-shadow-s': 'スイッチのつまみ',
    '--soroe-shadow-m': 'メニューなど、ページの上に浮くもの',
  },
  layer: {
    '--soroe-layer-raised': '隣より上。張り付く表の見出し',
    '--soroe-layer-sticky': '中身の上の帯と、つまんで動かす境目',
    '--soroe-layer-menu': 'メニュー',
    '--soroe-layer-popup': '行から開くメニュー。ほかのメニューより上',
  },
  motion: {
    '--soroe-motion-fast': 'ホバー・スイッチ・小さな回転',
    '--soroe-motion-slow': '現れるもの・動くもの',
    '--soroe-motion-loop': '動いている間くり返すもの（1 回分）',
  },
} as const satisfies Record<string, Record<`--soroe-${string}`, string>>;

export type TokenGroup = keyof typeof TOKENS;

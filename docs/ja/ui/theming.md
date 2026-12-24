# テーマ

Soroe UI の色、大きさ、書体は、どれも `--soroe-` で始まる CSS 変数です。変数を変えると、すべての部品が変わります。

## ライトとダーク {#light-and-dark}

何も渡さなければ、テーマはライトです。変えるときは `UiProvider` に `dark` か `system` を渡します。`system` は端末の設定に合わせます。
中の部品からは `useUi` で変えられます。選んだものは `onChange` で保存します。

```tsx file=src/ThemedApp.tsx
import { SegmentedControl, UiProvider, useUi, type Theme } from '@soroe/ui/react';

const THEMES: { id: Theme; title: string }[] = [
  { id: 'light', title: 'Light' },
  { id: 'dark', title: 'Dark' },
  { id: 'system', title: 'System' },
];
const saved = THEMES.find(({ id }) => id === localStorage.getItem('theme'))?.id ?? 'system';

function ThemeSwitch() {
  const { theme, setTheme } = useUi();
  return <SegmentedControl label="Theme" items={THEMES} selected={theme} onSelect={setTheme} />;
}

export function ThemedApp() {
  return (
    <UiProvider theme={saved} onChange={({ theme }) => localStorage.setItem('theme', theme)}>
      <ThemeSwitch />
    </UiProvider>
  );
}
```

テーマを変えても、部品は描き直しません。CSS 変数だけが変わります。

### サーバーで描くページ {#pages-drawn-on-a-server}

`<html>` 要素にもテーマを書きます。JavaScript が動く前の最初の表示から、正しい色になります。

```tsx nocheck
<html lang="en" data-soroe-theme={theme}>
  <body>
    <UiProvider theme={theme}>{children}</UiProvider>
  </body>
</html>
```

使う人がテーマを選べるなら、選んだテーマをサーバーが知っている必要があります。たとえば `onChange` でクッキーに保存します。`system` なら
何もしなくてかまいません。

### ページの一部だけ {#a-part-of-the-page}

`UiProvider` の中にもう 1 つ `UiProvider` を置くと、渡したものだけが変わります。背景は自分で塗ってください。

```tsx file=src/DarkPart.tsx live
import { Button, Heading, Stack, Switch, UiProvider } from '@soroe/ui/react';

const box = {
  padding: 'var(--soroe-space-xl)',
  background: 'var(--soroe-bg)',
  borderRadius: 'var(--soroe-radius-m)',
};

export default function DarkPart() {
  return (
    <UiProvider theme="dark">
      <div style={box}>
        <Stack>
          <Heading level={2}>Always dark</Heading>
          <Switch defaultChecked>Notifications</Switch>
          <Stack row>
            <Button tone="primary">Save</Button>
            <Button>Cancel</Button>
          </Stack>
        </Stack>
      </div>
    </UiProvider>
  );
}
```

## 自分の色を使う {#your-own-colors}

_0.1.0-alpha.4 より後に追加（[新着情報](../whats-new.md)）_

`UiProvider` に `tokens` を渡します。色、角丸、大きさ、書体を決められます。色は、両方のテーマで同じ 1 つの値か、テーマごとの値で書きます。

```tsx file=src/OwnLook.tsx live
import { Button, Stack, Switch, UiProvider, type Tokens } from '@soroe/ui/react';

const tokens: Tokens = {
  accent: { light: '#0f7b4d', dark: '#5fd39f' },
  radius: 10,
  controlHeight: 36,
};

export default function OwnLook() {
  return (
    <UiProvider tokens={tokens}>
      <Stack row>
        <Button tone="primary">Save</Button>
        <Button>Cancel</Button>
        <Switch defaultChecked>Notifications</Switch>
      </Stack>
    </UiProvider>
  );
}
```

- 色を 1 つ決めると、組になる色も決まります。その色の上の文字（黒と白のうち、コントラストが高いほう）、文字の後ろに敷く薄い色、
  文字として読める明るさにした `accentText` です。自分で渡せば、そちらを使います。
- `radius`、`controlHeight`、`fontSize` は px です。1 段小さいものと大きいものも合わせて変わります。
  `iconStyle` は[アイコンのスタイル](./icons.md#styles)で、`'line'`・`'solid'`・`'duotone'` から選びます。`iconCorners: 'sharp'` にするとシャープになります。`iconStroke` は線の太さです。`iconTone` は 2 トーンの塗りの濃さで、0.2 が合わないときに書きます。
- 中に置いた `UiProvider` にも引き継がれ、そこで渡したトークンだけが変わります。
- トークンを変えても、中の部品は描き直しません。オブジェクトは、コンポーネントの外か state に置いてください。

スイッチやスライダーのように色だけが目印になる所では、ページの背景と 3:1 以上の差が必要です。明るい黄色はライトテーマでは足りないので、こうした
部品では少し暗くして使います。ダークテーマでは、暗い色を少し明るくします。ボタンは渡した色のままです。

トークンは `style` 属性に書き出されます。Content-Security-Policy で禁止しているときは、CSS で書いてください。

### CSS で書く {#in-css}

自分の CSS に変数を書くこともできます。ライトとダーク、使うなら `system` の分も書きます。自分の CSS はレイヤーに入っていないので、部品の CSS より優先されます。

```css
:root,
[data-soroe-theme] {
  --soroe-accent: #0f7b4d;
  --soroe-on-accent: #fff;
}

[data-soroe-theme='dark'] {
  --soroe-accent: #5fd39f;
  --soroe-on-accent: #0f1012;
}

@media (prefers-color-scheme: dark) {
  [data-soroe-theme='system'] {
    --soroe-accent: #5fd39f;
    --soroe-on-accent: #0f1012;
  }
}
```

`:root` に書くだけでは足りません。`UiProvider` は自分の要素にテーマを付けるので、中の部品にはその要素の値が使われるからです。CSS で書くと、組になる色は計算されません。
`--soroe-accent` の上の `--soroe-on-accent` と、`--soroe-bg` と `--soroe-surface` の上の `--soroe-accent-text`（書かなければアクセント色と同じ）が、4.5:1 以上あるかを
確かめてください。

## 変数の一覧 {#the-variables}

色の変数は次のとおりです。

- `--soroe-bg`、`--soroe-surface`、`--soroe-surface-raised`、`--soroe-surface-hover`: ページ、その上に乗る面、さらに上に重なるカードやメニュー
  （ダークでは少し明るい）、ポインターの下の行
- `--soroe-text`、`--soroe-text-muted`: 文字と、補足の文字
- `--soroe-border`: 線と箱の縁
- `--soroe-accent`、`--soroe-accent-soft`、`--soroe-on-accent`、`--soroe-accent-text`: 主な色、文字の後ろに敷く薄い色、主な色の上の文字、
  文字に使う主な色（変えなければ主な色と同じ）
- `--soroe-accent-mark`、`--soroe-on-accent-mark`: チェックボックスのように色だけが目印になる所の主な色と、その上のもの
- `--soroe-success`、`--soroe-warning`、`--soroe-danger` と、それぞれの `-soft`: 状態の色。飾りには使いません。`--soroe-on-danger` は
  `--soroe-danger` の上の文字です
- `--soroe-button-bg`、`--soroe-button-border`、`--soroe-input-bg`、`--soroe-input-border`、`--soroe-input-text`、
  `--soroe-switch-on`、`--soroe-switch-off`、`--soroe-switch-knob`: 1 種類の部品だけの色

大きさと文字の変数は次のとおりです。どちらのテーマでも同じ値です。

- `--soroe-space-2xs` から `--soroe-space-3xl`: 2、4、6、8、12、16、24、32px
- `--soroe-text-s` から `--soroe-text-2xl`: 12、14、16、20、32px
- `--soroe-weight-normal`、`--soroe-weight-medium`、`--soroe-weight-bold`: 400、600、600
- `--soroe-radius-s`、`--soroe-radius-m`、`--soroe-radius-input`、`--soroe-radius-full`: 角丸
- `--soroe-control-s`、`--soroe-control-m`、`--soroe-control-l`、`--soroe-control-xl`: 部品の高さ。24、28、32、40px
- `--soroe-shadow-s`、`--soroe-shadow-m`: 影
- `--soroe-motion-fast`、`--soroe-motion-slow`、`--soroe-motion-loop`: 動きの長さ。システムで動きを減らす設定にしている人には、
  すべて 0 になります
- `--soroe-motion-wait`: 読み込み中の表示を出すまでに待つ長さ。0.3 秒。動きを減らす設定にしていても 0 になりません

[Soroe UI のカタログ](https://aozame-io.github.io/soroe/demo/ui/)のトークンのページで、すべての変数と値を見られます。`--soroe-base-*` は、これらの
名前の元になっている色です。予告なく変わるので、使わないでください。

自分の CSS でも同じ変数を使うと、どちらのテーマでも見た目が部品とそろいます。

## 書体 {#fonts}

何も指定しなければ、システムの書体を使います。

### Soroe UI の書体 {#the-typeface-of-soroe-ui}

_0.0.5 より後に追加（[新着情報](../whats-new.md)）_

Soroe UI には Soroe の画面と同じ書体が付いています。Geist と Geist Mono からラテン文字だけを取り出したもので、2 つ合わせて 43 KB です。
アプリのどこかで 1 回読み込みます。

```ts nocheck
import '@soroe/ui/fonts.css';
```

`--soroe-font` と `--soroe-font-mono` はこの書体を最初に挙げているので、ほかに変える所はありません。日本語と中国語の文字はシステムの書体か、
自分で読み込んだ書体のままです。このファイルを読み込まないアプリにフォントは入りません。

### 自分の書体 {#your-own-fonts}

自分の書体を使うときは、読み込んでから、[トークン](#your-own-colors)の `font` と
`fontMono` に渡すか、変数を書きます。

```css
:root {
  --soroe-font: 'Inter', 'Noto Sans JP', system-ui, sans-serif;
  --soroe-font-mono: 'JetBrains Mono', ui-monospace, monospace;
}
```

アプリに出てくる文字の種類ごとに、書体を並べてください。たとえば Inter には、日本語や中国語の文字がありません。

## 動き {#motion}

_0.0.5 より後に追加（[新着情報](../whats-new.md)）。_

部品が動くのは、何がどこから来てどこへ行ったかを見せるときだけです。

- ダイアログ、ドロワー、トーストは、出るときも消えるときも動きます。メニュー、選択肢の一覧、ポップオーバー、ツールチップは、出るときだけ動き、消えるときはすぐに消えます
- 選んだタブや `SegmentedControl` の項目の印は、次に選んだ項目へ滑って移ります
- `SortableList` の行と、残っているトーストは、新しい位置まで滑って移ります
- `Disclosure` は、対応しているブラウザーでは中身の高さまで伸び縮みします。`Progress` と `Meter` は、新しい値まで伸び縮みします

システムで動きを減らす設定にしている人には、何も動きません。すべての人に対して動きを止めるには、長さを 0 にします。

```css
:root {
  --soroe-motion-fast: 0s;
  --soroe-motion-slow: 0s;
}
```

閉じたダイアログやトーストは、消えていく 0.15 秒のあいだページに残ります。テストでは、`waitFor` などで消えるまで待ってください。
開いたものは、すぐに見えているものとして見つかります。

## 部品を 1 つだけ変える {#change-one-component}

_0.1.0-alpha.4 より後に追加（[新着情報](../whats-new.md)）_

ボタンや入力欄など、ほとんどの操作部品は `size`（`s`、`m`、`l`）と `accent` を受け取ります。リンク、タブ、進み具合のバー、メーター、カレンダーが受け取るのは
`accent` だけです。

```tsx file=src/OwnButtons.tsx live
import { Button, Stack, TextField } from '@soroe/ui/react';

export default function OwnButtons() {
  return (
    <Stack>
      <Stack row>
        <Button size="s">Small</Button>
        <Button>Medium</Button>
        <Button size="l" tone="primary">
          Large
        </Button>
        <Button tone="primary" accent={{ light: '#b3261e', dark: '#ffb4ab' }}>
          Another color
        </Button>
      </Stack>
      <TextField aria-label="City" size="l" style={{ maxWidth: '20rem' }} />
    </Stack>
  );
}
```

色の上の文字は `tokens` と同じように自動で黒か白になります。`accent` は、ログインに使うサービスの色のように、何かを伝えるために使います。アプリ全体の見た目は `tokens` で
決めてください。

`className` と `style` は、幅など、ページの中での置き方のために使います。`accent` と一緒に使う `style` は、オブジェクトで書いてください。

部品自身のクラス名（`soroe-button-btn` など）に CSS を書かないでください。内部の都合で付けた名前なので、どのバージョンでも変わることがあります。

<!-- translated from: 44d1d419ad74 -->

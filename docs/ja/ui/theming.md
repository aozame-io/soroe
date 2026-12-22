# テーマ

_0.0.3 より後に追加（[新着情報](../whats-new.md)）。_

Soroe UI の色、大きさ、書体は、どれも `--soroe-` で始まる CSS 変数です。変数を変えると、すべての部品が変わります。

## ライトとダーク {#light-and-dark}

テーマはライトです。変えるときは `UiProvider` に `dark` か `system` を渡します。`system` は端末の設定に合わせます。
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

使う人がテーマを選べるなら、サーバーがそれを知っている必要があります。たとえば `onChange` でクッキーに保存します。`system` なら
何も要りません。

### ページの一部だけ {#a-part-of-the-page}

`UiProvider` の中にもう 1 つ置くと、渡したものだけが変わります。背景は自分で塗ってください。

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

自分の CSS に、ライトとダーク、使うなら `system` の変数を書きます。自分の CSS はレイヤーに入っていないので、こちらが勝ちます。

```css
:root,
[data-soroe-theme] {
  --soroe-accent: #0f7b4d;
  --soroe-on-accent: #fff;
  --soroe-switch-on: #0f7b4d;
}

[data-soroe-theme='dark'] {
  --soroe-accent: #5fd39f;
  --soroe-on-accent: #0f1012;
  --soroe-switch-on: #5fd39f;
}

@media (prefers-color-scheme: dark) {
  [data-soroe-theme='system'] {
    --soroe-accent: #5fd39f;
    --soroe-on-accent: #0f1012;
    --soroe-switch-on: #5fd39f;
  }
}
```

`:root` に書くだけでは足りません。`UiProvider` は自分の要素にテーマを付けるので、そちらの値のほうが近くなるからです。

はじめから入っている色には十分なコントラストがありますが、自分の色にあるとは限りません。乗せる相手の色と比べてください。文字（`--soroe-accent` の上の
`--soroe-on-accent`、`--soroe-bg` と `--soroe-surface` の上の `--soroe-accent`）は 4.5:1 以上、入力欄やスイッチの縁は 3:1 以上が必要です。Soroe の
[カラーピッカー](../essentials/color-picker.md)と[アクセシビリティテスト](../writing-tests/accessibility-testing.md)で確かめられます。

## 変数の一覧 {#the-variables}

色:

- `--soroe-bg`、`--soroe-surface`、`--soroe-surface-hover`: ページ、その上に乗る面、ポインターの下の行
- `--soroe-text`、`--soroe-text-muted`: 文字と、補足の文字
- `--soroe-border`: 線と箱の縁
- `--soroe-accent`、`--soroe-accent-soft`、`--soroe-on-accent`: 主な色、文字の後ろに敷く薄い色、主な色の上の文字
- `--soroe-success`、`--soroe-warning`、`--soroe-danger` と、それぞれの `-soft`: 状態の色。飾りには使いません
- `--soroe-button-bg`、`--soroe-button-border`、`--soroe-input-bg`、`--soroe-input-border`、`--soroe-input-text`、
  `--soroe-switch-on`、`--soroe-switch-off`、`--soroe-switch-knob`: 1 種類の部品だけの色

大きさと文字（どちらのテーマでも同じ）:

- `--soroe-space-2xs` から `--soroe-space-3xl`: 2、4、6、8、12、16、24、32px
- `--soroe-text-s` から `--soroe-text-2xl`: 12、14、16、20、32px
- `--soroe-weight-normal`、`--soroe-weight-medium`、`--soroe-weight-bold`: 400、600、700
- `--soroe-radius-s`、`--soroe-radius-m`、`--soroe-radius-input`、`--soroe-radius-full`: 角丸
- `--soroe-control-s`、`--soroe-control-m`、`--soroe-control-l`: 部品の高さ。24、28、32px
- `--soroe-shadow-s`、`--soroe-shadow-m`: 影
- `--soroe-motion-fast`、`--soroe-motion-slow`、`--soroe-motion-loop`: 動きの長さ。システムで動きを減らす設定にしている人には、
  すべて 0 になります

[Soroe UI のカタログ](https://aozame-io.github.io/soroe/demo/ui/)のトークンのページで、すべての変数と値を見られます。`--soroe-base-*` は、これらの
名前の元になっている色です。予告なく変わるので、使わないでください。

自分の CSS でも同じ変数を使うと、どちらのテーマでも部品となじみます。

## 書体 {#fonts}

はじめはシステムの書体です。自分の書体を使うときは、読み込んでから変数を書きます。

```css
:root {
  --soroe-font: 'Inter', 'Noto Sans JP', system-ui, sans-serif;
  --soroe-font-mono: 'JetBrains Mono', ui-monospace, monospace;
}
```

アプリに出てくる文字の種類ごとに、書体を並べてください。たとえば Inter には、日本語や中国語の文字がありません。

## 部品を 1 つだけ変える {#change-one-component}

ほとんどの部品は `className` を受け取ります。幅など、ページの中での置き方を変えるのに使います。

```tsx file=src/WideButton.tsx
import { Button } from '@soroe/ui/react';

export const WideButton = () => <Button className="full-width">Continue</Button>;
```

部品自身のクラス名（`soroe-button-btn` など）に CSS を書かないでください。中の作りの都合で付けた名前なので、どのバージョンでも変わることがあります。

<!-- translated from: 4d5d0080fe1a -->

# スマホとタブレット

_0.0.5 より後に追加（[新着情報](../whats-new.md)）_

部品はそのままで指でも使えます。このページでは、スマホで部品が自分ですることと、ページの側ですることを説明します。

## 部品がすること {#what-the-components-do}

- **押しやすい大きさ**: 指で操作する端末（`pointer: coarse`）では、ボタン、入力欄、行の高さが 28px ではなく 36px になります。
  マウスをつないだタブレットでは小さいままです
- **入力欄で拡大されない**: スマホの Safari は、文字が 16px より小さい入力欄にフォーカスが入るとページを拡大し、そのまま戻しません。
  タッチの端末では、入力欄の文字が 16px になります
- **狭い画面**: どの部品も 320px の幅からはみ出しません。`AppLayout` は 760px 以下でメニューを `Drawer` にたたみます
- **端末の端**: `Drawer`、トースト、`AppLayout` のバーはノッチとホームに戻るバーを避けます。
  [下の節](#the-edges-of-the-device)で説明します

## 自分で高さを決める {#your-own-height}

[トークン](./theming.md#your-own-colors)の `controlHeight` はどの端末でも同じ高さになります。タッチの端末でだけ変えるときは、
CSS で変数を書きます。

```css
@media (pointer: coarse) {
  :root {
    --soroe-control-s: 40px;
    --soroe-control-m: 44px;
    --soroe-control-l: 48px;
    --soroe-control-xl: 56px;
  }
}
```

## 端末の端 {#the-edges-of-the-device}

スマホは、ノッチ、丸い角、ホームに戻るバーでページの一部を隠します。ページがそこに描けるのは、ビューポートに次のように書いたときだけです。

```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
```

こう書くと、部品は読むものと押すものをそこに置きません。端に置く自分のバーやボタンのために、隠れる幅が 4 つの変数に入っています。

```css
.my-bar {
  padding-bottom: calc(8px + var(--soroe-safe-bottom));
}
```

| 変数                  | 隠れるところ                         |
| --------------------- | ------------------------------------ |
| `--soroe-safe-top`    | 上の端                               |
| `--soroe-safe-bottom` | 下の端                               |
| `--soroe-safe-start`  | スマホを横にしたときの、行の始まる側 |
| `--soroe-safe-end`    | 行の終わる側                         |

`viewport-fit=cover` が無ければ 4 つとも 0 で、ブラウザーがページ全体をそこから外します。

## 確かめていること {#what-is-checked}

部品のすべてのストーリーを iPhone の大きさで表示し、目で見て、大きさを測りました。Linux の Chrome と、Safari のエンジンである WebKit で確かめています。

**まだ確かめていないこと:** 本物の iPhone と Android のスマホでは試していません。端末の端と画面のキーボードは、実機が無いと試せません。

<!-- translated from: 0b4e04d09eb5 -->

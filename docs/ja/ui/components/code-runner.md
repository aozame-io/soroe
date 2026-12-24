# コードを実行する {#running-code}

`CodeRunner` は、文字列で持っている JavaScript を実行し、コンソール、返した値、エラーを表示する部品です。使う人が書いたコードや、AI が答えたコードに使えます。コードはアプリから切り離した sandbox の中で動きます。

```tsx file=src/Example.tsx live=240
import { CodeRunner } from '@soroe/ui/react';

const CODE = `const prices = [120, 80, 200];
console.log('Prices', prices);
return prices.reduce((sum, price) => sum + price, 0);`;

export default function Example() {
  return <CodeRunner title="The sum of the prices" code={CODE} />;
}
```

- コードはボタンが押されるまで待ちます。`auto` を付けると、表示されたときに実行し、`code` か `html` が変わると少し待ってからもう一度実行します
- いちばん外側で `await` を使えます。値は `return` で返します。`1 + 1` のように 1 つの式だけのコードは、その値を返します
- `values` はコードに渡す変数です（例: `values={{ rate: 0.1 }}`）。コピーして渡すので、関数や要素は渡せません
- 動くのは JavaScript だけです。TypeScript と JSX は JavaScript に変換しません
- この部品はコードを表示しません。上に `CodeBlock` を置くか、書き換えられるコードなら `TextArea` を置きます

<!-- props: CodeRunner -->

## Worker で動かすか、ページで動かすか {#in-a-worker-or-in-a-page}

`html` を渡さないと、コードは Worker で動きます。`document` は無く、見えるのはコンソールだけです。

`html` を渡すと、コードは専用のページで動き、そのページが表示されます。`html` にはコードが始まるときのページの中身を書きます。空のページなら `''` です。コードが終わってもページは残るので、ボタンやタイマーは次に実行するまで動きます。

```tsx file=src/Counter.tsx live=320
import { CodeRunner } from '@soroe/ui/react';

const HTML = `<style>body { font: 16px var(--soroe-font); color: var(--soroe-text); background: var(--soroe-surface) }</style>
<button>+1</button> <output>0</output>`;
const CODE = `const output = document.querySelector('output');
document.querySelector('button').addEventListener('click', () => {
  output.value = Number(output.value) + 1;
});`;

export default function Counter() {
  return <CodeRunner title="A counter" code={CODE} html={HTML} theme height={64} auto />;
}
```

- `html` の中のスクリプトと、`onclick` のような属性は動きません。動くのは `code` だけです
- ページの中へのリンク（`#part`）は動きます。Chrome では、ほかのリンクやフォームを `preventDefault()` で止めないと、ページがエラーの表示に置き換わります
- `theme` を付けると、ライトとダークの別と、CSS で使う `--soroe-*` のトークンがページに渡ります

## コードに許すことを決める {#how-much-the-code-may-do}

どう設定しても、コードはアプリのページ、Cookie、保存したデータに触れられません。ほかのことも許すまではできません。

| `allow`                                | コードにできるようになること                                                                                                                                                                                                                             |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `network: true`                        | どのアドレスにもリクエストを送り、画像、スタイル、モジュール（`import()`）を読み込む                                                                                                                                                                     |
| `network: ['https://api.example.com']` | 同じことを、書いたオリジンに対してだけ行う。`https://*.example.com` はその下のすべてを表す。WebSocket には `wss://…` を別に書く。`html` があるときは、一覧で許したオリジンからも `import()` できない（スクリプトを使って一覧の外と通信できてしまうため） |
| `dialogs: true`                        | `alert`、`confirm`、`prompt` を出す（`html` があるとき）。答えるまでアプリ全体が止まる                                                                                                                                                                   |
| `popups: true`                         | 新しいタブを開く（`html` があるとき）。新しいタブは `network` の設定に関係なく、どのアドレスにも行ける                                                                                                                                                   |
| `downloads: true`                      | ファイルを保存する（`html` があるとき）                                                                                                                                                                                                                  |

1 回の実行に使ってよい量は次の 2 つで決めます。

- `timeout`: このミリ秒が過ぎるとコードを終了します（既定は 5,000）。`0` なら終了しません。Worker では、待っているタイマーもこのときに終わります
- `maxLines`: 1 回の実行でコンソールが受け取る行数です（既定は 1,000）。残りは捨てます

```tsx file=src/Weather.tsx
import { CodeRunner } from '@soroe/ui/react';

export default function Weather({ code }: { code: string }) {
  return (
    <CodeRunner
      title="Your report"
      code={code}
      allow={{ network: ['https://api.example.com'] }}
      timeout={20_000}
      maxLines={200}
    />
  );
}
```

## sandbox で防げないこと {#what-the-sandbox-does-not-hold-back}

- **ページの中の無限ループ。** Worker はいつでも終了できます。ページはアプリと同じスレッドで動くことがあります。Firefox と Safari では、`html` を渡して `for (;;) {}` を動かすとタブ全体が固まり、ボタンでも `timeout` でも止められません。パソコンの Chrome はページを別のプロセスで動かすので、終了できます。知らない人のコードには `html` を渡さないでください
- **メモリーと CPU。** ブラウザーにはページから上限を決める方法がありません。使いすぎるコードはタブを落とすことがあります
- **ページから外への通信のすべて。** `html` があるとき、許していないアドレスへのリクエストはブラウザーとこの部品が止めますが、止められないものが残ります。Chrome では `<link rel="prerender">` のリクエストが 1 回出ます。どのブラウザーでも、名前の問い合わせや接続だけなら頼めます（`<link rel="preconnect">`）。悪意のあるコードは、これでほかのサーバーに何かを伝えられます。Worker にはこの抜け道がありません。信頼できないコードの `values` に秘密の値を入れず、何も外に出してはいけないときは `html` を渡さないでください
- **アプリへのメッセージ。** `html` があると、コードはアプリのウィンドウの `postMessage` を呼べます。アプリが `message` イベントを受け取るなら、`event.origin` を確かめてください。ここから届くものは `'null'` です
- **コードが表示するもの。** ログイン画面に似せたページも作れます。アプリの画面ではないことが、まわりを見て分かるようにしてください
- **厳しい Content-Security-Policy。** アプリの決まりは中でも有効です。インラインのスクリプトと `unsafe-eval` を許していないアプリでは何も動かず、部品がそう伝えます（`status: 'blocked'`）

`network` を許したリクエストには、オリジンがありません（`Origin: null`）。コードが答えを読むには、サーバーがどのオリジンも許している必要があります。

## 部品を使わずに実行する {#without-the-part}

`runCode` は、この部品が中で使っている関数です。実行の結果を返し、コードが何をしても例外は投げません。

```ts file=src/check.ts
import { runCode } from '@soroe/ui/react';

export async function check(code: string): Promise<boolean> {
  const run = runCode(`${code}\nreturn add(1, 2);`, { timeout: 1000 });
  const { status, value } = await run.result;
  run.stop();
  return status === 'done' && value === 3;
}
```

- `status` は `done`、`failed`、`timeout`、`stopped`、`blocked` のどれかです。`failed` のときは `error` にメッセージが入り、ブラウザーが教えるなら行の番号も入ります
- `value` はコードが返した値のコピーです。何が入るかはコードが決めるので、確かめてから使います。`text` は同じ値を人が読む形にしたものです
- `onLine` はコンソールの 1 行ごとに呼ばれます
- `run.stop()` は、タイマーや `html` のページなど、まだ動いているものを終了します
- ブラウザーでだけ動きます。サーバーでは動きません

<!-- translated from: ac07a1f653d4 -->

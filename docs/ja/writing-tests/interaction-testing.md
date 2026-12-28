# インタラクションテスト

インタラクションテストはストーリーを描画し、ユーザーと同じように操作し、結果を検証します。Soroe では
[play 関数](../writing-stories/play-function.md)と、[`.test()`](../writing-stories/csf-factories.md#tests-attached-to-a-story) で
付けたテストがこれに当たります。

![インタラクションパネル。ログインフォームのテストのステップがすべて合格し、前後に進むボタンがある](../../images/ja/interactions.webp)

```tsx file=src/components/LoginForm.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, waitFor } from '@soroe/soroe/test';

import { LoginForm } from './LoginForm';

const meta = {
  component: LoginForm,
  args: { onSubmit: fn() },
} satisfies Meta<typeof LoginForm>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ShowsAnError: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText('Email'), 'ada');
    await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }));
    await expect(canvas.getByRole('alert')).toHaveTextContent('Enter a valid email');
  },
};

export const Submits: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText('Email'), 'ada@example.com');
    await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(args.onSubmit).toHaveBeenCalledOnce());
  },
};
```

## カタログでデバッグする {#debugging-in-the-catalog}

<video src="../../images/ja/interactions.mp4" controls muted loop playsinline preload="metadata" aria-label="購入ページのテストを再実行する動画。フォームが 1 ステップずつ入力され、インタラクションパネルにステップが並んでいく"></video>

![失敗したテストのインタラクションパネル。失敗したステップが赤くなり、その下に期待した値と実際の値が出ている](../../images/ja/failing-test.webp)

**インタラクション**パネルには、すべてのクエリ、ユーザー操作、アサーションが引数付きで、`step()` のラベルの下に入れ子になって
並びます。失敗したアサーションには、期待した値と実際の値が出ます。ボタンで、最初に戻る、1 つ戻る、1 つ進む、最後まで実行する、
といった操作ができ、行をクリックするとそこまで巻き戻ります。巻き戻すと、ストーリーを再マウントし、その時点までの呼び出しを
再生し直します。

## インタラクションを動かすタイミングを選ぶ {#choose-when-interactions-run}

_0.1.0-alpha.4 より後に追加（[新着情報](../whats-new.md)）。_

ストーリーを開くと、インタラクションはすぐに動き、目で追えないうちに終わることもあります。先に最初の姿を見たいときは、
インタラクションパネルの**ストーリーを開いたら実行**をオフにします。ストーリーは最初の操作の手前で止まり、パネルかツールバーの
ボタンで実行するか、1 つずつ進めるまで動きません。**コンポーネントを再マウント**を押すと、また最初の姿に戻ります。

この設定はブラウザーに保存されます。`soroe test` には影響せず、インタラクションは必ず動きます。

**Storybook との違い**: Storybook では、ストーリーを開くと必ず play 関数が動きます。

## 準備と後始末 {#setup-and-cleanup}

`beforeEach` は、描画のたびにその前に動きます。関数を返すと、その関数が次の描画の前に後始末として呼ばれます。`beforeEach` は、プレビュー、meta、ストーリーに
書け、この順に動きます。`afterEach` は play 関数の後に（ストーリー、meta、プレビューの順に）動き、その中のアサーションもストーリーの
結果に含まれます。プレビューの `beforeAll` は最初のストーリーの前に 1 回だけ動きます。

Storybook と同じく、`afterEach` とアクセシビリティの検査は、ページのアニメーションとトランジションが終わるまで、最長 5 秒待ちます。
終わりなく繰り返すアニメーションは待ちません。

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  beforeAll: () => {
    localStorage.clear();
  },
  beforeEach: () => {
    const realNow = Date.now;
    Date.now = () => new Date('2026-01-01T09:00:00Z').getTime();
    return () => {
      Date.now = realNow;
    };
  },
};

export default preview;
```

## ストーリーの間のモック {#mocks-between-stories}

スパイは各ストーリーの描画前に初期状態に戻ります。戻し方は `parameters.test` で選びます。

| parameter                  | 効果                   |
| -------------------------- | ---------------------- |
| （既定）                   | `restoreAllMocks()`    |
| `test.mockReset: true`     | `resetAllMocks()`      |
| `test.clearMocks: true`    | `clearAllMocks()`      |
| `test.restoreMocks: false` | モックをそのままにする |

## ストーリーの間のページ {#the-page-between-stories}

`soroe test` は 1 つのページで多くのストーリーを順に実行します。次のストーリーを描画する前に、ページを最初のストーリーが始まる前の
状態に戻すので、あるストーリーが別のストーリーの結果を変えることはありません。

- ストーリーが `<body>` に残した要素（play 関数が追加したトーストやダイアログ）を取り除きます。スタイルシートとスクリプトは残します。
- `localStorage` と `sessionStorage` を、最初のストーリーが始まる前の内容に戻します。
- ページのスクロールを先頭に戻します。

タイマーと独自のグローバル変数は戻しません。`beforeEach` で後始末してください。また、ストーリーはページを離れてはいけません。
リンクやフォームで別のアドレスを開いたストーリーは不合格になり、エラーにそのアドレスが出ます。`event.preventDefault()` を呼ぶか、
ナビゲーションをモックしてください。

## 処理されなかったエラー {#unhandled-errors}

play 関数の実行中に、どこでも処理されなかったエラー（イベントハンドラーやタイマーで投げられたもの、拒否された Promise）が
あると、すべてのアサーションが通っていてもストーリーは失敗になります。エラーの一覧はインタラクションパネルに出ます。`soroe test` では、play 関数の
無いストーリーも、試験が終わるまでにこうしたエラーが起きれば失敗になります。エラーが起きるのが
正しいストーリーでは、`parameters.test.dangerouslyIgnoreUnhandledErrors: true` を設定します。Vitest は処理されなかったエラーを
自分で報告し、同じ名前の `dangerouslyIgnoreUnhandledErrors` オプションを持っています。

## まとめて実行する {#running-all-of-them}

すべてのストーリーを Chrome で実行するには [`soroe test`](./in-ci.md) を、単体テストと一緒に実行するには
[Vitest / bun test](./integrations/vitest.md) を使います。

<!-- translated from: e495da6483e3 -->

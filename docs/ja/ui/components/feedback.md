# 知らせる（Feedback）

## ページの中のお知らせ {#a-message-in-the-page}

`Notice` は、見落としてほしくない文を関係のある場所に出します。時間がたっても消えません。

```tsx file=src/Notices.tsx live
import { Button, Notice, Stack } from '@soroe/ui/react';

export default function Notices() {
  return (
    <Stack>
      <Notice>The shop is closed on Monday.</Notice>
      <Notice tone="success">Your order is on its way.</Notice>
      <Notice tone="warning" actions={<Button>Renew</Button>}>
        Your card expires this month.
      </Notice>
      <Notice tone="danger">The payment did not go through. Try another card.</Notice>
    </Stack>
  );
}
```

欄 1 つの誤りには[`FormField`](../forms.md) の `error` を使ってください。

<!-- props: Notice -->

## 長めの知らせ {#a-longer-message}

1 文より長い知らせには `title` を付けます。`onClose` を渡すと閉じるボタンが出るので、押されたら使う側で知らせを消します。先に解決が要る知らせには
渡しません。

```tsx file=src/PlanEnds.tsx live
import { Notice } from '@soroe/ui/react';
import { useState } from 'react';

export default function PlanEnds() {
  const [shown, setShown] = useState(true);
  if (!shown) return null;
  return (
    <Notice tone="warning" title="Your plan ends in 3 days" onClose={() => setShown(false)}>
      After that, new members cannot be invited. What is already there stays as it is.
    </Notice>
  );
}
```

<!-- props: Notice -->

## 消えるお知らせ {#a-message-that-goes-away}

トーストは終わったことを伝えます。`UiProvider` の中に `Toasts` を置いてアプリを囲むと、中のどこからでも `useToast` で出せます。

```tsx file=src/Archive.tsx live=160
import { Button, Toasts, useToast } from '@soroe/ui/react';

function ArchiveButton() {
  const toast = useToast();
  return (
    <Button
      onClick={() =>
        toast('The order is archived.', {
          tone: 'success',
          action: { label: 'Undo', onPress: () => toast('The order is back.') },
        })
      }
    >
      Archive
    </Button>
  );
}

export default function Archive() {
  return (
    <Toasts>
      <ArchiveButton />
    </Toasts>
  );
}
```

- 読み上げソフトがお知らせを読み上げます。フォーカスは動きません
- ポインターかフォーカスが乗っている間は、消えるまでの時間が止まります
- `action` があるときと `tone="danger"` のときは、閉じるまで消えません。6 秒でボタンにたどり着ける人ばかりではないからです
- あとで必要になることは、ページにも書いてください

お知らせの一覧を自分で持ちたいときは、`NoticeArea` の中に 1 つずつ `Toast` を出します。`NoticeArea` はアプリに 1 つ置き、空の間も
消さずにおきます。読み上げソフトが読むのは、前からページにある場所に現れたものだけです。

<!-- props: ToastOptions Toast NoticeArea -->

## 待っているとき {#waiting}

- `Progress`: どこまで進んだかが分かる
- `Spinner`: どこまで進んだかが分からない。1 秒かからないなら、何も出さないほうがよいです
- `Skeleton`: ページやその一部を読み込んでいて、形が分かっている

```tsx file=src/Waiting.tsx live
import { Card, Progress, Skeleton, Spinner, Stack, VisuallyHidden } from '@soroe/ui/react';

export default function Waiting() {
  return (
    <Stack>
      <Progress label="Upload" value={3} max={8} />
      <Stack row gap="s">
        <Spinner /> Searching…
      </Stack>
      <Card aria-busy="true">
        <VisuallyHidden>Loading the order</VisuallyHidden>
        <Skeleton lines={3} />
      </Card>
    </Stack>
  );
}
```

`Skeleton` は文字の行の形です。`shape="circle"` は顔写真やアイコン、`shape="box"` は絵の代わりになります（例: `<Skeleton shape="box" height="120px" />`）。

`Progress` に `text` を渡すと、ラベルと言葉で書いた値がバーの上に出ます（`<Progress label="Upload" value={3} max={8} text="3 of 8" />`）。

<!-- props: Progress Spinner Skeleton -->

## 輪で見せる進み具合 {#progress-as-a-ring}

`ProgressCircle` はカードや行のように棒を置く幅が無い所で使う `Progress` です。大きいものは真ん中に数文字を書けます。この文字は目で見るための
もので、読み上げソフトには値そのものが伝わります。

```tsx file=src/Uploading.tsx live
import { ProgressCircle, Stack } from '@soroe/ui/react';

export default function Uploading() {
  return (
    <Stack row gap="xl">
      <Stack row gap="s">
        <ProgressCircle label="Upload" value={7} max={10} /> 7 of 10 files
      </Stack>
      <ProgressCircle label="Upload" value={7} max={10} size="l">
        70%
      </ProgressCircle>
    </Stack>
  );
}
```

<!-- props: ProgressCircle -->

## ページの間 {#between-pages}

`PageProgress` は、アプリが別のページへ移る間、ウィンドウの上端を走る線です。レイアウトに 1 つだけ置き、ルーターの状態を `busy` に渡します。
React Router なら `useNavigation().state !== 'idle'` です。

```tsx file=src/Layout.tsx
import { PageProgress } from '@soroe/ui/react';
import type { ReactNode } from 'react';

export default function Layout({ busy, children }: { busy: boolean; children: ReactNode }) {
  return (
    <>
      <PageProgress busy={busy} label="Loading the page" />
      {children}
    </>
  );
}
```

0.3 秒たってから出るので、すぐに開くページでは何も出ません。どこまで進んだかは分からないため、割合は見せません。次のページが届くまで、前のページを
残しておきます。

<!-- props: PageProgress -->

## ダウンロード {#downloads}

`useDownloads` はファイルを取ってきてブラウザーに保存させ、それぞれの進み具合を持ちます。`DownloadList` はその一覧で、止める、やり直す、
一覧から外すためのボタンが付きます。

```tsx file=src/Report.tsx
import { Button, DownloadList, Stack, useDownloads } from '@soroe/ui/react';

export default function Report() {
  const { items, start, cancel, retry, remove } = useDownloads();
  return (
    <Stack gap="l">
      <Button onClick={() => start('/reports/2026.pdf', 'Report 2026.pdf')}>Download</Button>
      <DownloadList
        label="Downloads"
        items={items}
        onCancel={cancel}
        onRetry={retry}
        onRemove={remove}
      />
    </Stack>
  );
}
```

- 棒を出すにはファイルの大きさが要ります。サーバーが `Content-Length` で伝えます。伝えないときや途中で圧縮されるときは輪が回り、届いた量が文字で出ます
- ヘッダーや本文を送るときは、`start` に関数を渡します。例: `(signal) => fetch(url, { method: 'POST', body, signal })`。`signal` を渡さないと、途中で止められません
- `onArrive` を書くと、保存する代わりにファイルを受け取れます。`describeError` は、届かなかった理由の文を返します。サーバーが断ったときは `Response` が渡ります
- `useDownloads` はアプリの上のほうで呼びます。呼んだ部品が消えると、ダウンロードも止まります
- ファイルは、全部届くまでメモリーに置かれます。数百 MB のファイルには `download` を付けたリンクを使います。進み具合はブラウザーが見せます

`DownloadStatus` はボタンの並びのような狭い場所に 1 つだけ見せる部品です。アプリが自分で取ってくるなら、`readFile` が `Response` を読みながら届いた量を
伝え、`saveFile` が保存します。部品に自分の `items` を渡しても構いません。大きさが分からない間は `progress` を省きます。
届いたら `done` を渡すと、チェックが付きます。

<!-- props: DownloadList DownloadStatus Download -->

## どれだけあるか {#how-much-there-is}

`Meter` は、保存容量のように上限のある量を表します。読み上げられるのは `text` なので、色で伝えていることも `text` に書いてください。

```tsx file=src/Storage.tsx live
import { Meter } from '@soroe/ui/react';

export default function Storage() {
  return (
    <Meter label="Storage" value={4.6} max={5} text="4.6 of 5 GB, almost full" tone="warning" />
  );
}
```

<!-- props: Meter -->

## 状態を一言で {#a-state-in-a-word}

```tsx file=src/States.tsx live
import { Badge, Dot, Stack } from '@soroe/ui/react';

export default function States() {
  return (
    <Stack row>
      <Badge>Draft</Badge>
      <Badge tone="success">Paid</Badge>
      <Badge tone="warning">Waiting</Badge>
      <Badge tone="danger">Refused</Badge>
      <span>
        <Dot tone="success" /> Online
      </span>
    </Stack>
  );
}
```

`Dot` は色だけなので、必ず隣に言葉を置きます。`Badge` の `icon` は言葉の前にアイコンを置きます（`<Badge tone="success" icon={<CheckIcon />}>`）。

<!-- props: Badge Dot -->

## 空のときとエラー {#nothing-or-an-error}

`Empty` は、一覧に何も無いときに代わりに置きます。何が出る場所なのか、どうすれば出るのかを書いてください。`title` には何が無いのかを、文には理由かすることを書き、
それをするボタンは `actions` に置きます。上に出す `icon` は目で見るためだけのものです。`ErrorBox` は、技術的なメッセージを改行も含めて全部
見せます。コードを書かない人には `Notice` に分かりやすい文で書くほうがよいです。

```tsx file=src/NoOrders.tsx live
import { Button, Empty, ErrorBox, Stack } from '@soroe/ui/react';

export default function NoOrders() {
  return (
    <Stack>
      <Empty title="No orders yet" actions={<Button>Open the shop</Button>}>
        They show here as soon as someone buys something.
      </Empty>
      <ErrorBox>{'TypeError: price is undefined\n    at total (cart.ts:12)'}</ErrorBox>
    </Stack>
  );
}
```

<!-- props: Empty ErrorBox -->

## 出せないページ {#a-page-that-cannot-be-shown}

`ErrorPage` は、ページ全体を出せないときに代わりに出します。アドレスの先に何も無い、読む人に見る権限が無い、サーバーが失敗した、接続が切れた、
といった場合です。`kind` で絵と文が決まり、文は `UiProvider` の言語で出ます。

```tsx file=src/Missing.tsx live=420
import { ButtonLink, ErrorPage } from '@soroe/ui/react';

export default function Missing() {
  return (
    <ErrorPage
      kind="notFound"
      code="404"
      actions={
        <ButtonLink href="/" tone="primary">
          Back to the start
        </ButtonLink>
      }
    />
  );
}
```

- `notFound`（404）: アドレスの先に何も無い
- `forbidden`（403）: サインインしているが、このページを見る権限が無い
- `signedOut`（401）: セッションが終わった
- `serverError`（500）: サーバーが失敗した。`kind` を渡さないとこれになる
- `maintenance`（503）: しばらくの間、わざと閉じている
- `offline`: 端末がネットワークにつながっていない
- `busy`（429）: 一度に来るリクエストが多すぎる
- `loadFailed`: ページに要るものが届かなかった

自分で `title` と文を書くと、`kind` の文の代わりに出ます。何が起きたかを読む人の言葉で書き、次に何をすればよいかを続けます。読む人のせいには
しません。`actions` には必ず出口を置いてください。やり直す、戻る、サインインするなどです。題の上の `code` と、`details` の技術的なメッセージは、
エラーを報告する人と調べる人のためのものです。`details` は誰かが開くまで畳んであります。

<!-- props: ErrorPage -->

## ページの一部が失敗したとき {#a-part-of-a-page-that-failed}

一部だけが失敗したなら、ページのほかの所は動いています。ほかの所は残し、失敗した部分の場所に `compact` の `ErrorPage` を置きます。題の `level` は
ページの題より 1 つ下にします。`alert` を付けると、出たときに読み上げソフトが読み上げます。使う人の操作のあとに出るときに付けてください。

```tsx file=src/OrdersFailed.tsx live=300
import { Button, Card, ErrorPage } from '@soroe/ui/react';

export default function OrdersFailed() {
  return (
    <Card>
      <ErrorPage
        kind="loadFailed"
        compact
        level={2}
        title="The orders could not be loaded"
        actions={<Button>Try again</Button>}
        details="GET /api/orders 502"
      />
    </Card>
  );
}
```

`ErrorArt` は絵だけの部品で、自分で組むレイアウトに使います（`<ErrorArt kind="offline" />`）。読み上げソフトには何も伝えないので、横に文を
置いてください。

<!-- props: ErrorArt -->

## 部品の中の読み込みと失敗 {#loading-and-failing-inside-a-component}

サーバーから来る中身には 4 つの状態があります。届く途中、失敗、0 件、届いたあとです。それぞれを中身の入る場所で伝え、ページのほかの所は
使えるままにします。

- `Loading` は中身が入る場所に置きます。すぐ届いたときにちらつかないよう、0.3 秒たってから見えます。読み上げソフトにはすぐ伝わります
- `LoadError` は何を読み込めなかったかを伝え、やり直すボタンを出します。ステータスコードではなく何が失敗したかを、使う人の言葉で書いてください
- `Skeleton` は形が分かっている部分に使います。読み上げソフトには何も伝えないので、`Loading` か `aria-busy` を一緒に使います

```tsx file=src/Members.tsx live=220
import { Card, LoadError, Loading } from '@soroe/ui/react';
import { useState } from 'react';

export default function Members() {
  const [state, setState] = useState<'loading' | 'failed'>('failed');
  const again = () => {
    setState('loading');
    setTimeout(() => setState('failed'), 1500);
  };
  return (
    <Card title="Members">
      {state === 'loading' ? (
        <Loading block>Loading the members</Loading>
      ) : (
        <LoadError block onRetry={again}>
          The members could not be loaded.
        </LoadError>
      )}
    </Card>
  );
}
```

<!-- props: Loading LoadError -->

取ってきた中身を見せる部品は同じ prop を受け取るので、まわりに何かを置く必要はありません。

- `loading` には `true` か、伝える言葉を渡します。`error` には使う人に見せる文を渡します。`onRetry` を渡すと、エラーの横に `Try again` が出ます
- まだ何も無いときは、中身の代わりに行が出ます。すでに出ているものがあれば、それはそのまま残り、行はその後ろに出ます。続きが届くまでの間に、
  出ているものを消したり薄くしたりしません
- エラーは読み込み中より先に出ます。やり直すときはエラーを外してください。`empty` が出るのは、読み込み中でもエラーでもないときだけです
- `Try again` が消えると、キーボードのフォーカスは読み込み中の表示へ移り、続いて届いた中身へ移ります。アプリが自分でフォーカスを動かしたときは、そちらを優先します
- 部品が `aria-busy` を付け、読み上げソフトには言葉を 1 回だけ伝えます。`ComboBox`・`RichSelect`・`CommandPalette` ではフォーカスが欄に
  残り、矢印で選んでいるものが無い間は Enter でやり直せます

```tsx file=src/MemberList.tsx
import { ListBox, type ListItem } from '@soroe/ui/react';
import { useState } from 'react';

type Props = { members: ListItem[] | undefined; failed: boolean; reload: () => void };

export function MemberList({ members, failed, reload }: Props) {
  const [selected, setSelected] = useState<string[]>([]);
  return (
    <ListBox
      label="Members"
      items={members ?? []}
      selected={selected}
      onSelect={setSelected}
      loading={members === undefined && !failed}
      error={failed ? 'The members could not be loaded.' : undefined}
      onRetry={reload}
      empty="No members yet"
    />
  );
}
```

どの部品でも、同じ名前は同じことを表します。

| 起きていること                                       | 場所                                                                                                                                                                                                                                                                          | 伝え方                                     |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| 中身が届く途中                                       | `ListBox`、`RichSelect`、`ComboBox`、`MultiSelect`、`CommandPalette`、`DataGrid`、`Tree`、`TreeSelect`、`Board`、`Schedule`、`List`、`DataTable`、`VirtualList`、`TrackList`、`ChatMessages`、`ConversationList`、`BarChart`、`LineChart`、`DonutChart`、`BarList`、`Heatmap` | `loading`                                  |
| 中身が届く途中                                       | カード、パネル、自分で組むレイアウト                                                                                                                                                                                                                                          | `Loading`。`Skeleton` を足してもよい       |
| 中身を読み込めなかった                               | 上と同じ部品                                                                                                                                                                                                                                                                  | `error` と `onRetry`                       |
| 中身を読み込めなかった                               | カード、パネル、自分で組むレイアウト                                                                                                                                                                                                                                          | `LoadError`                                |
| ページを出せなかった                                 | ページ全体か、その大きな一部                                                                                                                                                                                                                                                  | `ErrorPage`                                |
| アプリが別のページへ移っている                       | ウィンドウの上端                                                                                                                                                                                                                                                              | `PageProgress`                             |
| 何も無い                                             | `ListBox`、`DataGrid`、`DataTable`                                                                                                                                                                                                                                            | `empty`。多くは `Empty` を入れる           |
| 何も見つからなかった                                 | `ComboBox`、`MultiSelect`、`CommandPalette`                                                                                                                                                                                                                                   | `countText`                                |
| 使う人がした操作の途中                               | `Button`、`IconButton`、`Switch`、`InlineEdit`、`ConfirmDialog`、`DropZone`                                                                                                                                                                                                   | `busy`                                     |
| 使う人がした操作の途中                               | フォーム、ページの一部                                                                                                                                                                                                                                                        | `BusyArea`                                 |
| メッセージを送っている途中、送れなかった             | `ChatMessage`                                                                                                                                                                                                                                                                 | `busy`、`error` と `onRetry`               |
| ファイルを送っている途中、送れなかった               | `UploadList`、`ChatAttachment`                                                                                                                                                                                                                                                | `busy` と `progress`、`error` と `onRetry` |
| ファイルをダウンロードしている途中、届かなかった     | `DownloadList`、`DownloadStatus`                                                                                                                                                                                                                                              | `busy` と `progress`、`error` と `onRetry` |
| 使う人がした操作が失敗した                           | 操作した所の横                                                                                                                                                                                                                                                                | `alert` を付けた `Notice` か、トースト     |
| 値が間違っている                                     | 入力欄、`FormField`、`Fieldset`                                                                                                                                                                                                                                               | 欄に `invalid`、文は `error`               |
| 画像が届かなかった                                   | `Avatar`                                                                                                                                                                                                                                                                      | 何もしなくてよい。頭文字が出る             |
| 画像が届かなかった                                   | `Image`                                                                                                                                                                                                                                                                       | `fallback` と `onRetry`                    |
| ツリーのフォルダの中身が届く途中、または届かなかった | `Tree`、`TreeSelect`                                                                                                                                                                                                                                                          | 項目の `loading` と `error`、`onRetryItem` |
| 続きの項目が届く途中                                 | `List`、`DataTable`、`VirtualList`                                                                                                                                                                                                                                            | `onLoadMore`。`loading` と `error` は同じ  |

`loading` は使う人がした操作には使わず、`busy` は取ってくるときには使いません。読み込み中の見せ方が違う部品が 2 つあります。カードがまだ 1 枚も
無い `Board` は、列ごとにカード 1 枚分の形を出します。`Schedule` は日の並びが動かないように、言葉をタイトルの横に出します。

中身を自分で書く部品はこれらの prop を受け取りません。`Card`、`Tabs`、`Accordion`、`Dialog`、`Table`、`DataList`、`Timeline`、`Stat` です。
中に `Loading`、`LoadError`、`Skeleton` のどれかを置いてください。`Skeleton` は何も読み上げないので、横に `status` 付きの `VisuallyHidden` を
1 つ置き、そこに言葉を入れます。

## 保存している間のフォーム {#a-form-that-is-being-saved}

使う人がした操作が続いている間は、フォームをそのままに保つ必要があります。もう一度押されると同じものが 2 回送られ、途中で変えた内容は消えるか、
半分だけ送られるからです。`BusyArea` でフォームを囲みます。ページの一部を待たせるときは、その部分を囲みます。

- `busy` の間は中のものを押すことも、入力することも、貼り付けることもできない。`disabled` と違い、フォーカスは押したボタンに残り、入力した内容も
  残り、Tab で先へ進める
- `label` には何をしているところかを書く。読み上げソフトにはすぐ伝わり、画面には 0.3 秒たってから出るので、すぐ終わる操作では何も出ない。
  `busy` の `Button` がすでに伝えている所では省く
- 終わったら結果を伝える。うまくいったときはトーストで、失敗したときはフォームの横に `alert` を付けた `Notice` で伝える。失敗したあとは全部が
  また使え、入力した内容も残っている
- `onCancel` を渡すと、止めるボタンが出る。止まっている間に使えるのは、このボタンだけになる
- `page` を付けると、ダイアログと同じようにページ全体が止まり、終わるとフォーカスが元の場所に戻る。支払いのように、途中で触られると困る操作に
  だけ使う。止められる操作なら `onCancel` を渡す。Escape はそのボタンを押す

```tsx file=src/ProfileForm.tsx live=260
import { BusyArea, Button, FormField, Notice, Stack, TextField } from '@soroe/ui/react';
import { useState } from 'react';

export default function ProfileForm() {
  const [state, setState] = useState<'editing' | 'saving' | 'failed'>('editing');
  const save = () => {
    setState('saving');
    setTimeout(() => setState('failed'), 1500);
  };
  return (
    <Stack gap="l">
      <BusyArea busy={state === 'saving'} label="Saving">
        <Stack gap="l">
          <FormField label="Name">
            {(control) => <TextField {...control} defaultValue="Aoki" />}
          </FormField>
          <Button tone="primary" busy={state === 'saving'} onClick={save}>
            Save
          </Button>
        </Stack>
      </BusyArea>
      {state === 'failed' ? (
        <Notice tone="danger" alert>
          It could not be saved. Your changes are still here: try again.
        </Notice>
      ) : null}
    </Stack>
  );
}
```

<!-- props: BusyArea -->

`BusyArea` が止めるのは、ページの中で使う人がする操作です。リクエストは止めません。別のウィンドウなど、ほかの方法でも送れるフォームでは、
2 回目を断る処理がサーバーにも要ります。

## JavaScript の要らないエラーページ {#an-error-page-without-javascript}

500 のページはアプリ自体が動かないときに送られ、オフラインのページは何も読み込めないときに出ます。どちらも、ほかに何も要らない 1 枚の HTML
ファイルでなければなりません。`ErrorPage` はクライアントの JavaScript を使わないので、ビルドのときにそのファイルを書き出せます。
[hono/jsx](../install.md#honojsx) なら `UiProvider` がスタイルをページに入れます。

```tsx nocheck
/** @jsxImportSource hono/jsx */
import { ButtonLink, ErrorPage, UiProvider } from '@soroe/ui/hono';

const page = (
  <html lang="en">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>Offline</title>
    </head>
    <body style="margin:0">
      <UiProvider theme="system">
        <ErrorPage kind="offline" fill actions={<ButtonLink href="">Try again</ButtonLink>} />
      </UiProvider>
    </body>
  </html>
);

await Bun.write('public/offline.html', `<!doctype html>${page.toString()}`);
```

`fill` を付けると、ページが画面の高さいっぱいになり、背景も塗られます。`theme="system"` は、JavaScript 無しで端末のライト・ダークの設定に
従います。ファイルは全部の部品のスタイルを含むので、100 KB ほどになります。500 のときはサーバーがこのファイルを送り、オフラインのときのためには
サービスワーカーに持たせておきます。

<!-- translated from: 319d49bd7e06 -->

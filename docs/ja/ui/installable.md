# インストールできる Web アプリ

_0.1.0-alpha.8 より後に追加（[新着情報](../whats-new.md)）_

Web アプリはホーム画面や Dock に追加して、オフラインでも開けるようにできます。そのようなアプリが使う人に知らせることは 3 つあります。
インストールできること、新しいバージョンが届いたこと、オフラインであることです。このページでは部品を使った知らせ方を説明します。

部品は表示だけをします。状態はアプリが調べて渡すので、例はどれも props で受け取ります。
[カタログ](https://aozame-io.github.io/soroe/demo/ui/)では「見本 / インストールできるアプリ」にあります。

## インストールを勧める {#offer-to-install}

ブラウザーがアプリをインストールする方法は 2 通りあります。ほかのアプリの中で開いたページには、たいていその方法がありません。

- **Chrome、Edge、Samsung Internet** はインストールできることを `beforeinstallprompt` イベントでページに知らせます。イベントを取っておき、
  自分のボタンが押されたら `prompt()` を呼びます。するとブラウザーが使う人に確認します
- **iPhone と iPad、Mac の Safari** ではメニューからしかインストールできません。ページからそのメニューは開けないので、`InstallSteps` で手順を
  見せます。iPhone と iPad ではどのブラウザーでも `ios`、macOS 14 以降の Safari 17 以降では `mac` を渡します
- **LINE や Instagram など、ほかのアプリの中で開いたページ** はたいていインストールできません。`browser` を渡すと、先にブラウザーで
  開き直す手順を見せます

```tsx file=src/InstallHint.tsx
import { Button, Dialog, DialogActions, InstallSteps, Notice } from '@soroe/ui/react';

type Props = {
  way: 'prompt' | 'ios' | 'mac' | 'browser';
  onInstall: () => void;
  onLater: () => void;
};

export function InstallHint({ way, onInstall, onLater }: Props) {
  return (
    <>
      <Notice
        title="Use it as an app"
        onClose={onLater}
        actions={
          way === 'prompt' ? (
            <Button onClick={onInstall}>Install</Button>
          ) : (
            <Button opens="install-steps">Show how</Button>
          )
        }
      >
        It opens in a window of its own, also without a connection.
      </Notice>
      {way === 'prompt' ? null : (
        <Dialog id="install-steps" title="Use it as an app">
          <InstallSteps way={way} />
          <DialogActions>
            <Button closes="install-steps">Close</Button>
          </DialogActions>
        </Dialog>
      )}
    </>
  );
}
```

- 最初の注文のあとなど、役に立つ場面で 1 回だけ勧めます。`onLater` で答えを保存し、断った人にはもう勧めません
- すでにアプリとして開いているときは何も出しません。そのときは `matchMedia('(display-mode: standalone)').matches` が true になります
- 方法が分からないブラウザーでは何も出しません。たとえば Android の Firefox は自分のメニューにインストールがあり、ページには知らせません

手順だけを、[`UiProvider`](./languages.md) の言語で出す例です。

```tsx file=src/Steps.tsx live
import { InstallSteps } from '@soroe/ui/react';

export default function Steps() {
  return <InstallSteps way="ios" />;
}
```

自分の言葉やほかの言語で書くときは、プロバイダーの [`words`](./languages.md) に `installSteps` を渡します。手順の中の `{share}` の位置に、
共有ボタンの印が描かれます。

<!-- props: InstallSteps -->

## 新しいバージョン {#a-new-version-has-arrived}

開いているページは読み込んだときのバージョンで動き続けます。インストールしたアプリは何日も開いたままのことがあります。新しいバージョンが
あることを知らせ、切り替える時機は使う人に選んでもらいます。

```tsx file=src/UpdateHint.tsx
import { Button, Notice, NoticeArea } from '@soroe/ui/react';

type Props = { ready: boolean; busy?: boolean; onUpdate: () => void };

export function UpdateHint({ ready, busy = false, onUpdate }: Props) {
  return (
    <NoticeArea>
      {ready ? (
        <Notice
          title="A new version is here"
          actions={
            <Button busy={busy} onClick={onUpdate}>
              Reload
            </Button>
          }
        >
          Save what you are writing first.
        </Notice>
      ) : null}
    </NoticeArea>
  );
}
```

- ページを勝手に読み込み直さないでください。入力の途中で保存していないものが消えます
- `onUpdate` でページを読み込み直します。Service Worker が古いウィンドウが閉じるまで待つ作りなら、先に切り替わるように伝え、
  切り替わるまで `busy` を渡します
- 案内はボタンが押されるまで残ります
- アプリに `Toasts` があれば、`useToast` でも同じことができます: `toast('A new version is here.', { action: { label: 'Reload', onPress: onUpdate } })`

## オフライン {#no-connection}

つながっていない間は、内容の上に知らせを出し続け、ページはそのまま残します。

```tsx file=src/OfflineHint.tsx
import { Notice } from '@soroe/ui/react';

export function OfflineHint({ online }: { online: boolean }) {
  return (
    <div role="status">
      {online ? null : (
        <Notice tone="warning">
          You are offline. What you see may be old, and changes cannot be saved.
        </Notice>
      )}
    </div>
  );
}
```

- `<div role="status">` は、空のときもページに置いたままにします。スクリーンリーダーが読むのは、前から知っている要素の中に現れたものだけです
- 状態は `navigator.onLine` と、window の `online`・`offline` イベントで分かります。`false` は確かです。`true` は何かのネットワークがあることしか
  意味しないので、通信は失敗することがあります
- ページをまったく表示できないときは、`kind="offline"` の [`ErrorPage`](./components/feedback.md#a-page-that-cannot-be-shown) を使います

## 確かめていること {#what-is-checked}

例は、状態を手で切り替えて、Linux の Chrome で試しました。

**まだ確かめていないこと:** 本物の iPhone、iPad、Mac では手順を試していません。手順は 2026 年 12 月の Apple のガイドに合わせています。
ほかのアプリのメニューの名前は Web 上の解説で調べました。名前はアプリによって違い、変わることもあるので、手順にはよくある名前を挙げています。

<!-- translated from: 727e5587f8e2 -->

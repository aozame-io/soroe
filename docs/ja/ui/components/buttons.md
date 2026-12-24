# ボタン（Buttons）

```tsx file=src/Buttons.tsx live
import { SettingsIcon } from '@soroe/icons/react';
import { Button, IconButton, Stack } from '@soroe/ui/react';

export default function Buttons() {
  return (
    <Stack row>
      <Button tone="primary">Save</Button>
      <Button>Cancel</Button>
      <Button tone="danger">Delete…</Button>
      <Button disabled>Publish</Button>
      <Button busy>Sending</Button>
      <IconButton icon={<SettingsIcon />} label="Settings" />
    </Stack>
  );
}
```

- `primary` は、その画面でいちばんしてほしいこと 1 つに使います。2 つあると、どちらも目立ちません
- `danger` は、元に戻せないことに使います。実行する前に [`ConfirmDialog`](./overlays.md#ask-before-you-delete) で確かめてください
- ラベルには何が起きるかを書きます。「OK」ではなく「レポートを削除」です。先にダイアログが開くなら、最後に `…` を付けます
- 押せないボタンでは、押せない理由が伝わりません。押せるままにして、押したあとに足りないものを伝えるほうがよいことも多いです
- `busy` は押したあとに待つ間に使います。フォーカスはボタンに残り、もう一度押しても何も起きません

`Button` は、`type="submit"` を付けない限りフォームを送りません。

<!-- props: Button IconButton -->

## ボタンに見えるリンク {#a-link-that-looks-like-a-button}

`ButtonLink` は別のアドレスに移動します。ふつうのリンクには [`Link`](./navigation.md#links) を使ってください。

```tsx file=src/GetStarted.tsx live
import { ButtonLink } from '@soroe/ui/react';

export default function GetStarted() {
  return (
    <ButtonLink href="https://aozame-io.github.io/soroe/ui/install" target="_blank" tone="primary">
      Get started
    </ButtonLink>
  );
}
```

<!-- props: ButtonLink -->

## オンとオフ {#on-and-off}

`ToggleButton` は押したままになります。ラベルはどちらの状態でも同じにします。読み上げソフトは「太字、オン」のように状態を足して読みます。

```tsx file=src/Format.tsx live
import { Stack, ToggleButton } from '@soroe/ui/react';
import { useState } from 'react';

export default function Format() {
  const [bold, setBold] = useState(true);
  const [italic, setItalic] = useState(false);
  return (
    <Stack row gap="s">
      <ToggleButton pressed={bold} onChange={setBold}>
        Bold
      </ToggleButton>
      <ToggleButton pressed={italic} onChange={setItalic}>
        Italic
      </ToggleButton>
    </Stack>
  );
}
```

設定には [`Switch`](./choosing.md#on-or-off)、いくつかの中から 1 つを選ぶなら
[`SegmentedControl`](./choosing.md#one-of-a-few) を使います。

<!-- props: ToggleButton -->

## コピー {#copy}

`CopyButton` は文字か画像をクリップボードに入れて、コピーできたことを伝えます。ブラウザーがコピーを許すのは `https` と `localhost` のページだけです。ページをほかのサイトに `<iframe>` で埋め込むときは、その `<iframe>` に `allow="clipboard-write"` が要ります。

```tsx file=src/CopyLink.tsx live
import { Code, CopyButton, Stack } from '@soroe/ui/react';

export default function CopyLink() {
  return (
    <Stack row>
      <Code>https://example.com/r/8f2k</Code>
      <CopyButton text="https://example.com/r/8f2k" />
    </Stack>
  );
}
```

画像は `image` に渡します。ファイル、ページから読めるアドレス、ボタンを押したときにファイルを作る関数のどれかです。どのブラウザーでも受け取れる PNG にしてコピーし、長いほうの辺は 4096 ピクセルまでにします。もともと PNG のファイルは、そのままコピーします。

```tsx file=src/CopyChart.tsx
import { CopyButton } from '@soroe/ui/react';

export default function CopyChart() {
  const draw = async () => {
    const answer = await fetch('/charts/sales.png');
    return answer.blob();
  };
  return <CopyButton label="Copy the chart" image={draw} />;
}
```

コピーできなかったときは、理由と次にすることがボタンの横にアラートで出ます。理由の文は `errors` で変えられます。`onError` には、ブラウザーが返したエラーと、次の 3 つの語のどれかが渡ります。

- `denied`: ブラウザーか、`<iframe>` を置いたページが許可しなかった
- `unsupported`: ページが `https` ではないか、ブラウザーが画像をコピーできない
- `failed`: それ以外。画像を読み込めなかったときなど

<!-- props: CopyButton -->

`useCopy` は、何も描かない同じ機能です。行の中のボタンやメニューの項目に使います。`copy` には、文字か `{ text, image }` を渡します。`copy` はボタンを押した中で呼び、コピーできたことは自分で伝えます。`state` は 3 秒の間 `copied` になります。

```tsx file=src/CopyRow.tsx live
import { CopyIcon } from '@soroe/icons/react';
import { IconButton, useCopy } from '@soroe/ui/react';

export default function CopyRow() {
  const { state, error, copy } = useCopy();
  return (
    <p>
      ORDER-1024{' '}
      <IconButton icon={<CopyIcon />} label="Copy the number" onClick={() => copy('ORDER-1024')} />
      <span role="status">{state === 'copied' ? 'Copied' : ''}</span>
      <span role="alert">{error === undefined ? '' : 'Select the number and copy it.'}</span>
    </p>
  );
}
```

## ひとまとまりのボタン {#buttons-that-belong-together}

`ButtonGroup` は戻ると進むのように 1 つのことのためのボタンを 1 つの形につなげます。`label` には、何のボタンかを書きます。いくつかから 1 つを選ぶなら
[`SegmentedControl`](./choosing.md#one-of-a-few) を使います。

```tsx file=src/History.tsx live
import { Button, ButtonGroup } from '@soroe/ui/react';

export default function History() {
  return (
    <ButtonGroup label="History">
      <Button>Undo</Button>
      <Button>Redo</Button>
    </ButtonGroup>
  );
}
```

<!-- props: ButtonGroup -->

<!-- translated from: 5c6ab76fa551 -->

# メニュー、ダイアログ、ポップオーバー（Overlays）

- 操作の一覧: `Menu`
- 先に進む前に、答えたり書いたりしてもらうこと: `Dialog`
- 元に戻せないことの前の確認: `ConfirmDialog`
- 詳しい情報や小さい画面のメニュー: `Drawer`
- ページを操作できるまま、設定や説明を出す: `Popover`
- 部品についての短い補足: `Tooltip`
- リンク先の予告: `HoverCard`
- 行やカードの操作を右クリックで出す: `ContextMenu`

どれも Escape で閉じ、フォーカスは元の場所に戻ります。

## 操作の一覧 {#a-list-of-actions}

```tsx file=src/OrderMenu.tsx live=240
import { LinkIcon, TrashIcon } from '@soroe/icons/react';
import { Menu, MenuItem, MenuSeparator } from '@soroe/ui/react';
import { useState } from 'react';

export default function OrderMenu() {
  const [starred, setStarred] = useState(false);
  return (
    <Menu label="Actions">
      <MenuItem title="Copy the link" icon={<LinkIcon />} onClick={() => {}} />
      <MenuItem title="Starred" checked={starred} onClick={() => setStarred(!starred)} />
      <MenuSeparator />
      <MenuItem title="Delete…" icon={<TrashIcon />} onClick={() => {}} />
    </Menu>
  );
}
```

`icon` を渡すと、ボタンにはアイコンが出て、ラベルはボタンの名前になります（例: `icon={<EllipsisIcon />}`）。一覧の中に置くときは、何のメニューかを
ラベルに書いてください（例: `label={'Actions for ' + name}`）。

`checked` のある項目はオンとオフを切り替え、メニューは開いたままです。値を選ぶなら [`Select`](./choosing.md) を使ってください。

<!-- props: Menu MenuItem -->

## 同じ操作を右クリックで {#the-same-actions-on-a-right-click}

`ContextMenu` は、コンテキストメニューを求めた場所に `MenuItem` の一覧を開きます。右クリック、長押し、Shift+F10、メニューキーで開きます。

```tsx file=src/FileCard.tsx live=200
import { CopyIcon, PencilIcon } from '@soroe/icons/react';
import { Card, ContextMenu, MenuItem } from '@soroe/ui/react';
import { useState } from 'react';

export default function FileCard() {
  const [last, setLast] = useState('nothing yet');
  return (
    <ContextMenu
      label="Actions for report.pdf"
      menu={
        <>
          <MenuItem title="Duplicate" icon={<CopyIcon />} onClick={() => setLast('Duplicate')} />
          <MenuItem title="Rename" icon={<PencilIcon />} onClick={() => setLast('Rename')} />
        </>
      }
    >
      <Card title="report.pdf">Right-click here. Last action: {last}</Card>
    </ContextMenu>
  );
}
```

そこに操作があると思わない人もいます。タッチの画面には、そのための長押しが無いこともあります。同じ操作を見える所にも置いてください。たとえば行の `Menu` に置きます。

<!-- props: ContextMenu -->

## ダイアログ {#a-dialog}

ダイアログに `id` を付けます。同じ `opens` のボタンが開き、同じ `closes` のボタンが閉じます。状態を持つ必要はありません。

```tsx file=src/Rename.tsx live=320
import { Button, Dialog, DialogActions, FormField, TextField } from '@soroe/ui/react';
import { useState } from 'react';

export default function Rename() {
  const [name, setName] = useState('Report');
  return (
    <>
      <Button opens="rename">Rename “{name}”…</Button>
      <Dialog id="rename" title="Rename the file">
        <form
          method="dialog"
          onSubmit={(event) => setName(String(new FormData(event.currentTarget).get('name')))}
        >
          <FormField label="Name">
            {(control) => <TextField {...control} name="name" defaultValue={name} />}
          </FormField>
          <DialogActions>
            <Button closes="rename">Cancel</Button>
            <Button type="submit" tone="primary">
              Rename
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </>
  );
}
```

- `method="dialog"` のフォームは、送るとダイアログを閉じます
- `id` はページ全体で 1 つだけです。2 つのダイアログで同じ `id` は使えません
- メニューの項目を押したあとのように、コードから開くときは、次の例のように、要素を取ってブラウザーのメソッドを呼びます
- 先に進むボタンは、`DialogActions` の最後に置きます

<!-- props: Dialog -->

## 消す前に確かめる {#ask-before-you-delete}

`ConfirmDialog` は、何もしないほうのボタンにフォーカスがある状態で開きます。

```tsx file=src/DeleteFile.tsx live=260
import { TrashIcon } from '@soroe/icons/react';
import { ConfirmDialog, Menu, MenuItem, Notice, Stack } from '@soroe/ui/react';
import { useState } from 'react';

export default function DeleteFile() {
  const [deleted, setDeleted] = useState(false);
  return (
    <Stack>
      <Menu label="Report.pdf">
        <MenuItem title="Delete…" icon={<TrashIcon />} opens="delete-file" />
      </Menu>
      {deleted ? <Notice>Report.pdf is deleted.</Notice> : null}
      <ConfirmDialog
        id="delete-file"
        title="Delete “Report.pdf”?"
        description="It is gone for everyone, and cannot be brought back."
        confirmLabel="Delete"
        cancelLabel="Keep it"
        onConfirm={() => setDeleted(true)}
      />
    </Stack>
  );
}
```

元に戻せることなら、確認しないでください。実行してから、[`Toast`](./feedback.md#a-message-that-goes-away) で「元に戻す」を出します。

`action` を渡すと、`onConfirm` の代わりにフォームを送ります。JavaScript を読み込む前でも動きます。React なら、`action` にサーバーアクションも渡せます。

```tsx nocheck
<ConfirmDialog
  id="delete-file"
  title="Delete “Report.pdf”?"
  confirmLabel="Delete"
  action="/files/delete"
>
  <input type="hidden" name="id" value="42" />
</ConfirmDialog>
```

サーバーの返事を待つときは `busy` を渡します。待っていない間も `false` を渡しておくと、ボタンを押してもダイアログは閉じません。`busy` が `true` の間は
中のものを何も押せず、Escape も働きません。終わるとダイアログは自分で閉じます。`error` があるときは開いたまま、その文を出します。`busy` を `false` に
するのと `error` を渡すのは、同じ更新で行ってください。

```tsx file=src/DeleteReport.tsx live=260
import { Button, ConfirmDialog } from '@soroe/ui/react';
import { useState } from 'react';

export default function DeleteReport() {
  const [state, setState] = useState<'ready' | 'deleting' | 'failed'>('ready');
  const remove = () => {
    setState('deleting');
    setTimeout(() => setState('failed'), 1500);
  };
  return (
    <>
      <Button opens="delete-report">Delete…</Button>
      <ConfirmDialog
        id="delete-report"
        title="Delete “Report.pdf”?"
        description="It is gone for everyone, and cannot be brought back."
        confirmLabel="Delete"
        onConfirm={remove}
        busy={state === 'deleting'}
        error={state === 'failed' ? 'It could not be deleted. Try again.' : undefined}
      />
    </>
  );
}
```

<!-- props: ConfirmDialog -->

## 画面の端に出す {#at-the-side}

`Drawer` は、ウィンドウの端に出る `Dialog` です。

```tsx file=src/OrderDetails.tsx live=320
import { Button, DataList, Drawer } from '@soroe/ui/react';

export default function OrderDetails() {
  return (
    <>
      <Button opens="order">Show the order</Button>
      <Drawer id="order" title="Order 1042">
        <DataList
          items={[
            { name: 'Customer', value: 'Aoi Tanaka' },
            { name: 'Total', value: '$48.00' },
          ]}
        />
      </Drawer>
    </>
  );
}
```

中のリンクで移動すると閉じるので、アプリのメニューを入れられます。[`AppLayout`](./layout.md#the-page-around-an-app) にははじめから入っています。

`side="bottom"` にすると、スマホのアプリのように下から出るシートになります。[スマホとタブレット](../phones.md#a-sheet-from-the-bottom)で説明します。

<!-- props: Drawer -->

## 小さい面 {#a-small-panel}

```tsx file=src/ViewSettings.tsx live=220
import { Popover, Stack, Switch } from '@soroe/ui/react';

export default function ViewSettings() {
  return (
    <Popover label="View" title="View settings">
      <Stack>
        <Switch defaultChecked>Show pictures</Switch>
        <Switch>Show prices without tax</Switch>
      </Stack>
    </Popover>
  );
}
```

<!-- props: Popover -->

## 短い補足 {#a-few-words-more}

```tsx file=src/PublishHint.tsx live=140
import { Button, Tooltip } from '@soroe/ui/react';

export default function PublishHint() {
  return (
    <Tooltip text="Everyone with the link can see it">
      {(control) => <Button {...control}>Publish</Button>}
    </Tooltip>
  );
}
```

タッチ画面では出ないことがあるので、知らないと困ることは書かないでください。`IconButton` は、`label` がそのままツールチップになります。

<!-- props: Tooltip -->

## リンクの下のカード {#a-card-below-a-link}

`HoverCard` は、ポインターかキーボードのフォーカスがリンクにある間、カードを出します。どんな人か、何のページかを書きます。

```tsx file=src/OwnerLink.tsx live=160
import { Avatar, HoverCard, Link, Stack } from '@soroe/ui/react';

export default function OwnerLink() {
  return (
    <HoverCard
      card={
        <Stack row gap="m">
          <Avatar name="Ada Lovelace" />
          <span>
            <strong>Ada Lovelace</strong>
            <br />
            Design, Tokyo
          </span>
        </Stack>
      }
    >
      <Link href="#ada">Ada</Link>
    </HoverCard>
  );
}
```

タッチの画面には出ません。読み上げソフトはそのままリンクへ進みます。そのため、カードの中身はどれもリンク先のページにも置き、押すものは入れないでください。押すものを入れたいときは [`Popover`](#a-small-panel) を使ってください。

<!-- props: HoverCard -->

## すべての操作を名前で探す {#all-actions-by-name}

`CommandPalette` では、名前を打って操作を探します。ボタンと、アプリのショートカットで開けるようにします。

```tsx file=src/Commands.tsx live=420
import { MoonIcon, PlusIcon, SearchIcon } from '@soroe/icons/react';
import { Button, CommandPalette, Kbd, type Command } from '@soroe/ui/react';
import { useEffect, useState } from 'react';

const ID = 'commands';

export default function Commands() {
  const [last, setLast] = useState('nothing yet');
  const run = (title: string) => () => setLast(title);
  const commands: Command[] = [
    { id: 'new', title: 'New order', icon: <PlusIcon />, keys: 'N', onRun: run('New order') },
    { id: 'find', title: 'Find a customer', icon: <SearchIcon />, onRun: run('Find a customer') },
    { id: 'dark', title: 'Dark theme', icon: <MoonIcon />, onRun: run('Dark theme') },
  ];

  useEffect(() => {
    const open = (event: KeyboardEvent) => {
      if (event.key !== 'k' || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      const dialog = document.querySelector(`#${ID}`);
      if (dialog instanceof HTMLDialogElement && !dialog.open) dialog.showModal();
    };
    addEventListener('keydown', open);
    return () => removeEventListener('keydown', open);
  }, []);

  return (
    <>
      <Button opens={ID}>
        Commands <Kbd>Ctrl K</Kbd>
      </Button>
      <p>Last: {last}</p>
      <CommandPalette id={ID} title="Commands" searchLabel="Find a command" commands={commands} />
    </>
  );
}
```

`keys` はショートカットを見せるだけなので、キーはアプリで受け取ってください。ここにある操作は、ほかの方法でもできるようにしてください。

<!-- props: CommandPalette Command -->

<!-- translated from: cd49a2f797ad -->

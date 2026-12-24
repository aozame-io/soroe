# 菜单、对话框和弹出框（Overlays）

- 操作列表：`Menu`
- 继续之前用户必须回答或填写的内容：`Dialog`
- 无法撤销的操作之前的确认：`ConfirmDialog`
- 详细信息，或小屏幕上的菜单：`Drawer`
- 一些设置或说明，同时仍可操作页面：`Popover`
- 关于控件的几个字：`Tooltip`
- 链接所指内容的预览：`HoverCard`
- 右键点击时显示某一行或某张卡片的操作：`ContextMenu`

按 Escape 可以关闭所有这些，焦点会回到原来的位置。

## 操作列表 {#a-list-of-actions}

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

传入 `icon` 时，按钮显示图标，标签成为它的名称：`icon={<EllipsisIcon />}`。在列表中，请写明菜单针对的是什么：`label={'Actions for ' + name}`。

带有 `checked` 的项目用于开关，并让菜单保持打开。要选择一个值，请使用 [`Select`](./choosing.md)。

<!-- props: Menu MenuItem -->

## 右键点击时的同样操作 {#the-same-actions-on-a-right-click}

`ContextMenu` 在请求上下文菜单的位置打开一个 `MenuItem` 列表：右键点击、长按、Shift+F10 或菜单键。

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

不是每个人都会去那里找操作，触摸屏也可能没有对应的长按。请把同样的操作也放在看得见的地方，例如这一行的 `Menu` 里。

<!-- props: ContextMenu -->

## 对话框 {#a-dialog}

给对话框一个 `id`。`opens` 与之相同的按钮打开它，`closes` 与之相同的按钮关闭它。不需要保存状态：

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

- 带有 `method="dialog"` 的表单在发送时会关闭对话框
- `id` 在整个页面中必须唯一，两个对话框不能共用
- 要从代码中打开，例如在点击菜单项之后，请取得元素并调用浏览器自己的方法。请看下一个示例
- 继续操作的按钮放在 `DialogActions` 的最后

<!-- props: Dialog -->

## 删除之前先询问 {#ask-before-you-delete}

`ConfirmDialog` 打开时，焦点在什么都不做的按钮上。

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

如果可以撤销，就不要询问。直接执行，并在 [`Toast`](./feedback.md#a-message-that-goes-away) 中提供“撤销”。

传入 `action` 时，对话框会改为发送表单，在 JavaScript 加载之前也能使用。在 React 中，`action` 可以是服务器操作：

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

需要等待服务器的回应时，请传入 `busy`。不在等待时也要传入 `false`，这样按下按钮后对话框不会关闭。`busy` 为 `true` 期间，里面的内容都不能按，Escape 也不起作用。
结束后对话框会自行关闭；如果有 `error`，则保持打开并显示这句话。请在同一次更新中把 `busy` 设为 `false` 并传入 `error`。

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

## 在侧边 {#at-the-side}

`Drawer` 是位于窗口边缘的 `Dialog`。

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

点击其中的链接后它会关闭，所以可以放应用的页面列表。[`AppLayout`](./layout.md#the-page-around-an-app) 已经替你做好了。

设置 `side="bottom"` 后，它会像手机应用那样从底部出现，见[手机和平板](../phones.md#a-sheet-from-the-bottom)。

<!-- props: Drawer -->

## 小面板 {#a-small-panel}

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

## 补充几个字 {#a-few-words-more}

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

触摸屏上可能不显示，所以不要放必不可少的内容。`IconButton` 会自动把 `label` 显示为工具提示。

<!-- props: Tooltip -->

## 链接下方的卡片 {#a-card-below-a-link}

指针或键盘焦点位于链接上时，`HoverCard` 会显示一张卡片：这个人是谁，这个页面讲什么。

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

触摸屏不会显示它，屏幕阅读器会直接进入链接。所以卡片里的内容在链接指向的页面上也都要有，并且不要放可点击的东西。需要可点击的内容时，请使用 [`Popover`](#a-small-panel)。

<!-- props: HoverCard -->

## 按名称查找所有操作 {#all-actions-by-name}

`CommandPalette` 通过输入查找操作。请用按钮和应用的快捷键打开它：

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

`keys` 只是显示快捷键，监听按键由你的应用负责。这里的所有操作也应该能通过其他方式完成。

<!-- props: CommandPalette Command -->

<!-- translated from: cd49a2f797ad -->

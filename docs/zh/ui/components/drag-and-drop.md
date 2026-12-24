# 拖放

`DragArea` 让你自己的元素可以移动：行、卡片、树中的页面、图片、画布上的图形。给里面的元素加上标记，它就会告诉你什么移到了哪里。它自己不会改动你的数据和元素。

普通列表可以用 `SortableList`，分列的卡片可以用 `Board`，见[数据](./data.md#an-order-of-the-users-own)。来自设备的文件用 [`DropZone`](./files.md) 接收。

## 列表 {#a-list}

```tsx file=src/Songs.tsx live
import { DragArea, DragHandle, dragItem, dragList, moveItems } from '@soroe/ui/react';
import { useState } from 'react';

export default function Songs() {
  const [songs, setSongs] = useState([
    { id: 'a', title: 'Morning' },
    { id: 'b', title: 'Rain' },
    { id: 'c', title: 'Harbor' },
  ]);
  return (
    <DragArea onMove={(move) => setSongs(moveItems(songs, move))}>
      <ul {...dragList('songs', 'Songs')}>
        {songs.map(({ id, title }) => (
          <li key={id} {...dragItem(id)}>
            <DragHandle title={title} /> {title}
          </li>
        ))}
      </ul>
    </DragArea>
  );
}
```

用法就是这些，后面更大的例子也一样：

1. 给元素加标记。`dragList(id, label)` 用在放项目的元素上，`dragItem(id)` 用在每个项目上，`dropPlace(id, label)` 用在没有顺序、只接收项目的地方。它们都是返回属性的普通函数，可以用在任何元素上。`label` 供屏幕阅读器和手柄的菜单使用
2. 在项目里放一个 `DragHandle`（手柄）。不放的话，拖动整个项目
3. 在 `onMove` 和 `onDrop` 中修改你的数据。`moveItems`、`moveBetween` 和 `moveInTree` 分别处理一个列表、多个列表和树，其中的项目要有 `id`

项目是上下排列、左右排列还是网格，从你的 CSS 中读取。

<!-- props: DragArea -->

## 多个列表 {#several-lists}

`moveBetween` 接收以 id 为键的多个列表。项目可以移到同一个 `DragArea` 里的任何其他列表，空列表也可以。

```tsx file=src/Seats.tsx live=280
import { DragArea, DragHandle, dragItem, dragList, moveBetween } from '@soroe/ui/react';
import { useState } from 'react';

export default function Seats() {
  const [teams, setTeams] = useState({
    red: [
      { id: 'ada', title: 'Ada' },
      { id: 'kim', title: 'Kim' },
    ],
    blue: [{ id: 'noor', title: 'Noor' }],
  });
  return (
    <DragArea onMove={(move) => setTeams(moveBetween(teams, move))}>
      {(['red', 'blue'] as const).map((team) => (
        <section key={team}>
          <h3>{team}</h3>
          <ul {...dragList(team, team)} style={{ minHeight: '2rem' }}>
            {teams[team].map(({ id, title }) => (
              <li key={id} {...dragItem(id)}>
                <DragHandle title={title} /> {title}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </DragArea>
  );
}
```

- 空列表需要有高度，否则没有办法放到它上面
- 如果列表本身也能移动，它们就是另一个列表的项目。给外层的列表加上 `group`，只有同一组的项目才能进来：`dragList('board', 'Board', { group: 'columns' })`。`move.to.list` 说明移动的是哪一种

## 文件夹、回收站和其他位置 {#folders-bins-and-other-places}

`dropPlace` 接收项目，不管顺序。放下时会调用 `onDrop`。

```tsx file=src/Inbox.tsx live
import { DragArea, dragItem, dragList, dropPlace, moveItems } from '@soroe/ui/react';
import { useState } from 'react';

export default function Inbox() {
  const [mails, setMails] = useState([
    { id: 'a', title: 'Invoice', pinned: true },
    { id: 'b', title: 'Newsletter', pinned: false },
    { id: 'c', title: 'Lunch?', pinned: false },
  ]);
  return (
    <DragArea
      onMove={(move) => setMails(moveItems(mails, move))}
      onDrop={({ ids }) => setMails(mails.filter(({ id }) => !ids.includes(id)))}
      canDrop={(ids, to) => to !== 'bin' || !mails.some((m) => m.pinned && ids.includes(m.id))}
    >
      <ul {...dragList('mails', 'Mails')}>
        {mails.map(({ id, title, pinned }) => (
          <li key={id} tabIndex={0} {...dragItem(id, { title })}>
            {title} {pinned ? '(pinned)' : ''}
          </li>
        ))}
      </ul>
      <p {...dropPlace('bin', 'Bin')}>Bin</p>
    </DragArea>
  );
}
```

- `canDrop` 可以拒绝某个列表或位置。拖到它上面时，拖动的东西会变淡，松开后飞回原处；手柄的菜单里也不会出现它
- `dragItem(id, { locked: true })` 让一个项目留在原处。其他项目仍然可以越过它
- 一个元素可以同时是项目和位置，例如文件中间的文件夹：放在它中间就进入里面，放在靠近边缘的地方就排在它前面或后面
- 不在任何列表里的项目是模板：它留在原处，`move.from` 是 `undefined`。请在 `move.to` 的位置添加一个新的
- `onDrop` 还会得到 `at`，即项目左上角在这个位置中的坐标，以像素为单位。在画布上，这就是新的 `x` 和 `y`。要对齐网格，就在这里取整，最好用 10 像素的网格，与方向键每次移动的距离相同。从菜单移动时是 `0, 0`

## 树 {#a-tree}

列表放在项目里面。给项目里的列表加上这个项目的 id，其余的由 `moveInTree` 处理。任何项目都不能移到自己里面。

```tsx file=src/Pages.tsx live
import { DragArea, DragHandle, dragItem, dragList, moveInTree } from '@soroe/ui/react';
import { useState } from 'react';

type Page = { id: string; title: string; children: Page[] };

function Branch({ id, label, pages }: { id: string; label: string; pages: Page[] }) {
  return (
    <ul {...dragList(id, label)} style={{ minHeight: '0.5rem' }}>
      {pages.map((page) => (
        <li key={page.id} {...dragItem(page.id)}>
          <DragHandle title={page.title} /> {page.title}
          <Branch id={page.id} label={page.title} pages={page.children} />
        </li>
      ))}
    </ul>
  );
}

export default function Pages() {
  const [pages, setPages] = useState<Page[]>([
    { id: 'travel', title: 'Travel', children: [{ id: 'kyoto', title: 'Kyoto', children: [] }] },
    { id: 'recipes', title: 'Recipes', children: [] },
  ]);
  return (
    <DragArea onMove={(move) => setPages(moveInTree(pages, move))}>
      <Branch id="top" label="Pages" pages={pages} />
    </DragArea>
  );
}
```

在页面的标题上加 `dropPlace`，它就也能接收放在上面的东西：`moveInTree(pages, drop)` 把它放在里面的最后。

## 一次移动多个 {#several-at-once}

把选中项目的 id 传给 `selected`。拖动其中一个，全部会一起移动，`ids` 中的顺序就是它们在页面上的顺序。`DragArea` 不负责选择，请按你的应用用点击或复选框来实现。

## 不用拖动 {#without-dragging}

能拖动的东西都可以用其他方式移动，不需要再写代码：

- **键盘**：焦点在手柄上时，方向键移动项目，`Home` 和 `End` 移到两端，与排列方向垂直的方向键移到旁边的列表。在画布上每次移动 10 像素，按住 `Shift` 时每次 1 像素。按 `Escape` 结束拖动
- **菜单**：按下手柄会打开菜单，列出项目可以去的所有位置。这是为既不能拖动也不能用键盘的人准备的，也是 WCAG 2.2 的要求（[2.5.7](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html)）
- **触摸**：手柄可以立即拖动。没有手柄的项目要用手指按住一会儿才会被拿起，所以滑动时仍然是滚动
- **屏幕阅读器**会用 [`UiProvider`](../languages.md) 的语言读出项目移到了哪里：`Rain, 1 of 3`

没有手柄的项目没有菜单。请让它能获得焦点（`tabIndex={0}` 或 `button`），以便使用键盘，并在旁边提供另一种方式：你自己的菜单或按钮。

<!-- props: DragHandle -->

## 外观 {#how-it-looks}

项目跟随指针，其他项目为它让出位置。在表格中，以及使用 `look="line"` 时，松开之前什么都不移动，只用一条线显示它会去哪里：对于长文本，这样更平稳。对于要求减少动画的人，东西会立即出现在新的位置。

靠近可滚动区域或页面的边缘时，会自动滚动。

## 保存 {#saving}

在 `onMove` 中立即修改数据，然后再发送。如果服务器拒绝，就恢复原来的数据，项目会滑回去。

```ts nocheck
const before = songs;
setSongs(moveItems(songs, move));
save(move).catch(() => setSongs(before));
```

如果 `onMove` 什么都不改，就表示拒绝这次移动。项目会飞回原处。

## 测试 {#testing}

键盘的作用和指针一样，不需要坐标，调用的也是同一个 `onMove`。使用 Testing Library 时：

```ts nocheck
screen.getByLabelText('Move Rain', { selector: 'summary' }).focus();
await userEvent.keyboard('{ArrowUp}');
```

## 不用框架 {#without-a-framework}

`@soroe/ui/drag` 的功能相同，但没有组件、样式和框架。对外层的元素调用 `dragArea`，并在 `onMove` 中重新绘制你的数据。

```ts nocheck
import { dragArea } from '@soroe/ui/drag';

const area = dragArea(list, () => ({
  onMove: ({ ids, to }) => console.log(ids, 'to', to.index),
}));
area.move('b', 'first'); // for buttons of your own
area.stop();
```

它也适用于服务器绘制的元素：标记就是属性（`data-drag-list`、`data-drag-item`、`data-drag-handle`、`data-drop-place`），由 `dragList` 等函数写出。拖动时还会有更多属性可以用来设置样式：`[data-drag-preview]` 跟随指针，`[data-drag-room]` 是让出的位置，`[data-dragging]` 是项目本身，`[data-drag-over]` 是下面的位置，`[data-drag-line]` 是带线的项目（`top`、`bottom`、`start` 或 `end`）。

## 它不做的事 {#what-it-does-not-do}

- 没有绘制的行（例如 `VirtualList` 中的行）不能越过。已绘制的 10,000 行没有问题
- 不能在两个窗口之间移动，也不能移到其他应用。来自设备的文件请用 [`DropZone`](./files.md)
- 拖动时不能限制在一个方向上，也不能对齐网格

<!-- translated from: 86686d0ddc17 -->

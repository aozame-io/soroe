# ドラッグ&ドロップ

`DragArea` を使うと、行、カード、ツリーのページ、画像、キャンバスの図形など、自分で作った要素をドラッグで動かせます。動かせる要素に印を付けておくと、何がどこへ動いたかが伝えられます。データや要素を `DragArea` が書き換えることはありません。

ふつうの一覧には `SortableList`、列に分けたカードには `Board` があります。[データ](./data.md#an-order-of-the-users-own)を見てください。端末からのファイルは [`DropZone`](./files.md) で受け取ります。

## 一覧 {#a-list}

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

使い方はこれだけです。このあとの大きな例も同じ手順で作ります。

1. 要素に印を付けます。`dragList(id, label)` は項目を並べる要素に、`dragItem(id)` は各項目に、`dropPlace(id, label)` は順番のない置き場所に付けます。どれも属性を返すふつうの関数なので、どの要素にも付けられます。`label` は読み上げソフトと、持ち手のメニューが使います
2. 項目に `DragHandle`（持ち手）を入れます。入れなければ、項目全体をドラッグできます
3. `onMove` と `onDrop` で自分のデータを変えます。1 つの一覧には `moveItems`、複数の一覧には `moveBetween`、ツリーには `moveInTree` が使えます。項目には `id` が必要です

項目が縦に並ぶか、横に並ぶか、格子になるかは、CSS から読み取ります。

<!-- props: DragArea -->

## 複数の一覧 {#several-lists}

`moveBetween` には、一覧を id ごとに渡します。項目は、同じ `DragArea` にあるほかの一覧へ動かせます。空の一覧にも入れられます。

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

- 空の一覧には高さが必要です。高さがないと、その上に落とせません
- 一覧そのものも動かすときは、一覧を、外側にあるもう 1 つの一覧の項目にします。外側の一覧に `dragList('board', 'Board', { group: 'columns' })` のように `group` を付けると、同じ `group` の項目だけが入ります。どちらが動いたかは `move.to.list` で分かります

## フォルダ、ゴミ箱などの置き場所 {#folders-bins-and-other-places}

`dropPlace` は、順番を問わずに項目を受け取ります。落とされると `onDrop` が呼ばれます。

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

- `canDrop` で、一覧や置き場所ごとに受け取りを断れます。断る場所の上では、ドラッグしているものが薄くなり、離すと元の場所へ戻ります。持ち手のメニューにも、その場所は出ません
- `dragItem(id, { locked: true })` を付けた項目は動かせません。ほかの項目は、その前後へ動かせます
- ファイルに混ざって並ぶフォルダのように、1 つの要素を項目と置き場所の両方にできます。真ん中に落とすとその中へ入り、端の近くに落とすとその前か後ろに並びます
- どの一覧にも入っていない項目は、ひな型として働きます。ひな型は元の場所に残り、`move.from` は `undefined` になります。`move.to` の場所に新しいものを足してください
- `onDrop` は `at` も受け取ります。項目の左上の角が置き場所のどこにあるかを、ピクセルで表した値です。キャンバスでは、これが新しい `x` と `y` になります。格子に合わせるときは、ここで丸めます。矢印キーが動かす幅と同じ 10 ピクセルの格子が合います。メニューから動かしたときは `0, 0` です

## ツリー {#a-tree}

ツリーでは、項目の中に一覧を入れます。中の一覧にその項目の id を付けると、あとは `moveInTree` がデータを作ります。項目を自分自身の中へ入れることはできません。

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

ページの題名に `dropPlace` を付けると、その上に落としたものも受け取れます。`moveInTree(pages, drop)` は、落としたものをそのページの中の最後に入れます。

## まとめて動かす {#several-at-once}

選んである項目の id を `selected` に渡します。そのうちの 1 つをドラッグすると、全部が一緒に動きます。`ids` には、ページに並んでいる順で入ります。項目を選ぶ機能は `DragArea` にはありません。押して選ぶ、チェックボックスで選ぶなど、アプリに合う方法で作ってください。

## ドラッグを使わない操作 {#without-dragging}

ドラッグで動かせるものは、ほかの方法でも動かせます。コードを足す必要はありません。

- **キー**: 持ち手にフォーカスがあるとき、矢印キーで項目が動きます。`Home` と `End` で端へ、並びと直角の向きの矢印キーで隣の一覧へ動きます。キャンバスでは 10 ピクセルずつ、`Shift` を押しながらだと 1 ピクセルずつ動きます。ドラッグは `Escape` でやめられます
- **メニュー**: 持ち手を押すと、その項目を動かせる場所が並んだメニューが開きます。ドラッグもキー操作もできない人のためのもので、WCAG 2.2 が求めています（[2.5.7](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html)）
- **タッチ**: 持ち手は、触れるとすぐにドラッグできます。持ち手のない項目は、指をしばらく置くと持ち上がります。指を滑らせたときは、ふだんどおりスクロールします
- **読み上げソフト**は、項目が動いた先を[`UiProvider`](../languages.md)の言語で読み上げます。例は `Rain, 1 of 3` です

持ち手のない項目にはメニューがありません。`tabIndex={0}` を付けるか `button` にして、キーで動かせるようにしてください。そのうえで、自分で作ったメニューやボタンなど、別の方法も用意してください。

<!-- props: DragHandle -->

## 見た目 {#how-it-looks}

項目はポインターに付いて動き、ほかの項目は場所を空けます。表と、`look="line"` を付けたときは、離すまで何も動かず、入る場所に線が出ます。長い文章が並ぶ画面では、このほうが落ち着いて見えます。動きを減らす設定にしている人には、途中の動きを見せず、すぐに新しい場所へ移します。

スクロールする要素やページの端に近づくと、自動でスクロールします。

## 保存 {#saving}

`onMove` ですぐにデータを変え、そのあとでサーバーへ送ります。サーバーが断ったら、前のデータに戻します。項目は元の場所へ滑って戻ります。

```ts nocheck
const before = songs;
setSongs(moveItems(songs, move));
save(move).catch(() => setSongs(before));
```

`onMove` で何も変えなければ、動かすのを断ったことになります。項目は元の場所へ戻ります。

## テスト {#testing}

キーで動かしても、ポインターと同じ `onMove` が呼ばれます。座標も要りません。Testing Library では次のように書きます。

```ts nocheck
screen.getByLabelText('Move Rain', { selector: 'summary' }).focus();
await userEvent.keyboard('{ArrowUp}');
```

## フレームワークなしで使う {#without-a-framework}

`@soroe/ui/drag` には同じ機能が入っています。部品もスタイルもなく、フレームワークも要りません。外側の要素に `dragArea` を呼び、`onMove` でデータを描き直します。

```ts nocheck
import { dragArea } from '@soroe/ui/drag';

const area = dragArea(list, () => ({
  onMove: ({ ids, to }) => console.log(ids, 'to', to.index),
}));
area.move('b', 'first'); // for buttons of your own
area.stop();
```

サーバーが描いた要素でも動きます。印は `data-drag-list`、`data-drag-item`、`data-drag-handle`、`data-drop-place` という属性で、`dragList` などの関数が書き出します。ドラッグしているあいだは、見た目を付けるための属性が増えます。`[data-drag-preview]` はポインターに付いて動くもの、`[data-drag-room]` は空けてある場所、`[data-dragging]` は動かしている項目そのもの、`[data-drag-over]` は下にある置き場所、`[data-drag-line]` は線の出ている項目です。線の位置は `top`、`bottom`、`start`、`end` のどれかです。

## できないこと {#what-it-does-not-do}

- `VirtualList` のように描かれていない行がある一覧では、描かれていない行を越えて動かせません。描いてある行なら、10,000 行でも問題なく動きます
- 別のウィンドウや、ほかのアプリとのあいだでは動かせません。端末からのファイルは [`DropZone`](./files.md) で受け取ります
- ドラッグしているあいだ、動きを縦か横だけに絞ることや、格子に合わせることはできません

<!-- translated from: 86686d0ddc17 -->

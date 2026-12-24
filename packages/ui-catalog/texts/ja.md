## components-barcode

値をバーコードにします。商品、荷物、会員証、棚の番号などを、スキャナーで読むときに使います。

- 種類（`kind`）は、読み取る相手に合わせて選ぶ。名前はブラウザーの `BarcodeDetector` と同じ
- 商品のコードの最後の数字は、省けば計算し、書いてあれば合っているか確かめる
- ダークテーマでも白地に黒で描く。スキャナーに要るまわりの余白も入っている
- `barcodeSvg` と `codeImage` で、同じコードをファイルにできる

## components-barcode--kinds

商品には `ean_13`、`ean_8`、`upc_a`、段ボール箱には `itf`、宅配便の伝票と図書館には `codabar` を使う。`code_128` には ASCII の文字なら何でも入る。

## components-barcode--small

下の文字を出さず、低く、細いバーで描く。番号がもう近くに出ている所に使う。

## components-barcode--wrong-number

数字を打ち間違えて、最後の数字が合わないとき。コードの代わりに理由が出る。

## components-calculator

机の上の電卓と同じ使い方の電卓です。四則演算、パーセント、正負の入れ替えができます。

- 計算は次のキーを押したときに左から順にする。`2 + 3 × 4 =` は机の上の電卓と同じ 20 になる
- 小数は 10 進のまま計算するので `0.1 + 0.2` は `0.3` になる。結果は 12 桁まで出る
- 0 で割ったときと桁が多すぎて出せないときは、数の代わりにメッセージが出る。`C` で消す
- キーボードで打てる。数字、`+ - * /`、Enter か `=`、Backspace、`%`、消すときの Escape か Delete が使える
- 小数点、桁区切り、マイナスの記号は言語に合わせる
- 文字列を式として評価することはしない

## components-calculator--division-by-zero

数にならないときは、その理由が数の代わりに出ます。ここから先に進めるのは `C` だけです。

## components-calculator--for-a-field

金額の入力欄の横に置く例です。電卓は入力欄の数を入れて開き、`onUse` で結果を入力欄に戻します。

## components-calculator--in-german

小数点、桁区切り、マイナスの記号を言語に合わせます。ここではドイツ語です。

## components-conversationlist

メッセージアプリの会話の一覧です。1 行に、最後のメッセージか、入力中の表示か、書きかけの下書きと、未読の数が出ます。

- 並び順はアプリが決める。ピン留めした会話を先に、その次に新しい順で渡す
- 行はボタンで、`href` を渡すとリンクになる。アイコンと丸の意味は、読み上げソフトには言葉で伝わる
- 会話に対する操作は、`Menu` にして `actions` に入れる
- `loading` と `error` の表示は、会話の代わりに出る。すでに会話があれば、その下に出る

## components-conversationlist--actions

どの行にも、最後に `Menu` が付く。

## components-conversationlist--nothing

最初の会話を始める前や、検索で見つからなかったとき。

## components-conversationlist--loading

会話を取ってきている間です。

## components-conversationlist--failure

すでにある会話は残ります。`onRetry` を渡すと、やり直すボタンが出ます。

## components-datatable--load-more-button

行を少しずつ読み込む表です。ここではボタンで読み込みます。こういう表の並べ替えと絞り込みは、サーバーでします。

## components-eventtimeline

多くの出来事を、1 時間か 1 日を 1 行にして並べます。

- 行の中の出来事は、横に並ぶ点になる。行を押すと開いて、言葉で出る
- 色と形と大きさは目で見るためのもの。同じことを `kinds` の名前と `title` の言葉でも伝える
- 障害のようにしばらく続いたことは、行の横の帯になる
- 何も起きなかった時間や日は、1 行にまとまる
- 数が少なく、文をいつも見せておきたいときは `Timeline`

## components-eventtimeline--days

1 行が 1 日です。出来事がとても多い日は、大きいものから 60 個の点を描き、残りの数を書きます。

## components-eventtimeline--half-a-year

半年分の日々です。見えていない行は、そこまで送るまで配置を計算しません。

## components-eventtimeline--still-going-on

`from` と `to` を渡すと、両端の静かな時間も出ます。終わりの無い期間は、まだ続いています。

## components-filebrowser

ストレージのファイルとフォルダを、行かタイルで並べる部品です。

- 押すとファイルが選ばれる。Shift と、Ctrl か Cmd で複数を選べる。名前を押す、ダブルクリック、Enter、タップで開く
- どの操作もキーボードでできる。矢印、Space、F2、Delete、Ctrl+A と、名前の最初の文字
- `onMove` を渡すとフォルダへドラッグでき、`onFiles` を渡すとパソコンからファイルを落とせる。ドラッグできない人もいるので、同じことを `menu` とボタンでもできるようにする
- 部品はファイルを持たず、何も送らない。アプリが送り、新しい `items` を渡す

## components-filebrowser--tiles

写真や動画に向く並べ方です。矢印キーは上下左右に動きます。

## components-filebrowser--own-column

`'modified'` と `'size'` は、はじめから使えます。自分の列は `DataTable` と同じように書きます。

## components-filebrowser--on-their-way

送っている途中のファイルもすぐにリストに出します。`busy` と `progress` を渡します。

## components-filebrowser--first-load

最初のファイルが届くまでの `loading` です。

## components-filebrowser--no-files

`empty` には、ここで何ができるかを書きます。

## components-filepreview

ファイルをウィンドウいっぱいに見せて、次のファイルへ移れる部品です。

- ボタンと左右の矢印キーで `items` を順に見ていける。フォルダは飛ばす。Escape で閉じる
- 部品が描くのは枠。ファイルの中身はアプリが種類に合わせて渡す。`Image`、`Video`、`PdfViewer` など
- 見せられないファイルでは何も返さない。その種類の印と短い文が出る。`actions` にダウンロードのボタンを置く
- 残りのファイルは `viewers` が拡張子に合わせて開く。中身は `source` から取り込む。読み込み中、失敗、大きすぎるときの表示も付いている

## components-filepreview--viewers

ビューアーはファイルの中身を受け取り、名前の下の領域いっぱいに見せます。

## components-filecontent

1 つのファイルの中身を、ページの中に見せる部品です。詳しい情報の横や、メッセージの中に置きます。ウィンドウいっぱいに見せるときは `FilePreview` を使います。`viewers` を渡すと、同じ働きをします。

- ファイルを取り込む。読み込み中、失敗、大きすぎるときは、その表示を出す
- 中身は `viewer` が見せる。ビューアーのパッケージが 1 つずつ公開している。数行で自作もできる

## components-filecontent--failure

ファイルを取り込めなかったときです。ボタンを押すと、もう一度取り込みます。この例では 2 回目に成功します。

## components-filecontent--too-large

ビューアーの `maxBytes` より大きいときです。ファイルに `size` があれば、取り込む前に分かります。

## components-filethumbnail

ファイルを表す小さい画像か、種類の印です。

- 種類は名前の終わりの拡張子から決まる。フォルダには `kind="folder"` と書く
- `src` が無いときと、画像を読み込めないときは、印が出る
- 読み上げソフトには種類が伝わる。名前は横に書く

## components-filethumbnail--every-kind

画像、フォルダと、種類ごとの印です。

## components-iconpicker

`@soroe/icons` のアイコンを名前で検索して選び、スタイルと色も決められます。利用者がアプリで作るフォルダ、ラベル、プロジェクトなどに使います。

- `onChange` は 1 つの値 `{ name, iconStyle, color }` を渡す。ただの文字なのでそのまま保存でき、`PickedIcon` で描く
- はじめから入っている色は、明るい背景でも暗い背景でも見分けられる。自分の色は `colors` で渡し、ほかの色を作るボタンは `onlyColors` で外す
- `icons` と `iconStyles` で、選べるものを絞る
- 名前と検索語は英語、日本語、中国語の 3 つ。絵と一緒に、ピッカーが初めて表示されるときに読み込む。ピッカーのないアプリは読み込まない
- `IconPickerButton` は選んだアイコンを見せるボタンで、押すとすぐ横にピッカーを開く

## components-iconpicker--beside-a-name

フォルダの名前の横に置いた例です。ボタンは選んだアイコンを見せ、別のアイコンを押すとピッカーが閉じます。

## components-iconpicker--drawn-again

選んで保存したアイコンを、`PickedIcon` がその値から描く例です。大きさは文字に合います。

## components-iconpicker--chosen

アイコンがもう選んであるときの例です。ピッカーはそのアイコンがある場所を開き、選ばれているスタイルと色で表示します。

## components-iconpicker--few-to-choose-from

アイコンをいくつかに絞り、スタイルを 2 つ、色をブランドの色だけにした例です。

## components-iconpicker--japanese

日本語の例です。言語はプロバイダーの言語で決まり、名前、種類、検索が日本語になります。

## components-list

同じ種類の項目を縦に並べます。`onLoadMore` を渡すと、少しずつ読み込みます。

- 終わりで自動で読み込むか、ボタン（`more="button"`）で読み込む。フッターが続くならボタンにする
- `loading` と `error` では、すでにある項目が残り、表示は終わりに出る
- 続きがなくなったら `onLoadMore` を渡さない。`noMore` でそれを伝える
- `actions` で、行の右端にボタンやメニューを置ける
- スクリーンリーダーは、読み込み中であることと、届いた数を読み上げる

## components-list--actions

文が長いと折り返し、ボタンは行の右端に残ります。

## components-list--infinite-scroll

終わりが見えると、次の分が届きます。

## components-list--load-more-button

ボタンを押すと次の分が届きます。下のフッターにも届きます。

## components-qrcode

文字を QR コードにします。スマートフォンで読み取ってもらうときに使います。コードはページの中で計算し、文字をどこにも送りません。サーバーでも動きます。

- ダークテーマでも白地に黒で描く。読み取りにはその色が要る
- 紙では幅 2 cm、画面では 120 ピクセルより小さくしない
- アドレスをリンクでも横に置く。もうスマートフォンで見ている人と、コードが見えない人のため
- `qrCodeSvg` と `codeImage` で、同じコードをファイルにできる

## components-qrcode--make-and-save

コードを作るページ。文字を打つとコードが出て、コピーしたり、PNG か SVG で保存したりできる。

## components-qrcode--no-code

中身が空のときや、1 つのコードに入る量を超えたとき。コードの代わりに理由が出る。ほかの文にするには `errors` に渡す。

## components-qrcode--with-link

同じ行き先のリンク。カメラが要らない人のために置く。

## components-qrcode--with-logo

`logo` で真ん中に画像を置く。コードの一部が隠れるので、いちばん強いコードになる。

## components-selectionbar

いくつ選んだかと、選んだものに何ができるかを示すバーです。

- `FileBrowser` や `DataTable` の上に置き、0 件のときも消さない。高さが変わらないので、下のものが動かない。その間は `idle` が出る
- 選んだ数が変わると、スクリーンリーダーが読み上げる
- よく使う 2 つか 3 つは `quiet` のボタンにして、残りは `Menu` に入れる

## components-selectionbar--nothing-chosen

何も選んでいない間は `idle` が出ます。

## components-virtuallist--infinite-scroll

リストの終わりが見えると、続きの行が届きます。

## icons

`@soroe/icons` のアイコン全部です。英語の言葉で探して、押すと import の 1 行をコピーします。

- 1 つが 1 つの部品なので、アプリに入るのは import したものだけ
- 大きさも色も周りの文字に合う。変えたいときだけ `size` と CSS の `color`
- 読み上げない。アイコンだけで意味を伝えるときは `label` を付ける

## icons--in-components

部品には要素のまま渡します。ほかのアイコン集のものでも、大きさと色は部品が決めるのでそろいます。

## icons--props

大きさ・色・線の太さ・塗る濃さ（`tone`）・読み上げの名前は 1 つずつ props で変えられます。書かなければ、周りの文字に合います。

## icons--styles

同じアイコンの 4 つのスタイルです。どれも、囲む要素の CSS で変えます。ソリッドは `--soroe-icon-solid: 1`、2 トーンは `--soroe-icon-tone: 0.2`、シャープは `--soroe-icon-cap: square` と `--soroe-icon-join: miter` です。テーマでは `iconStyle` と `iconCorners` で選びます。1 つだけソリッドにするには `<HeartIcon solid />` と書きます。

## icons--in-a-theme

まとめて変えるときは CSS で。色は `color`、線は `--soroe-icon-stroke` を、囲む要素に付けます。

## examples-file-storage

部品だけで作った、ファイルの保管場所の画面です。フォルダ、アップロード、プレビュー、共有、ゴミ箱があります。`stories/files/` のファイルをコピーし、サーバーへのリクエストは `useStorage.ts` に書きます。この見本は何も送りません。

## examples-file-storage--open-folder

フォルダを開き、上のリンクで戻ります。

## examples-file-storage--chosen

選んだものにできることが、リストの上のバーに出ます。

## examples-file-storage--uploading

送っている途中のファイルもすぐにリストに出ます。

## examples-file-storage--downloading

ダウンロードは、別のフォルダに移っても下に出たままです。途中のものは 1 つずつやめられます。

## examples-file-storage--table-preview

テキストで保存された表を、CSV のビューアーで開いたところです。矢印キーではファイルではなく、表のセルを移ります。

## examples-file-storage--no-preview

アプリが見せられないファイルでは、種類の印とダウンロードのボタンが出ます。

## examples-file-storage--move

ドラッグしなくても、メニューかバーから移動できます。

## examples-installable-app

インストールできてオフラインでも動く Web アプリが、使う人に見せる案内の見本です。`Notice`、`Dialog`、`InstallSteps` で作ってあり、そのまま写して使えます。コードは `packages/ui-catalog/stories/appHints.tsx` にあります。

- アプリの状態は props で受け取る。見本の中では、ブラウザーの機能も Service Worker も呼ばない
- インストールは役に立つ場面で 1 回だけ勧め、断った人にはもう出さない
- ページを勝手に読み込み直さない。入力の途中で保存していないものが消える
- オフラインであることはページの中で伝え、ページはそのまま残す。ページをまったく表示できないときは、`kind="offline"` の `ErrorPage` を使う

## examples-installable-app--install

Chrome と Edge では、ボタンを押すとブラウザーが確認の画面を出す。

## examples-installable-app--install-from-menu

iPhone では、ボタンを押すと手順が開く。

## examples-installable-app--new-version

ボタンが押されるまで残る。数秒で消えると、押すのが間に合わない人がいる。

## examples-installable-app--offline

つながっていない間、内容の上に出し続ける。

## examples-small-app

部品だけで組んだ小さい Web アプリです。画面のための CSS は 1 行も書いていません。

## examples-change-the-look

見た目は 2 つの所で変えられます。どちらも CSS の変数だけで効くので、変えても部品は描き直しません。

- アプリ全体は `UiProvider` の `tokens`。色・角の丸み・文字と部品の大きさ・フォント。ライトとダークで別の色にできる
- 部品 1 つは `size` と `accent`。色の上の文字は読めるほうの黒か白になる

## examples-change-the-look--light-accent

明るい色では、上の文字が黒になります。

## examples-manage-a-team

2 ページの小さいアプリです。枠（`AppLayout`）、ページの移動（`navigate`）、表の中のメニュー、ダイアログの中のフォーム、
トーストを、CSS を書かずに組み合わせています。キーとポインターでの操作は `e2e/uiApp.spec.ts` が本物のブラウザーで確かめます。

## examples-account-emails

アカウントが送るメールです。メールアドレスの確認、ログイン、アカウントの変更の知らせがあります。どのメールにも件名、メールの一覧に出る一文、
HTML 形式、テキスト形式があり、1 つの中身から書き出します。英語、日本語、中国語があります。

- `@soroe/ui` の部品ではなく、コピーして使う見本（`stories/emails/`）です。メールソフトは CSS 変数を読まないので、トークンを値に直して
  要素ごとの `style` に書いてあります
- HTML は表とインラインのスタイルで組み、画像、スクリプト、Web フォントは使いません。暗い色は `prefers-color-scheme` に従うメールソフトで使われます
- 差し込む値（名前、メールアドレス、リンク）は、先に無害にします。`https` で自分のホストを指すリンクでなければ、メールは作られません
- どのメールにも、何が起きたか、することを 1 つ、それがいつまで使えるか、心当たりがないときにすることを書いてあります

メールを送るコードは入っていません。このページはメールを枠の中に表示するだけで、メールソフトではありません。

## examples-account-emails--confirm-address

登録のあと、1 日以内に 1 回だけ押すリンクです。

## examples-account-emails--verification-code

入力するコードです。コードをだれにも教えないことと、ログインしようとしていないときにすることを書いてあります。件名はロックしたスマホの画面にも出るので、コードは件名に入れていません。

## examples-account-emails--reset-password

そのメールアドレスにアカウントがあるときだけ送ります。再設定を頼む画面は、アカウントがあってもなくても同じ文を出します。

## examples-account-emails--password-changed

変わったあとに送ります。アカウントを取り戻す方法も書いてあります。

## examples-account-emails--new-sign-in

日時、端末、おおよその場所を知らせます。

## examples-account-emails--invitation

招待した人とチームの名前はほかの人が決めたものなので、長さを限った文字として表示し、ボタンには入れません。

## examples-account-emails--confirm-new-address

新しい宛先に送ります。確認するまで、アカウントのメールアドレスは前のままです。

## examples-account-emails--address-changing

前の宛先に送ります。変更を止めるリンクは、変更のあとでも使えます。前のメールアドレスはもう別の人のものかもしれないので、新しいメールアドレスは一部だけ見せます。

## examples-account-emails--deletion-planned

削除する日と、それまでに取り消す方法を知らせます。

## examples-account-emails--payment-failed

カード番号をメールで尋ねないことを書いてあります。

## examples-account-emails--receipt

支払った内容を並べます。請求書に法律で要る項目は国によって違うので、ここには入っていません。

## components-accordion

同じ種類の `Disclosure` を並べます。よくある質問など。

- 題は見出しにする（`level`）。読み上げソフトで、題から題へ飛べる
- 1 つだけ開くようにするなら、全部に同じ `name` を渡す。くらべたいものには使わない。片方が閉じてしまう

## components-applayout

アプリの枠です。`UiProvider` の中に 1 つ置くと、背景・文字・上のバー・横の行き先が付くので、CSS を書かずに始められます。

- 狭い窓（760px まで）では、行き先はボタンで開く `Drawer` に入る。リンクで移動すると閉じる
- 中身は `<main>` に入る。Tab キーを最初に押すと、そこへ飛ぶリンクが出る
- `width` は中身の幅の上限。ログインのように小さいもの 1 つなら、`width="s"` と `center`
- `title`・`actions`・`nav` を書かなければ、バーは出ない
- `aside` は中身の横の終わりの側に置くもう 1 つのサイド。詳細、設定、チャットなど。バーのボタンで閉じたり開いたりでき、`asideLabel` がその名前になる
- スマホ向けには 2 つある。`tabs` に主なページの `BottomNav` を渡すと、狭い窓でだけ下に出る。`back` を渡すと、1 つ上へ戻るリンクがバーの始まりに付く

## components-applayout--aside-narrow

スマートフォンの幅。`aside` は、同じボタンで開く `Drawer` に入ります。

## components-applayout--aside-resizable

`asideResizable` を付けると、端をドラッグして幅を 240px から 640px のあいだで変えられます。キーでは Tab で端に移り、矢印キー、Home、End を押します。
`onAsideWidthChange` が幅を知らせるので、次に開いたときのために保存できます。

## components-applayout--back

別のページの下にあるページ。バーの始まりのリンクで 1 つ上へ戻ります。

## components-applayout--folded

`navCollapsible="rail"` にすると、メニューのボタンで行き先が消えずに、アイコンだけの細い列になります。題はアイコンの名前とツールチップに残るので、
どの項目にも `icon` を付けます。`navResizable` を付けると、`aside` と同じように行き先の端をドラッグして幅を 180px から 480px のあいだで変えられます。

## components-applayout--narrow

スマートフォンの幅。行き先はボタンの中に入ります。

## components-applayout--nav-collapsible

`navCollapsible` を付けると、メニューのボタンが広い窓にも出て、行き先をしまえます。

## components-applayout--tabs

スマホのアプリの形。主なページは下のバーに並び、ページをスクロールしてもそこに残ります。広い窓には出ません。

## components-applayout--with-aside

`aside` は中身の横の終わりの側に出ます。バーの終わりのボタンで閉じたり開いたりでき、閉じているあいだは空いた場所を中身が使います。
中身をスクロールしても、窓の中に残ります。

## components-badge

短い言葉か数字を丸い枠で見せます。押せるものには使いません。

色だけで伝えません。`Dot` の横には同じことを言う文字を必ず置きます。

## components-badge--with-icon

`icon` で言葉の前にアイコンを置く。色は言葉と同じ。アイコンが無くても言葉だけで伝わるようにする。

## components-board

カードを列に並べます。状態ごとに分けたタスクなどに使います。カードの動かし方は 3 つあります。

- 持ち手をつかんで動かす。別の列へも動かせる。Escape でやめる
- 持ち手の上で矢印キーを押す。上下は列の中、左右は隣の列へ動く
- 持ち手を押すと出るボタンを使う（つかむのもキーも使えない人のため）

カードはアプリの状態に 1 つの一覧として持ち、それぞれに列の id を書きます。`onMove` には一覧の全部が渡されます。

## components-board--cards

`children` でカードを描く。ここでは担当者と種類も見せている。

## components-board--empty-column

空の列にも、ほかの列と同じようにカードを入れられる。

## components-busyarea

使う人がした操作（保存、送信）が終わるまで、フォームやページの一部をそのままに保つ部品です。

- 中のものは変えることも押すこともできないので、同じものが 2 回送られない。入力した内容は残り、フォーカスは押したボタンに残る
- `label` は読み上げソフトにはすぐ伝わり、画面には 0.3 秒たってから出る。すぐ終わる操作では何も出ない
- 終わったら、結果をトーストか `Notice` で伝える。失敗したあとは全部がまた使え、入力した内容も残っている
- `onCancel` を渡すと、止めるボタンが出る。`page` はページ全体を止める。途中で触られると困る操作にだけ使う
- 中身を取ってきている間には、`loading` か `Loading` を使う

## components-busyarea--failure

ボタンを押すとフォームが止まり、答えが返ると元に戻ります。フォーカスはボタンに残っていて、失敗したあとは入力した内容のまま続けられます。

## components-busyarea--whole-window

`page` を付けると、ダイアログと同じようにページ全体が止まり、終わるとフォーカスが元の場所に戻ります。Escape は止めるボタンを押します。`onCancel` が無いと抜ける方法が無いので、数秒で終わる操作にだけ使います。

## components-busyarea--whole-window-locked

`onCancel` が無いと、何をしても閉じません。Escape を何度押しても、スマートフォンの戻るボタンを押しても同じです。

## components-busyarea--with-action

`onCancel` を渡すと、表示の中にボタンが出ます。止まっている間に使えるのは、このボタンだけです。

## components-button

操作のボタンです。ラベルは「何が起きるか」を動詞で書きます。

- `tone="primary"` は、その画面でいちばんしてほしい操作に 1 つだけ。取り消せない操作は `danger`
- 並べて置くバーや、行の中では `quiet`（指すまで枠を出さない）。狭い行では `size="s"` も
- フォームを送るボタンには `type="submit"` を付ける（何も書かなければ `button`）
- ダイアログを開け閉めするときは、`onClick` ではなく `opens` / `closes` にダイアログの `id` を渡す
- 押したあとに待つ間は `busy`。フォーカスはそのままで、もう一度押しても何も起きない
- 行や表の中など狭い所では `IconButton`。外へのリンクは `ButtonLink`
- 戻ると進むのように 1 つのことのためのボタンは `ButtonGroup` でつなげる。`label` に、何のボタンかを書く

## components-button--group

1 つの形につなげます。ボタンの間の線は 1 本です。`label` は 1 回だけ読み上げられます。

## components-calendar

1 か月から日を選びます。`RangeCalendar` は、ここからここまで。

- 日は `2026-12-22` の形の文字。時刻も時差も持たないので、誕生日がずれない
- 矢印で日、Home と End で週の端、Page Up と Page Down で月、Shift を足すと年を動く
- 言葉・数字・週の始まり・週末・右から左の並び・暦は `locale` に合う。どれもブラウザーが持っている
- ほかの暦で見せるときは `ja-JP-u-ca-japanese`（和暦）のように書く。渡す日と受け取る日は、いつも西暦の `2026-12-22`
- 祝日などは `noteOf` で渡す。点が付き、下に名前が出る。祝日の一覧は持っていない
- `fill` で、置いた場所の幅いっぱいに広げる。スマートフォンの画面などで使う
- お店の時刻で今日を決めるなら `today={todayIn('Asia/Tokyo')}`
- 選べない日（`min`・`max`・`isOff`）にも、矢印では乗れる。何日が選べないかを耳でも分かるように

## components-calendar--wide

`fill` で、置いた場所の幅いっぱいに広げます。スマートフォンの画面などで使います。

## components-calendar--countries

並びも数字も週末も国ごとに違う。下の 4 つは西暦でない暦。

## components-calendar--era-change

元号の変わり目。1 月 7 日までは昭和 64 年、8 日からは平成元年。題はフォーカスのある日の元号になる。

## components-calendar--holidays

祝日。日にフォーカスかポインターが来ると、下に名前が出る。耳では、日の名前のあとに読まれる。

## components-calendar--some-days-off

年末まで、週末をのぞく。

## components-carousel

横に並んだスライドを、スクロールして見ていく部品です。

- 指やホイールで動く。ボタンと点でも、行にフォーカスがある間は矢印キーでも動く
- 同じ種類のものが少しあるときに使う。全員に見てほしいものは 2 枚目に置かない
- `autoplay` を付けると、止めるボタンが出る。ポインターかフォーカスが中にある間は待ち、端末で動きを減らす設定にしている人には始めない

## components-carousel--side-by-side

`perView` で、いくつかを横に並べて見せる。ボタンは 1 つずつ進む。

## components-carousel--autoplay

`autoplay` を付けると数秒ごとに次へ進み、最初のボタンで止められる。

## components-chat

アシスタントやほかの人との会話です。メッセージの一覧と、その下の入力欄でできています。

- `Chat` は枠で、高さを決めておく。`ChatMessages` がスクロールし、返事が届いている間は最後を見せ続ける。読む人が上にスクロールすると動かなくなり、ボタンで最後に戻れる
- `streaming` を付けた `ChatMessage` は、まだ届いている途中。読み上げソフトには、全体が届いたときに 1 回だけ伝わる
- `ChatInput` では Enter で送り、Shift+Enter で改行する。日本語や中国語の変換を確定する Enter では送らない。スマートフォンでは Enter は改行で、ボタンで送る
- 部品はどこにも送らない。`onSend` で文字がアプリに渡る。Markdown を描くのもアプリの側

## components-chat--suggestions

始めはメッセージが無い。何を聞けるかをボタンで見せる。

## components-chat--files

`onFiles` を渡すとファイルのボタンが出て、貼り付けとドロップでもファイルを受け取る。ファイルはアプリが持ち、`attachments` で見せる。

## components-chat--people

何人かで話すときは、`named` で書いた人の名前を出す。`Avatar` と時刻も添えられる。

## components-chat--states

吹き出しの無い長い答え（`plain`）、届かなかったメッセージ（`error`。`onRetry` があるとやり直すボタンが出る）、送っている途中のメッセージ（`busy`）、届いている途中の返事。

## components-chatassistant

アシスタントとのチャットで、メッセージのほかに見せるものです。どれも `ChatMessage` の中に置きます。

- `ChatReasoning` はアシスタントが考えたことを折りたたんで見せる。届いている間は開いている
- `ChatTool` は検索や計算、ほかのサービスの呼び出し。どこまで進んだか、何を渡して何が返ってきたかを見せ、アプリが求めるときは動かす前に聞く
- `ChatSources` は答えのもとになったページを並べる。ウェブのアドレスでないものはリンクにしない
- `ChatBranch`、`ChatFeedback`、`CopyButton` はメッセージの `actions` に置く。`ChatEdit` は自分のメッセージの場所に置く
- どの部品もモデルとはやり取りしない。どのサービスのモデルでも、届いたものをアプリが部品に渡す

## components-chatassistant--default

全部をつないだ画面です。前からある部品も使っています。チャットの一覧は `NavList`、モデルを選ぶのは `Select`、答えを描くのは `@soroe/markdown` の `Markdown` です。返事は考えて、検索して、カレンダーに書く前に聞きます。この画面はモデルを呼びません。

## components-chatassistant--tools

ツールのそれぞれの状態。中身のあるツールは押すと開く。

## components-chatassistant--approval

答えを待っているツール。答えるとボタンが消えるので、フォーカスはツールに移る。`ChatMessages` の中では、質問が出たときと、そのあとツールがどうなったかが読み上げソフトに伝わる。

## components-chatassistant--thought-and-sources

アシスタントが考えたことと、答えのもとになったページ。開くまではそれぞれ 1 行。

## components-chatassistant--reply-actions

返答の下には、返答の版と、良かったかどうかのボタン。その上は、書き直せるように開いた質問。

## components-chat--loading

古いメッセージは、ほかのメッセージの上に届きます。`ChatMessages` の `loading` と `error` もそこに出ます。`ChatAttachment` は、どこまで届いたか（`busy`、`progress`）か、届かなかった理由（`error`）を見せます。

## components-chatreactions

人どうしのやり取りに要る部品です。`Chat` の部品と一緒に使い、リアクション、返信、既読、入力中の表示、メンションを足します。全部を組み合わせた画面は `Examples/Messaging app` にあります。

- `ChatReactions` と `ChatReceipt` は `ChatMessage` の `actions` に、`ReactionButton` は `tools` に、`ChatQuote` は本文の先頭に置く
- `ChatText` は、ただの文字をリンクとメンション付きで描く。`ChatInput` を `ChatMentions` で囲むと、`@` で人の一覧が開く
- `ChatDivider` と `ChatEvent` はメッセージの間に、`ChatTyping` はメッセージの下に置く

## components-chatreactions--default

押すとリアクションが付き、もう一度押すと取り消せる。最後のボタンで別のリアクションを足せる。

## components-chatreactions--mentions

`@` で一覧が開く。矢印キーで選び、Enter か Tab で決め、Escape で閉じる。

## components-chatreactions--quotes

メッセージの中の引用、返信をやめるボタンが付いた入力欄の上の引用、ピン留めしたメッセージ。

## components-chatreactions--receipts

サーバーに届いた、相手に届いた、読まれた。グループでは、読んだ人の数か、読んだ人を出せる。

## components-chatreactions--talk

同じ人が続けて書いたメッセージは、名前を出さずにつなげる（`joined`）。未読の始まりは線で、会話の中の出来事は中央の小さい文字で示す。読んでいる人へのメンションは目立つ。

## components-chatreactions--writing

1 人、2 人、名前を並べきれない人数。誰も書いていない間も、行の高さは変わらない。

## components-choice

選択肢です。1 つだけ選ぶなら `radio`、いくつでも選べるなら `checkbox`。

- `Choices` でまとめ、`label` に質問を書く。`radio` は同じ `name` を付ける
- 選択肢が 6 つを超えたら `Select`、押した時に効く入・切は `Switch`
- `ChoiceCard` は同じものをカードの形にしたもの。数が少なく、それぞれに 1 行の説明が要る選択肢に使う

## components-choice--cards

カードの形。カードのどこを押しても選べる。キーはラジオボタンと同じ。

## components-clock

今の時刻を数字か、針のある文字盤で見せます。`Countdown` はある時点までの日数と時間を見せます。

- `timeZone` には IANA の名前（`Asia/Tokyo`）を渡す。省くと端末の時刻を出す
- 描くたびにブラウザーの時計を読み、自分では何も数えない。そのため、タブが裏にあったあとも時刻は正しい。ページにある時計はどれも同じ瞬間に変わる
- ブラウザーが 1 回描くまでは数字が `--:--` になり、文字盤には針が出ない。サーバーは読む人の時刻を知らないため。`now` を渡すと、その時点を見せて止まる
- 読み上げソフトは時計に来たときに時刻を読む。時刻が変わっても読み上げない
- 針は滑らかに回らず、次の位置へ飛ぶ。そのため、動きを減らす設定の人のために止めるものが無い

## components-clock--analog

針のある文字盤です。読み上げソフトには時刻を文字で伝えます。

## components-clock--counting-down

自分で数え続け、その時点が来たら `onDone` を 1 回呼びます。

## components-clock--live

`now` を渡さない例です。端末の時刻を出し、時計に合わせて変わります。

## components-clock--time-zones

同じ時点を 3 つの場所で見せます。`date` を付けると、それぞれの場所の日付が出ます。

## components-clock--until-a-moment

`Countdown` はある時点までの残りを見せます。単位の名前はアプリの言語で出ます。

## components-coderunner

文字列の JavaScript をアプリから切り離して実行し、ページ、コンソール、返した値、エラーを表示する部品です。使う人が書いたコードや、AI が答えたコードに使えます。

- コードは、アプリのページ、Cookie、保存したデータに触れられない
- `allow` で許さないかぎり、リクエストを送る、ダイアログを出す、タブを開く、ファイルを保存することはできない
- ふだんは Worker で動く。無限ループもいつでも終了できる
- `html` を渡すと専用のページで動き、そのページが表示される
- ボタンが押されるまで待つ。`auto` を付けると自動で実行する

## components-coderunner--default

コンソールと、コードが `return` で返した値。

## components-coderunner--endless-loop

`timeout` を過ぎたコードは終了する。Worker の中なら、終わらないループでも終了できる。

## components-coderunner--playground

`auto` を付けると、コードは表示されたときに動き、変わったあとにも少し待ってから動く。

## components-coderunner--throws

エラーには、コードの何行目で起きたかが出る。

## components-coderunner--with-page

`html` を渡すと、コードは専用のページで動き、終わったあともページは動き続ける。`theme` を付けると、その場所の色と大きさが `--soroe-*` のプロパティとしてページに渡る。

## components-colorgroup

好きなパーツを中に置いて作る色選びです。中のパーツはどれも同じ 1 つの色を表し、どれかを動かすとほかも一緒に動きます。色相環の中に四角、円盤とつまみ、色見本と入力欄のように、どう組み合わせても使えます。

- `ColorPicker` は 3 本のつまみでできた出来合いの形。見た目や選び方を変えたいときにパーツを使う
- どの形も矢印キーで動かせて、読み上げソフトには値が読まれる
- 正確な色が要るなら `ColorInput` も入れる。形だけでは細かく合わせにくい
- 色見本には名前を付ける。色の見分けがつきにくい人には、色だけでは伝わらない

## components-colorgroup--channels-and-formats

赤・緑・青のつまみと、書き方を選べる入力欄。

## components-colorgroup--compact

押すとピッカーが開く小さいボタン。`ColorPopover` がグループの代わりになる。

## components-colorgroup--disc-and-brightness

色相と彩度を 1 枚の円盤で選び、明るさは横のつまみで選ぶ。

## components-colorgroup--full

全部を入れた形。面、つまみ、スポイト（使えるブラウザーだけ）、色見本。

## components-colorgroup--plane-and-hue

彩度と明るさを選ぶ四角と、その下に色相のつまみ。

## components-colorgroup--swatches-only

決まった数色から選ぶだけの形。このパーツはグループなしでも使える。

## components-colorgroup--wheel-with-plane

輪になった色相と、その中の四角。

## components-colorgroup--wheel-with-triangle

輪になった色相と、その中の三角。三角は上が色相の色、下が白と黒。

## components-colorgroup--with-opacity

後ろが透ける色。グループに `alpha` を付け、そのためのつまみを置く。

## components-colorpicker

色相・あざやかさ・明るさ、または色の番号で、好きな色を選びます。

- 決まった数色から選ぶだけなら `ListBox` か `Choices` にし、色の名前も書く
- 色相環や、指して選ぶ四角、色見本だけ、透ける色にしたいときは、`ColorGroup` にパーツを置く
- 選んだ色の上に文字を置くなら、読める濃さかどうかも確かめる

## components-colorscale

1 つの色から作る色です。テーマを組むときに使います。`ColorScale` は濃淡の段を、`ColorHarmony` は合う色を出し、`ColorContrast` はその色の文字が読めるかを示します。どれも `value` を渡せば単体で使え、`ColorGroup` の中ではグループの色に従います。

- どの色にもコードを添え、コントラストは言葉と印でも示す。色だけでは伝えない
- 段の明るさは見た目で等間隔。別の色でも、同じ番号の段はほぼ同じ明るさになる
- 画面なしで値だけが要るなら、`colorScale`・`colorHarmony`・`contrastOf` が同じ結果を返す
- 色をテーマに入れる前に、その上の文字を `ColorContrast` で確かめる

## components-colorscale--contrast

その色の文字が白の上で読めるか。逆に、その色の上の白い文字が読めるか。

## components-colorscale--five-steps

段を少なくした形。

## components-colorscale--harmony

合う色。どう選ぶかを一覧で変えられる。

## components-colorscale--steps

いちばん明るい色からいちばん暗い色までの 11 段。元の色もその 1 段で、印が付く。

## components-colorscale--with-picker

ピッカーと同じグループに置いた形。選んだ色に合わせて、段・合う色・コントラストが変わる。

## components-combobox

長い一覧から、打って探して選ぶ欄です。いくつも選ぶなら `MultiSelect`。

- 全角・半角、大文字・小文字は区別しない。日本語の変換を決める Enter では選ばれない
- 一覧に無い言葉は残らない。欄を離れると、選んだものに戻る。自由に書けるようにするなら `TextField`
- サーバーで探すときは `onSearch` で受け取り、待っている間は `loading` に言葉を渡す
- 数が少ないなら `Select` のほうが早い

## components-combobox--open

開いたままの見本。

## components-commandpalette

アプリでできることを、名前で探して動かします。

- 開くのは `<Button opens={id}>`。ショートカット（⌘K など）では、アプリが `showModal()` を呼ぶ
- ここにしか無い操作を作らない。メニューやボタンでもできることを、早くするためのもの
- `keywords` に、使う人が打ちそうなほかの言い方を入れる

## components-commandpalette--open

開いたままの見本。

## components-datagrid

表計算のように使う表です。

- 矢印キーでセルからセルへ動く。Home と End は行の端へ、Ctrl と一緒なら最初と最後のセルへ動く
- Enter、F2、ダブルクリックのどれか、または文字を打つだけでセルを編集できる。Enter で確定して下へ、Tab で確定して隣へ動き、Escape で取り消す。Delete でセルを空にする
- 編集のしかたは列の `edit` で決める。文字、数、少ない中からの 1 つのどれか。`edit` のない列のセルは合計のように読むだけになる
- 値は文字列。`onEdit` に新しい値が渡されるので、アプリで確かめてから行に入れる

## components-copybutton

文字か画像をクリップボードに入れます。

- コピーしたことを言葉で出し、読み上げソフトにも伝える
- コピーできなかったときは、理由と次にすることが出る
- ブラウザーがコピーを許すのは `https` と `localhost` のページだけ

## components-copybutton--not-copied

画像を作れなかったとき。理由がアラートで出る。ほかの文にするには `errors` に渡す。

## components-copybutton--picture

`image` には、ファイル、アドレス、ファイルを作る関数のどれかを渡す。どのブラウザーでも受け取れる PNG にしてコピーする。

## components-datalist

1 つのものについての、項目と値です。同じ種類のものをいくつもくらべるなら `Table`。

- `Avatar`: 隣に名前が書いてあるときは `isNamed`。同じ名前を 2 回読まずに済む。読み込めなかった写真は頭文字になる。チームやプロジェクトには `square`
- `AvatarGroup`: 何人かを狭い所に並べる。`max` を超えた分は数になる
- `CodeBlock`: 横に長いと、キーボードでスクロールできる。`label` に何のコードかを書く
- `Grid`: 同じ幅の列に並べる。列の数は入るだけ

## components-datalist--groups

3 つの大きさと、チーム用の `square` と、6 人のうち 4 人を見せるグループです。

## components-datatable

並べ替え、絞り込み、行の選択ができる表です。見るだけなら `Table`。

- 列に `value` を渡すと、表がその値で並べ替えて絞り込む。`filter` を付けると、列の見出しに絞り込みが出る
- `value` が無ければ、使う側かサーバーでする。`onSort` と `onFilter` で受け取り、`rows` は表示するとおりに渡す
- 最初の列が行の名前になる。数の列は `end` で右にそろえる
- ページを分けたとき、ほかのページで選んだものは選んだまま残る

## components-datatable--filtered

列の絞り込みは、見出しのボタンから開きます。表の下に、残った行の数が出ます。

## components-datatable--sorted-by-you

サーバーがするように、アプリが並べ替える例です。列に `value` はありません。

## components-datepicker

日付と時刻の欄です。

- `DateField`: 打つだけ。誕生日のように、遠くて分かっている日に
- `DatePicker`: 曜日を見て選びたいとき。打つこともできる
- `DateRangePicker`: ここからここまで。何の期間かは `Fieldset` で書く
- `TimeField`: 時刻。値は `09:30` の形

どれも `locale` に合わせて、年月日の順・区切り・数字・12 時間か 24 時間か・暦が変わります。値はいつも `2026-12-22` と `21:05` です。

- 数字は全角でもその国の数字でも打てる。1 つ打ち終わると、次へ進む。上下の矢印で 1 つずつ動く
- 和暦（`ja-JP-u-ca-japanese`）は元号を選んで打つ。平成 31 年 5 月は令和元年 5 月になる
- 中国の旧暦とヘブライ暦は、打つときだけ西暦になる
- 年月日の読みは、ブラウザーが持つその言葉のもの。変えるなら `partLabels`
- `DateField` と `TimeField` で `locale` を書かないと、ブラウザーの欄になる。並びは使う人の設定に合い、スマホでは OS の選ぶ画面が出る

## components-datepicker--countries

同じ日と時刻を、国ごとに。どれを変えても、値は 1 つなのでみんな変わる。

## components-datepicker--open

開いたままの見本。

## components-dialog

続ける前に答えが要るときだけ使います。

- 開くのは `<Button opens="id">`、閉じるのは `<Button closes="id">` か Escape。JavaScript が無くても動く
- 題は動詞で、これからすることを書く。ボタンは `DialogActions` に入れ、進むほうを最後に置く

## components-deviceframe

スマートフォン、タブレット、ノートパソコン、モニターの絵で、写真やアプリの一部を囲みます。アプリの紹介ページや、スマートフォンでの見え方の確認に使います。

- `device` には一覧にある 83 機種の id か、画面の大きさを渡す
- 中身は本物と同じ大きさの画面に並べてから、端末と一緒に縮む
- `angle` で斜めから見せる。`onAngle` を渡すと、使う人がドラッグか矢印キーで向きを変えられる

## components-deviceframe--default

スマートフォンに入れた、アプリの一部です。

## components-deviceframe--kinds

同じアプリを 4 種類の画面に入れています。

## components-deviceframe--landscape

横にすると、画面の上にあったものは左に来ます。

## components-deviceframe--angled

斜めから見たところです。

## components-deviceframe--turnable

ドラッグか矢印キーで向きを変えます。ダブルクリックか Home で正面に戻ります。

## components-deviceframe--pick-device

`devices` は機種の一覧です。自分のメニューを作るときに使います。

## components-dice

ダイスをトレイに投げます。ダイスは転がって、出た目を上にして止まり、合計が出ます。

- ボタンかトレイを押すか、トレイの上ではじいて振る。はじくと、その向きに転がる
- `dice` はゲームで使う書き方で、`d20`、`2d6 + 3`、`1d8 + 1d4` のように書く。面の数は 4、6、8、10、12、20、100 で、一度に 20 個まで振れる
- どの面も同じ確率で出る。出る目はダイスが動く前に決まっている
- 読み上げソフトには、ダイスが止まってから結果を伝える。動きを減らす設定の人には、転がらずにすぐ結果が出る
- `rollDice` は数だけを返し、サーバーでも動く。ほかの所で振った結果は `roll` で見せる

## components-dice--every-die

1 種類ずつ並べた例です。100 面は、十の位と一の位の 2 個で表します。`00` と `0` が出ると 100 です。

## components-dice--with-modifier

ダイスに足す数も式に出ます。ダイスの色は `accent` で変えます。

## components-dice--your-own-dice

好きなダイスを入力して振ると、最近の結果が並びます。1 回ごとの結果は `onRoll` で受け取ります。

## components-dice--rolled-elsewhere

全員が同じダイスを見る所では、サーバーで振った結果を `roll` で見せます。このとき、ボタンはアプリが用意します。

## components-dice--not-dice

ダイスとして読み取れないときは、そのことを伝える文が代わりに出ます。先に確かめるには `parseDice` を使います。

## components-dragarea

自分で作った要素をドラッグで動かせるようにします。並べる要素に `dragList`、項目に `dragItem`、項目を受け取る場所に `dropPlace` で印を付けます。何が起きたかは `onMove` と `onDrop` で受け取り、`moveItems`、`moveBetween`、`moveInTree` で新しいデータを作れます。

どの項目も、指、`DragHandle` の上での矢印キー、持ち手を押すと開くメニューでも動かせます。動いた先は読み上げソフトが読み上げます。

## components-dragarea--default

使う人が順番を決める一覧です。

## components-dragarea--board-of-columns

カードは列から列へ動きます。列そのものも並べ替えられます。`group` が 2 つを分けています。

## components-dragarea--tree-of-pages

項目の中に一覧があります。ページは、ほかのページの間にも、ページの上にも動かせます。

## components-dragarea--selected-together

押していくつか選び、そのうちの 1 つをドラッグすると、全部が一緒に動きます。星の付いたものはゴミ箱に入りません。

## components-dragarea--rows-and-columns

表では、行や列が入る場所に線が出ます。

## components-dragarea--placed-freely

置き場所のどこで離したかを `onDrop` が伝えます。矢印キーでも図形を動かせます。

## components-drawarea

写真、PDF のページ、図面などに、線や文字を書き込めます。修理する場所の写真への書き込み、下書きの直し、「どこが痛みますか」への答えなどに使えます。

- `onChange` で受け取った書き込みはデータのまま保存でき、`value` に渡すとまた表示されます。要素の大きさが変わっても位置は合います
- 書き込んでいる間も、2 本の指でページをスクロールできます。ペンを使うと、画面に触れた手では書き込まれません
- キーボードでは、矢印キーで印を動かし、Enter で書き始めて、もう一度押すと書き終わります
- `drawingSvg` で、書き込みを画像にできます

## components-drawarea--default

書き込める写真です。

## components-drawarea--read-only

保存してある書き込みを見るだけの表示です。下にあるものは操作できます。

## components-drawarea--kept-by-the-app

書き込みをアプリが持ち、画像として書き出します。

## components-drawarea--over-anything

写真のほかにも、何の上にでも書き込めます。道具と色はアプリが選べます。

## components-drawer

`Dialog` の仲間です。開くのは `<Button opens={id}>`。

- `Drawer`: 窓の端から出る。小さい画面の行き先や、選んだ行のくわしい中身に使う
- `ConfirmDialog`: 取り消せないことの前に聞く。題に何のことか、ボタンに何をするかを書く（「OK」にしない）。取り消せることなら、聞かずにして、`Toast` に「元に戻す」を置くほうがよい

## components-drawer--bottom

下から出るシート。スマホのアプリでよく見る形です。高さは中身に合わせます。つまみを下に引くと閉じ、閉じるボタンと Escape でも閉じます。

## components-drawer--confirm-open

開いたままの見本。

## components-drawer--open

開いたままの見本。色やはみ出しを、自動の検査でも見る。

## components-drawer--busy

`busy` を渡すと、返事が届くまでダイアログは開いたままです。その間は中のものを何も押せません。うまくいくと、自分で閉じます。

## components-drawer--failure

うまくいかなかったときは、`error` を出して開いたままになります。同じボタンでやり直せます。

## components-downloadlist

ダウンロードしているものと、その進み具合の一覧です。

- `useDownloads` がファイルを取ってきて保存し、`items`、`onCancel`、`onRetry`、`onRemove` に渡すものを返す
- サーバーが大きさを伝えないときは輪が回り、届いた量が出る
- `done` を渡すと、届いたファイルにチェックが付く。`useDownloads` を使えば自動で入る
- ボタンの並びのような狭い場所に 1 つだけ見せるなら `DownloadStatus`
- 数百 MB のファイルにはリンクを使う。進み具合はブラウザーが見せる

## components-downloadlist--default

大きさが分かっているもの、分からないもの、失敗したもの、届いたものを並べています。

## components-downloadlist--one-in-a-narrow-place

`DownloadStatus` を狭い場所に置いた例です。

## components-downloadlist--with-use-downloads

少しずつ届くファイルを `useDownloads` で受け取る例です。

## components-dropzone

ファイルを落とす場所です。

- 中にブラウザーの「選ぶ」ボタンがあるので、つかんで動かせない人も使える
- 落とされたものは `accept` で確かめる。合わないものは `onRefuse` に来るので、`Notice` で伝える
- サーバーでも必ず確かめる。種類はファイルの名前から決まるだけ
- ファイルを送っている間は `UploadList` で見せる。`busy` を渡すと、それ以上は足せなくなる
- 場所が無いなら `FileField`。そこにも落とせる

## components-dropzone--busy

`busy` の間はファイルを足せません。フォーカスはブラウザーのボタンに残ります。

## components-emojipicker

選べる絵文字をすべて見せ、名前で検索できます。

- 絵文字は端末が描く。画像もフォントも配らない。端末に絵がない絵文字は外すので、空の四角は出ない
- 名前と検索語は英語、日本語、中国語の 3 つで、アプリの言語で決まる。ピッカーが初めて表示されるときに読み込み、ピッカーのないアプリは読み込まない
- 検索欄では下矢印キーで絵文字へ移り、Enter で最初に見つかったものを選ぶ。絵文字の中では矢印キーで動き、Home と End で行の端へ移る
- 最近使ったものと肌の色はアプリが持つ。`onRecentChange` と `onToneChange` を使う
- `EmojiButton` はボタンの横にピッカーを開く。`insertAtCaret` は絵文字を入力欄に打ち込む

## components-emojipicker--as-a-reaction

メッセージの下のリアクションです。数の付いたボタンはアプリのもので、`EmojiButton` は新しいリアクションを足します。

## components-emojipicker--in-a-chat-field

チャットの入力欄のバーに置いた例です。`EmojiButton` を `tools` に入れ、`insertAtCaret` でカーソルがあった場所に絵文字を打ち込みます。ピッカーは閉じ、フォーカスは入力欄に戻ります。

## components-emojipicker--japanese

日本語の例です。言語はプロバイダーの言語で決まり、名前、種類、検索が日本語になります。ひらがなでカタカナの語が見つかり、英語の語でも絵文字が見つかります。

## components-emojipicker--recent-and-tone

最近使ったものが先頭に並びます。肌の色は、色を付けられるすべての絵文字に付きます。

## components-errorpage

ページ全体、またはページの一部を出せないときの画面です。

- `kind` で絵と文が決まる。文は `UiProvider` の言語で出て、`title` と中の文を書けばそちらに替わる
- 次に何をすればよいかを書き、`actions` に出口を置く。やり直す、戻る、サインインするなど
- 読む人のせいにしない。コードやスタックトレースは文に入れず、`code` と `details` に分ける。報告する人と調べる人のためのもの
- クライアントの JavaScript が要らない。500 ならサーバーがそのまま送れ、オフラインならサービスワーカーが出せる

## components-errorpage--drawing-alone

`ErrorArt` は絵だけの部品で、自分で組むレイアウトに使います。読み上げソフトには何も伝えないので、横に文を置きます。

## components-errorpage--kinds

`kind` ごとの絵と文です。ツールバーで言語を変えると、ほかの言語の文を読めます。

## components-errorpage--own-content

いつ戻るか、誰に聞けばよいかなど、アプリだけが知っていることは自分の文で書きます。文の中にリンクを置いてもかまいません。

## components-errorpage--part-of-a-page

`compact` はページの一部に使います。ページのほかの所は動いているので、題の `level` はページの題より下にします。使う人の操作のあとに出るなら `alert` を付けると、出たときに読み上げられます。

## components-errorpage--whole-window

`fill` を付けると画面の高さいっぱいになり、文が真ん中に来ます。

## components-errorpage--details

`details` に技術的なメッセージを入れます。畳んだまま出るので、画面は誰にとっても同じに読めます。エラーを報告する人は開いて写せます。

## components-feedback

状況を伝える部品です。

- `Empty`: 何も無い所。「無い」だけで終わらせず、どうすれば出るかを書く。`title`・`icon`・`actions` で、見出しと絵とボタンを足せる
- `ErrorBox`: 失敗の中身。元のメッセージを省かずに見せる。操作の結果として出るなら `alert` を付ける
- `Muted`: 補助の文字。`opacity` で薄くしない
- `Kbd`: 操作の隣に添えるキーボードショートカット

## components-feedback--nothing-found

`title` があるとき、下の文には理由か、することを書きます。それをするボタンは `actions` に置きます。`icon` は目で見るためだけのものです。

## components-fieldset

一緒に答える項目を、見える題でまとめます。中の欄に入ると、題も読まれます。

- `Choices` に見える質問を付けるときも、これで包む
- 1 つの欄だけの説明とエラーは `FormField`、いくつかの欄にまたがるものはここに書く
- ファイルは `FileField`。ボタンと言葉はブラウザーのもので、使う人の言語になる

## components-formfield

フォームの 1 項目です。ラベル・説明・エラーを、入力欄と結びます。

- `children` は入力欄を描く関数。渡される値を、そのまま入力欄に広げる
- `hint` は間違える前に読む説明、`error` は使えない理由と直し方。`error` があると、欄も赤くなる
- 必須の項目は `required` にその言葉（「必須」など）を渡す。`*` だけにしない
- `error` は、出たときに読み上げられる。送って失敗したときは、最初に直す欄へフォーカスも移す
- 続けて並べるときは `Stack` に入れる

## components-frame

自分のページの中に別のページを見せる `<iframe>` です。安全な設定で始まり、中身に合う大きさになり、ページが遅いときや届かないときはそう伝えます。

- `title` は中身を読み上げソフトに伝える。必ず書く
- `src` はアドレス、`html` は独立したページとして見せる HTML。HTML のスクリプトは動かず、外側のページに手が届かない
- 中のページは sandbox に入る。`sandbox` に、できることを並べる
- `fit` はフレームを中のページと同じ高さにする。`ratio` は形を保ち、`pageWidth` は広いページを小さく見せる
- ページは画面に近づいたときに読み込まれる。`poster` があると、押されるまで読み込まない
- `useFrameLink` と `connectParent` で、2 つのページが互いの関数を呼べる

## components-frame--default

HTML を独立したページとして、その高さのまま見せる。

## components-frame--failed

時間内（`timeout`）に届かないページはそう伝えて、もう一度試せるようにする。ここではフレームが中のページのつながるのを待っている（`awaitLink`）が、この HTML はつながらない。

## components-frame--fit-height

`fit` を付けると、フレームは中のページの高さに付いていく。別のオリジンのページは `@soroe/ui/frame` の `connectParent` を呼んで自分の高さを伝える。`minHeight` と `maxHeight` で範囲を決められる。

## components-frame--inside

上のフレームの中のページ。サイドバーには出ない。

## components-frame--link

2 つのページが互いの関数を呼び、答えを受け取る。外側のページの側が `useFrameLink`、中のページの側が `connectParent`。どちらの側も誰の話を聞くかと、相手に呼ばせる関数を書く。

## components-frame--poster

`poster` を付けると、利用者が頼むまで何も読み込まない。

## components-frame--ratio

`ratio` を付けると、フレームはどの幅でも形を保つ。動画や地図と同じ。

## components-frame--scripts

`scripts` は中のページで関数を動かす。関数はアプリで書き、引数と一緒に `frameScript` に渡して作る。ここでは HTML が空のリストで、スクリプトがそれを埋める。`html` のスクリプトは `sandbox` が許したときだけ動く。

## components-frame--smaller

`pageWidth` を付けると、中のページはその幅でレイアウトされ、フレームのほうが狭い所では小さく見える。

## components-frame--themed

`css` は中のページに CSS を入れる。`theme` は、フレームのある場所の色と大きさを `--soroe-*` のプロパティとして中のページに渡す。この HTML は自分の色を持たず、ライトとダークに付いていく。

## components-gallery

画像を格子に並べる部品です。

- どの画像にも、その画像の `alt` を書く
- 押すと 1 枚が大きく表示される。そこからはボタン、左右の矢印キー、指でほかの画像に移れる。Escape か、画像の外を押すと閉じる
- `thumb` には格子用の小さいファイルを書く。大きいファイルは、開いたときにだけ読み込まれる

## components-gallery--shape

`column` で画像の最小の幅を、`ratio` で形を決める。

## components-guide

操作の手順を実際の画面の上で案内します。カードが場所を 1 つずつ指します。

- `target` は CSS のセレクターなので、説明される側の画面は変えなくて済む。開いたダイアログの中のように、あとから現れる場所も指せる
- `action: 'press'` は使う人がその場所を自分で押すまで待ち、`fill` は入力するまで待つ
- ガイドが開いている間も、ページはそのまま使える。Escape か × のボタンで終わる
- 指す場所が見つからなければ、`onMissing` でアプリに伝わる

## components-guide--default

「操作の案内を見る」を押すと始まる。ガイドは使う人と一緒にダイアログの中へ進み、操作が終わるまで待つ。

## components-guide--missing

ガイドを書いたあとに画面が変わり、説明する場所がなくなったとき。2 秒たつと、カードがそのことを伝え、先へ進めるようにする。アプリには `onMissing` で伝わる。

## components-guide--shown

途中の手順。説明している場所の外は暗くなるが、そのまま使える。

## components-guideeditor

実際の画面の上で、コードを書かずに `Guide` の手順を作ります。チームの中でガイドを書く人のための部品です。

- 「手順を追加」を押してから、説明したい場所を押す。Shift を押しながら押すと、メニューやダイアログをいつもどおり開ける
- パネルが出ている間も、ページはそのまま使える。ダイアログを開くと、パネルもその中に移る
- `onChange` には JSON の手順が渡る。保存はアプリが行い、表示は `Guide` が行う。`Guide` はエディターが無くても動く

## components-guideeditor--default

何も無いところから、手順が 1 つのガイドを作って試します。

## components-guideeditor--existing

すでにあるガイドを開いたところです。3 つ目の手順は、ページの中の位置でしか指せていません。そのことをパネルに出します。

## components-guidetips

画面を変えずに、欄やボタンを説明します。ポインターかフォーカスが当たっている間だけ説明が出て、読み上げソフトは欄の名前と一緒に読みます。

- `target` は CSS のセレクター。指す場所は、途中で現れても消えてもよい
- 全員に必要なことは書かない。タッチ画面では、欄に入るまで説明が出ない
- `Guide` が開いている間は出ない
- 欄を自分で書くなら、`FormField` の `hint` か `Tooltip` を使う

## components-image

画像です。

- `alt` は必ず書く。画像に何が写っているかを短い言葉で書く。`''` にするのは、横の文章に画像が何も足さないときだけ
- `ratio` か、ファイルの `width` と `height` を渡す。画像が届いたときにページが動かない
- 読み込み中は箱が灰色になり、読み込めなかったときは `alt` がそこに出る
- `zoom` を付けると、押したときに大きく表示される。Escape、閉じるボタン、画像の外を押すと閉じる

## components-image--own-shape

ファイルの `width` と `height` を渡すと、画像は元の形のまま出て、どこも切れない。

## components-image--fit

`cover` は箱いっぱいに広げて端を切る。`contain` は画像の全体を見せる。

## components-image--caption

`caption` は画像の下の 1 行。`alt` の代わりにはならない。

## components-image--zoom

押すと、窓に入る大きさまで画像が大きく表示される。

## components-image--failed

画像を読み込めなかったときは、その場所に `alt` が出る。`onRetry` を渡すと、もう一度試すボタンも出る。

## components-image--decoded

`decode` は、HEIC や TIFF のようにブラウザーが表示できない形式のための、アプリの側の変換の関数。ブラウザーが表示に失敗したときだけ呼ばれ、ブラウザーが表示できるファイルを返す。

## components-image--own-fallback

`fallback` を渡すと、代わりに別のものを置ける。もう一度試すボタンなどに使う。

## components-inlineedit

その場で入力欄に変わる文字です。ページの題や、行の中の名前に使います。

- 押すか、フォーカスを置いて Enter を押すと始まる。Enter か、欄からフォーカスが出ると保存される。Escape は元の文字に戻す
- `onSave` には新しい文字が渡る。アプリの状態に入れて、そこから送る
- まとめて送るフォームでは `TextField` を使う

## components-inlineedit--empty

文字が無い間は `placeholder` がそこに何が入るかを伝える。

## components-inlineedit--failure

保存している間（`busy`）は、新しい文字がもう出ています。この例では 1 回目が失敗します。元の文字に戻って横に `error` が出て、もう一度始めると、入力した文字が欄に入っています。

## components-installsteps

Web アプリをホーム画面や Dock に追加する手順です。追加の操作がブラウザーのメニューにしかないときに見せます。

- iPhone と iPad ではどのブラウザーでも `ios`、Mac の Safari では `mac` にする。どちらのメニューも、ページからは開けない
- メッセージアプリなど、ほかのアプリの中で開いたページは、たいていインストールできない。`browser` で、ブラウザーで開き直す手順を出す
- Chrome と Edge は、アプリから呼ぶとブラウザーが確認の画面を出す。そこでは `Button` だけで足りる
- メニューの名前は端末の表示に合わせてあり、`UiProvider` の言語で出る
- ボタンで開く `Dialog` に入れる。案内と組み合わせた例は「見本 / インストールできるアプリ」にある

## components-installsteps--inside-another-app

ほかのアプリの中でページが開いたときの手順です。メニューの項目の名前は、アプリによって違います。

## components-keyboard

画面に出るキーボードです。店頭の端末、暗証番号、タッチ画面、ゲームで使います。

- `for` には入力先の欄の id を渡す。文字はカーソルの位置に入り、選んだ範囲があればそこを置き換える。フォーカスは欄に残り、その欄には端末のキーボードが出ない
- `layout` にはキーの配列をデータで渡す。`numberKeys`、`decimalKeys`、`latinKeys`、`kanaKeys` が付いていて、自分の配列も書ける
- 消すキーは押し続けると続けて消す
- ひらがなはそのまま入力する。漢字には変換しない。変換には辞書が要るため
- 本物のキーボードでは Tab でキーに入り、矢印キーでキーからキーへ動く

## components-keyboard--amount

金額の入力。`decimalKeys` には小数点がある。

## components-keyboard--any-field

`for` を渡さないときは、フォーカスのある欄か、最後にフォーカスのあった欄に入力する。

## components-keyboard--hiragana

ひらがな。濁点などは文字のあとに押す。か のあとに ゛ を押すと が になる。

## components-keyboard--own-layout

アプリが自分で書く配列。キーの行を並べ、キーは 1 文字かオブジェクトで書く。

## components-keyboard--pin

数字だけの配列。この欄に入るのは 4 文字までで、それを超えて打った分は入らない。

## components-keyboard--shuffled

`shuffle` を付けると、キーボードが出るたびに数字の場所が変わる。指の動きから暗証番号を読み取られないようにするため。どのキーも自分の数字を読み上げソフトに伝える。

## components-keyboard--without-field

入力欄なしで使う。`onKey` はすべてのキーで呼ばれる。ゲームなどに使える。

## components-layout

並べ方と、まとまりです。

- `Stack`: 縦か横に等しく空ける。部品の側には外の余白を付けない
- `Card`: 1 つのまとまりを囲む。`Card` の中に `Card` を入れない。`title`・`actions`・`footer` で、よくある部分を決まった場所に置ける
- `AspectRatio`: 写真や動画の形を保つ。読み込んだときにページが動かない
- `Heading`: 見出し。大きさではなく、ページの中の深さで `level` を選ぶ

## components-layout--card-parts

題名と、その行の終わりに置く操作と、線の下の補足です。

## components-layout--ratio

箱はどの幅でも 16 対 9 です。中のものは箱いっぱいに広がり、はみ出た分は切れます。

## components-listbox

絵・説明・まとまりのある一覧から選びます。

- `ListBox`: いつも開いている一覧。`multiple` でいくつも選べる。Ctrl（⌘）+A で全部
- `RichSelect`: 閉じておく欄。文字だけの一覧なら、スマホで使いやすい `Select` にする
- どちらも矢印・Home・End と、題の先頭の文字で動く

## components-listbox--open

開いたままの見本。

## components-mediaseek

プレイヤーの線です。音や動画が今どこにあるかを示し、動かせます。`MediaVolume` は音量です。どちらも `useMedia` の値を受け取ります。`useMedia` は、アプリが置いた `<audio>` や `<video>` の状態を伝えます。

- つかんで引いている間は、線と横の時間だけが動く。`onTimeChange` は離したときに 1 回だけ呼ばれるので、途中で音が途切れない
- 矢印キーは `step` 秒（5 秒）ずつ動かす。Home と End は両端へ行く
- 読み上げソフトには時間を言葉で伝える。例: 「3 分 20 秒 のうち 1 分 5 秒」
- 長さが分かるまでは線を動かせず、時間は `-:--` と出る
- `buffered` はファイルをどこまで読み込んだかを線に描く

## components-mediaseek--not-known-yet

長さが分かる前です。場所は同じだけ取るので、ファイルを読んだときに周りが動きません。

## components-mediaseek--remaining

右の端に残りの時間を出します。音楽のプレイヤーでよく使う形です。

## components-mediaseek--volume

ミュートの間は線が 0 になります。音を戻すと、前の音量に戻ります。

## components-mediaseek--with-use-media

`useMedia` と使う例です。`<audio>` はアプリが置き、何が起きたかはフックが伝えます。曲はストーリーの中で作っています。

## components-loading

ページの一部で、中身がまだ届いていないときと、届かなかったときに出す部品です。

- `Loading` は中身が入る場所に置く。すぐ届いたときにちらつかないよう、0.3 秒たってから見える。読み上げソフトにはすぐ伝わる
- `LoadError` は何を読み込めなかったかを伝え、やり直すボタンを出す。ページのほかの所はそのまま使える。ページ全体なら `ErrorPage` を使う
- 取ってきた中身を見せる部品は、同じ 3 つの prop を受け取る。`loading`・`error`・`onRetry`。すでに出ているものは残り、エラーは読み込み中より先に出る
- 保存のような、使う人がした操作の途中には、`Button` の `busy` を使う

## components-loading--in-a-field

`ComboBox` ではリストの中に行が出ます。フォーカスは欄に残るので、矢印で選んでいるものが無い間は Enter でやり直せます。

## components-loading--in-components

どの部品でも prop は同じです。まだ何も無いときは、中身の代わりに行が出ます。すでに出ているものがあれば、それはそのまま残り、行はその後ろに出ます。`empty` が出るのは、読み込み中でもエラーでもないときだけです。

## components-loading--shapes

中身の形が分かっているときは、`Skeleton` で場所を取っておくと、届いたときに周りが動きません。`Skeleton` は何も読み上げないので、言葉は横に置いた `status` 付きの `VisuallyHidden` に、部品全体で 1 回だけ入れます。

## components-loading--with-error

`block` を付けると、まだほかに何も無いカードやパネルの真ん中に出ます。

## components-menu

ボタンから開く操作の一覧です。

- 位置と開け閉め（`hidden`・外側のクリック・Escape）は、開く側が持つ
- 入・切のある項目には `checked` を渡す。メニューは開いたままなので、いくつも続けて変えられる

## components-menubutton

押すと操作の一覧が開くボタンです。開け閉めもキー操作も、この部品が持ちます。

- 項目を選ぶと閉じる。`checked` のある項目は続けて選べるように開いたまま
- 矢印・Home・End・頭文字で動き、Escape か外側のクリックで閉じる
- アイコンだけにするときも、`label` に名前を書く
- `ContextMenu` は同じ一覧を、右クリックなどでコンテキストメニューを求めた場所に開く

## components-menubutton--right-click

同じ操作を、右クリック、長押し、Shift+F10、メニューキーで開く。そこを探さない人もいるので、見える所にも `Menu` を置く。

## components-meter

終わりのある量がいまどれだけかを見せます。空き容量や、使った回数など。

- 作業の進み具合は `Progress`。`Meter` は、増えたり減ったりしながら続くもの
- 色だけに意味を持たせない。多すぎることは `text` にも書く

## components-meter--loading

読み込む前の形です。読み上げは `Spinner` の `label` に任せます。

## components-meter--shapes

文字の行の横に、顔写真の丸と、絵の四角を並べた見本。

## components-miniwindow

スクロールして先を読んでも、ほかのページを開いても、再生を隅で続ける部品です。

- `MiniWindowHost` でページ全体を 1 回だけ囲み、`useMiniWindow().show()` で再生するものを渡し、`MiniWindowSlot` でページの中の置き場所を示す
- 置き場所の半分が画面に見えている間、中身はそこにある。見えなくなると隅へ移り、元の場所に戻す、別の隅へ動かす、大きくする、閉じるのボタンが出る
- 中身は 1 回だけ描かれ、文書の中で動かされないので、動画は最初からにならない

## components-miniwindow--corner

`corner` は最初に置く隅。

## components-navigation

ページの行き先と、いまいる場所です。

- いまのページには `aria-current` が付き、色・太さと、読み上げの両方で分かる
- `label` は、ページの中のほかの `nav` と区別できる言葉にする。「ナビゲーション」は要らない（役割として読まれる）
- `SkipLink` は `body` の先頭に置き、`to` に本文の `id` を書く。Tab キーで最初に出てくる

## components-navigation--icon-only

`compact` を付けると、細い場所のためにアイコンだけを見せます。題はアイコンの名前とツールチップになり、下の階層のページは出ません。
アイコンの無い項目は、題の最初の 1 文字を見せます。

## components-navigation--folded

階層が `max` より多いと、途中の階層はボタンにたたまれる。ボタンを押すとたたまれた階層の一覧が出るので、どの階層にも行ける。

## components-notice

見落としてほしくない 1 文です。関係のある場所の、すぐ上に置きます。

- 色のほかに、絵でも種類が分かる
- 直し方があるときは `actions` にボタンを置く
- 1 文より長いときは `title` を付ける。`onClose` を渡すと閉じるボタンが出る。先に解決が要るものには渡さない
- 「保存しました」のように少しの間だけ出すものは `NoticeArea` に入れる。`NoticeArea` は空のときも置いておく。消すのは使う側で、読む時間を残す（目安は 5 秒以上）
- 失敗の中身をそのまま見せるときは `ErrorBox`

## components-notice--with-title

長めの文の上の `title` と、閉じるボタンです。通知を消すのは使う側で、`onClose` の中で消します。

## components-nowplaying

音楽プレイヤーの大きな画面です。バーから開きます。

- 何も再生していない間は、ジャケットが少し小さくなる
- `lyrics` は歌詞を表示する。歌っている行が明るくなって中央に来る。行を押すとその時間へ移る。`parseLyrics` は `.lrc` ファイルの文字を読む
- `backdrop` は後ろに敷く暗い色。`useCoverBackdrop` はジャケットから、文字が読める暗さの色を作る。色を渡すと、明るいアプリの中でも画面はダークテーマになる
- 次に再生する曲が並び、押すとその曲が始まる
- `usePlayer` は再生中の曲を端末にも伝える。ロック画面やヘッドセットのボタンで、再生、一時停止、曲の切り替えができる
- `AlbumCard` はアルバム、プレイリスト、アーティストのカード。再生のボタンが付く

## components-nowplaying--album-cards

`AlbumCard` をグリッドに並べた例です。アルバム、再生中のアルバム、アーティスト向けの丸い形があります。

## components-nowplaying--lyrics-alone

`Lyrics` だけを、高さを決めた枠に置いた例です。行を押すと、その行が歌っている行になります。

## components-nowplaying--only-the-player

歌詞も次に再生する曲のリストも無いときは 1 列になります。

## components-nowplaying--plain

背景の色を渡さないときは、アプリの色になります。

## components-numberfield

量を入れる欄です。打っても、ボタンや上下の矢印で増減してもよい。

- `min`・`max`・`step` は HTML と同じ。ボタンと矢印は、その範囲を出ない
- 電話番号や郵便番号のように、増減しない番号は `TextField` に `inputMode="numeric"` を付ける
- だいたいでよい値は `Slider`

## components-pageprogress

アプリが別のページへ移る間、ウィンドウの上端を走る線です。

- レイアウトに 1 つだけ置き、ルーターの状態を `busy` に渡す
- 0.3 秒たってから出る。すぐに開くページでは何も出ず、読み上げもしない
- どこまで進んだかは分からないので、割合は見せない。割合が分かるなら `Progress`
- 前のページは残しておく。ページの一部だけを読み込むときは `Loading`

## components-pageprogress--between-pages

次のページが届くまで、前のページが残ります。

## components-pagetools

アプリのページを調べる道具を並べたバーです。寸法を測り、使われているスタイルを確かめ、色を取り、見え方を変えられます。公開前の確認で、デザイナーやレビューする人が使います。

- 「寸法を測る」は、ポインターを重ねた要素の余白と大きさ、ガイド線を引けるルーラーを表示します。ドラッグした長さと、Alt を押しながら指した要素までの距離も測れます
- 「スタイルを見る」は、フォント、色とコントラスト、余白、CSS 変数を表示します
- 「色を取る」は、Chrome と Edge では画面のどの点からでも、ほかのブラウザーでは要素から色を取ります
- 「見え方を変える」は、ダークの配色、大きな文字、少ない動き、印刷用のスタイル、色覚の違う人の見え方などを試します

## components-pagetools--default

道具を選んで、カードの上でポインターを動かします。

## components-pagetools--only-measuring

アプリに要る道具だけを並べます。

## components-picturebutton

ページの一部を画像として保存したり、コピーしたりするボタンです。報告に載せるグラフや、共有するカードに使えます。画像はブラウザーの中で作り、どこにも送りません。

- PNG と WebP はページと同じ見た目です。SVG は図形と文字でできていて、デザインツールで分解できます
- ボタン自体は画像に入りません。ほかにも外したいものがあれば、`data-soroe-no-picture` を付けます
- SVG で表せないものは、保存した後に表示します

## components-picturebutton--default

メニューを開いて、形式を選びます。

## components-picturebutton--one-format

操作が 1 つならメニューは出ません。ボタンを押すとすぐに実行します。

## components-pagination

長い一覧の、ほかのページへの行き先です。

- 中身はリンク。`href` に住所を書くので、新しいタブでも開け、JavaScript が無くても動く
- ページを読み直さずに替えるときは `onChange` も渡す。中身が替わったら、一覧の見出しへフォーカスを移す

## components-passwordfield

パスワードの欄です。打ったものを、ボタンで見られます。

- 貼り付けと、パスワード管理ソフトを止めない（WCAG 3.3.8）。`autoComplete` に、今のものなら `current-password`、新しく決めるなら `new-password` を書く
- 決まり（長さなど）は間違える前に `FormField` の `hint` で伝える
- メールや電話に届く番号は `CodeField`。1 つの欄なので、貼り付けも自動入力もできる
- 新しいパスワードでは、`hint` に入れた `PasswordStrength` が、入力している間の強さを見せる。点数はアプリが出す

## components-passwordfield--strength

新しいパスワードの強さを、言葉と 4 つの段で見せます。言葉が変わると読み上げソフトが読みます。欄はヒントで説明されているので、欄と一緒にも読みます。

## components-playerbar

音楽プレイヤーのバーです。アプリの下に置いたままにします。曲の並びとアプリの `<audio>` は `usePlayer` が持ち、バーはその値を表示します。

- 曲が終わると、シャッフルとリピートに従って次の曲が始まる。リピートのボタンは押すごとにオフ、すべての曲、この曲の順に切り替わる
- 前の曲のボタンは曲の頭に戻す。曲が始まって 3 秒以内なら 1 つ前の曲へ移る
- 幅が狭いときは、曲名、再生、次の曲だけになり、上の細い線で進み具合を示す。狭い幅で使うなら `onOpen` を渡し、残りの操作がある大きな画面を開けるようにする
- 曲がデータを待つ間は、再生ボタンの縁で輪が回る。再生できない曲にはその旨の文とやり直すボタンが出る
- `Cover` は曲やアルバムの四角いジャケット。画像が無いときは音符を描く

## components-playerbar--cannot-play

ファイルを読めないときです。文はバーが持つものか、アプリが `error` に渡したものです。

## components-playerbar--covers

`Cover` だけを置いた例です。画像があるとき、無いとき、アーティスト向けの丸い形です。

## components-playerbar--narrow

スマートフォンでの形です。曲名、再生、次の曲が並びます。ジャケットと曲名を押すと大きな画面が開きます。

## components-playerbar--with-track-list

上に `TrackList` を置いた、アルバムのページの例です。曲を押すとバーで再生が始まります。

## components-popover

ボタンの横に出る、小さい面です。少しの設定や、言葉の説明を入れます。

- 開いていても、ページのほかの場所は使える。外を押すか Escape で閉じて、フォーカスはボタンに戻る
- 場所が無ければ反対側に出て、スクロールしてもボタンに付いていく
- 操作を並べるなら `Menu`、答えるまで進めないなら `Dialog`

## components-popover--open

開いたままの見本。色やはみ出しを、自動の検査でも見る。

## components-progress

待っている間に出します。どこまで進んだか分かるなら `Progress`、分からないなら `Spinner`。

`ProgressCircle` は同じものを輪で描きます。カードや行のように、棒を置く幅が無い所で使います。

すぐ横に「読み込み中」などの文字があるときは、`Spinner` の `label` を省きます。

## components-progress--labelled

`text` を渡すと、ラベルと言葉で書いた値がバーの上に出る。

## components-progress--circle

文字の横に置く小さい輪と、真ん中に値を書ける大きい輪です。

## components-rating

星で付ける評価です。

- 星は 1 つずつがラジオボタン。矢印キーで変えられ、`name` があればフォームで送られる
- `label` に何の評価かを書く。星は「5 のうち 3」のように読まれる
- `readOnly` はほかの人が付けた評価を 1 枚の絵として見せる。3.5 のような値もそのまま描く
- 星だけでは伝わりにくい。数字や評価の件数を横に書く

## components-rating--read-only

見せるだけの評価です。半分の星も描き、値と一緒に 1 枚の絵として読み上げます。

## components-photocamera

端末のカメラで写真を撮ります。レシート、荷物、メーターなどに使います。

- 最初の 1 回は、ボタンを押したあとにブラウザーがカメラの許可を尋ねる
- 使う人が写真を見てから、使うか撮り直すかを選ぶ。`continuous` を付けると、撮るたびに写真を渡し、カメラは映ったままになる
- `onPhoto` で写真がアプリに渡る。中身は `blob` と、その `width` と `height`。部品はどこにも送らない
- ライトのボタンとカメラを切り替えるボタンは、端末にあるときだけ出る
- カメラを使えないときは、理由と次にすることが出る。ファイルを選ぶ欄など、ほかの方法もいつも用意する

このページのストーリーは、見ている人のカメラを使いません。代わりに絵を映します。

## components-photocamera--started

`autoStart` を付けると自動で始まる。ボタンを押して開くダイアログの中で使う。

## components-photocamera--refused

使う人が断ったとき。理由と次にすることがアラートで出る。ほかの文にするには `errors` に渡す。

## components-codescanner

端末のカメラで QR コードとバーコードを読み取ります。チケット、商品、荷物などに使います。

- `onScan` で `text` と `kind` がアプリに渡る。コードは誰でも印刷できるので、アドレスを開く前に中身を確かめる
- 1 つ読み取るとカメラは止まる。`continuous` を付けると、次のコードのために映ったままになる
- `kinds` には、読み取るはずの種類を書く。少ないほど速く読め、読み違いも減る
- Android と Mac の Chrome は自分でコードを読み取れる。iPhone のすべてのブラウザーのような、ほかのブラウザーのために、`loadDetector` で読み取りのライブラリを読み込む。書き方はガイドにある

このページのストーリーは、見ている人のカメラを使いません。代わりにチケットの絵を映します。

## components-codescanner--continuous

`continuous` を付けると、カメラが映ったままになり、商品を続けて読み取れる。

## components-locationbutton

端末の現在地を調べます。近くの店を探すときや、住所を入れるときに使います。

- ブラウザーが使う人に許可を尋ねるのは、ボタンを押したあとだけ。ページを開いただけでは尋ねない
- `onLocate` で位置がアプリに渡る。中身は `latitude`、`longitude`、メートルで表した誤差の `accuracy` など。部品はどこにも送らない
- 現在地が分からなかったときは、理由と次にすることが出る。住所の欄など、ほかの方法もいつも用意する

このページのストーリーは、見ている人の現在地を調べません。代わりに東京駅の位置を返します。

## components-locationbutton--refused

使う人が断ったとき。理由と次にすることがアラートで出る。ほかの文にするには `errors` に渡す。

## components-recorder

マイクから録音します。ボイスメッセージ、メモ、読み上げる答えなどに使います。

- ボタンを押すと始まる。初めてのときは、ブラウザーがマイクを使ってよいかを尋ねる。録音している間は、音の大きさと時間が出る。止めるボタンで終わり、×のボタンで録音を捨てる
- 録音したものは、聞く、録音し直す、消すのどれかができる
- `onRecord` で録音がアプリに渡る。中身は `blob`、`type`、`extension`（iPhone は `m4a`、ほかの多くは `webm`）、`seconds`、`levels`。部品はどこにも送らない
- マイクが使えなかったときは、理由と次にすることが出る

このページのストーリーは本物の音を録音しません。マイクの代わりのものが音の大きさを渡します。

## components-recorder--bars

`Waveform` だけを使うと、音の大きさを時間の順に棒で見せられる。`progress` を渡すと、再生した所までに色が付く。棒そのものは押せないので、再生のボタンは横に置く。

## components-recorder--limited

`maxSeconds` を渡すとその秒数でひとりでに止まり、時間の横に上限が出る。

## components-recorder--refused

マイクが許可されなかったとき。理由と次にすることがアラートで出る。ほかの文にするには `errors` に渡す。

## components-schedule

予定を日と時間の上に並べます。表示は 1 か月、1 週間、1 日の 3 つです。

- 表示する日と表示の種類はアプリの状態に持つ。`onViewChange` がなければ表示は 1 種類で、切り替えも出ない
- 時刻は壁の時計に見えるとおりに `2026-12-22T09:30` と書き、終日の予定は `2026-12-22` と書く。見せたいタイムゾーンの時刻にはアプリで直す
- 同じ時間の予定は横に並ぶ
- `onOpen` は予定を押したとき、`onCreate` は日のボタンか空いている時間を押したときに呼ばれる
- `onMove` を渡すと、予定をつかんで別の日や時刻へ動かせる。Shift と矢印キーでも動かせる。指では、予定の上に少し指を置いてから動かす。新しい時刻はアプリで予定に入れる
- `onResize` を渡すと、予定の下の端をつかんで終わりの時刻を変えられる。Alt と Shift と矢印キーでも変えられる

## components-schedule--day

1 日だけの表示。同じ時間の予定を並べる幅がある。

## components-schedule--japanese

`locale` で、言葉、週の最初の曜日、休みの曜日、12 時間と 24 時間のどちらで書くかが決まる。ここでは日本の 1 週間を、表示を 1 種類だけにして見せている。

## components-schedule--month

それぞれの日の最初のいくつかの予定を見せる。日の数字と残りの件数を押すと、その日の表示に移る。

## components-searchfield

検索の言葉を入れる欄です。

- 言葉があるときだけ、消すボタンが出る。Escape でも消える
- ダイアログの中では、言葉があるうちの Escape は欄だけが使い、ダイアログは閉じない
- 目に見えるラベルを置かないときは `aria-label` を書く。`placeholder` は名前の代わりにならない

## components-segmentedcontrol

少ない中から 1 つを選び、すぐに効かせます。

- 中身はラジオボタン。Tab キーで選んだものに行き、矢印で選ぶ
- 画面を切り替えるのは `Tabs`、5 つより多いときは `Select`、送るまで効かないものは `Choice`
- 1 つだけの入・切は `ToggleButton`。ラベルは押す前も後も同じにする（「太字」。「太字を切る」にしない）

## components-slider

だいたいの値を選びます。ぴったりの値が要るときは `NumberField`。

- 単位は `format` で付ける。見える値と、読まれる値の両方が変わる
- 矢印・Page Up / Down・Home・End で動く。線を押しても動くので、つかんで引けない人も使える
- 2 つの値の間を選ぶのは `RangeSlider`。片方の端はもう片方を越えない

## components-sortablelist

使う人が並べ替える一覧です。やり方は 3 つあります。

- 持ち手をつかんで動かす。Escape でやめる
- 持ち手の上で、上下の矢印と Home・End
- 持ち手を押すと出る、上と下のボタン（つかむのもキーも使えない人のため）

`actions` で、行の右端にボタンやメニューを置けます。

## components-sortablelist--actions

文が長いと折り返し、ボタンは行の右端に残ります。

## components-splitter

2 つの部分と、その間のドラッグできる線です。一覧と、そこで選んだものを並べるときなどに使います。

- `value` は最初の部分が取る広さ。パーセントで書く。アプリの状態に入れておく
- キーでは矢印キーで線が動き、Home と End で `min` と `max` に行く
- `label` には、線が広さを変える部分の名前を書く
- 幅の狭い画面では、分けずに 1 つずつ見せる

## components-splitter--vertical

`vertical` を付けると上下に分かれる。このときは高さを決めておく。

## components-stat

大事な数字を 1 つ、名前と変化と一緒に見せます。

- `value` は読む人の国の書き方で書く（`Intl.NumberFormat`）
- `trend` の矢印は読み上げない。向きは `change` の言葉で伝える
- 増えるのがいつも良いとは限らない。変化が良いか悪いかは `tone` で伝え、色だけに意味を持たせない
- `before` は前の数字を手前に出す。`size="l"` はページの主役になる 1 つの数字に使う

## components-stat--dashboard

`Card` に 1 つずつ入れて並べます。エラーが増えるのは、矢印が上を向いていても悪い変化です。

## components-stat--large

ページの主役になる数字を、前の数字と並べます。読み上げソフトには「前 3.6 h、今 11.5 h」のように両方が伝わります。

## components-stopwatch

時間を 0 から数え上げます。一時停止とラップができます。

- 時間はスタートした時点との差で出す。時計が進んだ回数は数えないので、タブが裏にあっても端末がスリープしても時間は減らない
- `precision` で時間の細かさを選ぶ。秒、10 分の 1 秒、100 分の 1 秒の 3 つ
- `role="timer"` が付いている。読み上げソフトはここに来たときに時間を読む。ラップは 1 つずつ読み上げ、時間が進むたびには読み上げない
- 新しいラップが上に並ぶ。各行に、そのラップにかかった時間とスタートからの時間が出る
- `useStopwatch` は同じものを値で返す。自分で並べるときに使う

## components-stopwatch--seconds-only

秒までで、ラップもありません。作業にかかった時間を見せるときの形です。

## components-stopwatch--with-use-stopwatch

`useStopwatch` と使う例です。描くのはアプリで、時間はフックが持ちます。

## components-swipeactions

操作が後ろにあるリストの行。スマホのアプリでよく見る形です。

- 指で行を横へ押すと操作が出る。行の終わりのボタンでも出るので、マウス、キーボード、スクリーンリーダーではスワイプしなくてよい。Escape で行が元に戻る
- 操作は 1 つから 3 つで、言葉を付ける。取り消せないことは、操作のあとでも `ConfirmDialog` で先に聞く
- 行は、自分のリストの `<li>` に 1 つずつ入れる

## components-swipeactions--open

操作を出したままの見本。色を、自動の検査でも見る。

## components-switch

すぐに効くオンとオフです。あとで送るフォームの中ではチェックボックスを使います。

## components-switch--busy

変更を保存している間の表示です。つまみの上で輪が回り、押しても何も起きません。フォーカスは残ります。

## components-switch--saving

変更のたびにすぐ保存する例です。保存している間に押しても数えられず、終わってから押すと変わります。

## components-table

同じ種類のものを並べて比べる表です。1 件に項目が 1 つしか無いなら、ただの一覧にします。

- `label` に何の一覧かを書く
- 行の名前になるセルは `<th scope="row">`
- 幅が足りないと、表の中だけ横に動く。スマホでは、行の名前がその間も見えたまま残る

## components-table--narrow

スマホでは、最初の列が読める幅を保ち、ほかの列を横に動かしている間も見えたまま残ります。

## components-tabs

同じ場所で表示を切り替えます。いつも 1 つだけ選ばれています。

- 選んだタブの中身は `TabPanel` に入れ、`Tabs` の `id` を `tabs` に渡して結ぶ
- Tab キーで行くのは選んだタブだけ。左右の矢印・Home・End で、ほかのタブを選ぶ
- 幅が足りなければ横にスクロールする

## components-tabs--disabled

今は選べないタブが 1 つある。矢印キーはそのタブを飛ばす。

## components-tabs--own

`Tabs` の引数で足りないときは、`TabList` と `Tab` で組む。

## components-tags

短い言葉の並びです。付いているラベルや、効いている絞り込みなど。

- `onRemove` を渡すと、1 つずつ外せる。外したあと、フォーカスは隣のボタンに移る
- `removeLabel` にはどれを外すかも入れる（「new を外す」）。全部が「外す」だと、聞いて区別できない
- 1 つだけの短い言葉は `Badge`

## components-tags--tones

項目に `tone` を付けると `Badge` と同じ色になる。状態は言葉で伝え、色は同じことをもう一度伝えるだけにする。

## components-text

- `Link`: 文や一覧の中のリンク。ボタンのように見せるなら `ButtonLink`
- `Disclosure`: 読みたい人だけが開く詳しい話。無いと困ることは入れない
- `Highlight`: 文の中の、検索した言葉に印を付ける
- `RelativeTime`: ある時刻を、今からどれだけ離れているかで書く。言葉はその言語のもの。指すと正確な日時が出る

## components-text--found

大文字と小文字は区別しません。いくつかの言葉に一度に印を付けられます。

## components-text--times

ここでは `now` から数えているので、いつ見ても同じです。`now` が無いときはブラウザーの時計から数え、時間が経つと言葉も変わります。

## components-textfield

1 行の入力欄です。`<label>` と `id` で結ぶか、`aria-label` で名前を付けます。

`invalid` は、使えない値のときに付けます。理由は欄の近くに文字でも書きます。

## components-textfield--before-and-after

`before` と `after` で、欄の中にアイコンや単位や数文字を置く。そこを押しても欄にフォーカスが移る。読み上げソフトは単位を欄の名前と一緒に読まないので、単位は欄の名前にも入れる。

## components-timeline

起きたことを、線に沿って順に並べます。

- 順序のあるリストなので、全部でいくつあり、いま何番目かが読み上げられる
- `tone` と `icon` は目で見るためのもの。同じことを `title` の言葉でも伝える
- `time` は文字。日付か `RelativeTime` を渡す
- いま進めている作業の手順には `Steps`

## components-timeline--with-icons

種類の違う出来事には点の中のアイコンと色を付けられます。

## components-timer

`duration` 秒から数え下ろします。輪が残りの時間を示します。

- 一時停止できる。最初に戻すことも、時間を足すこともできる（足すのは `extendBy` 秒。省くと 1 分）
- 終わりは時計の上の 1 つの時点で、時計が進んだ回数ではない。そのため、裏にあるタブでも時間どおりに終わる
- `onDone` は時間になったときに 1 回呼ばれる。音や通知はアプリが出す
- `role="timer"` が付いている。読み上げソフトには残り 10 分、5 分、1 分、30 秒、10 秒のときと、時間になったときに知らせる。1 秒ごとには知らせない
- 輪は 1 秒ごとに段で動く。動きを減らす設定の人には滑らかに動かさない
- `useTimer` は同じものを値で返す。自分で並べるときに使う

## components-timer--long

1 時間以上のときは、時間の桁も出ます。

## components-timer--time-up

時間になったときです。輪は空になり、`onDone` が呼ばれ、読み上げソフトにも知らせます。

## components-timeselect

時刻、または年と月を、ブラウザーの一覧から選びます。

- `TimeSelect` は `min` から `max` までの時刻を `step` 分おきに並べる。営業時間や予約の枠に使う。分単位で自由に決める時刻には `TimeField`
- `MonthSelect` は月の一覧と年の一覧。カードの有効期限の月などに使う。日まで選ぶなら `DatePicker`
- 値はどの言語でも `09:30` と `2026-03`。一覧の言葉は `locale` に合わせて変わる

## components-timeselect--month

`MonthSelect`。月と年の両方を選ぶまで、値は undefined になる。

## components-timeselect--none-chosen

`placeholder` を渡すと、最初は何も選ばれていない。

## components-toast

終わったことを、少しの間だけ知らせます。`Toasts` でアプリを囲むと、中のどこからでも `useToast()` で出せます。
一覧を自分で持つときは、`NoticeArea` の中に `Toast` を並べます。

- ポインターやフォーカスが乗っている間は、時間が止まる
- `actions` があるものと `danger` は、閉じるまで消えない。読み終える前や、ボタンに着く前に消えると困るから
- 見逃すと困ることは、画面にも残す

## components-toast--from-anywhere

どこからでも出す。`Toasts` はアプリに 1 つだけ置きます。

## components-toolbar

ツールバーの部品です。

- `ToolButton` はアイコンだけ。`label` にはショートカットも添える（`Zoom in [⌥ +]`）
- 1 つ選ぶなら `ToolSelect`、いくつも選ぶなら `ToolMenu`。`MenuField` で、チェックボックスの下に欄を置ける
- `ToolButton` に無い属性（`aria-expanded` など）が要るときは `Tool`。大きさは同じで、中身はアイコンだけ
- 役割の違うまとまりの間にだけ `ToolSeparator` を置く

## components-toolbar--fields

チェックボックスの下に欄を並べるとき。選んでも閉じないので、いくつも続けて変えられる。

## components-toolbar--icon-only

ときどき変えるだけのものは `iconOnly`。値は名前とツールチップにあり、選んでいる間は色が付く

## components-tooltip

操作するものに、言葉を少し足します。ポインターを乗せるか、キーボードで行くと出ます。

- 無くても使えることだけを書く。タッチの画面では出ないことがある
- 出た言葉の上へポインターを動かしても消えない。Escape で消える
- アイコンだけのボタンの名前は `IconButton` の `label` がそのまま出すので、これは要らない
- `HoverCard` は同じ出し方で、リンクの下にカードを出す。リンク先の予告に使う

## components-tooltip--card

リンクの下に出る予告。タッチの画面と読み上げソフトにはカードが出ないので、中身はどれもリンク先のページにも置く。

## components-tooltip--open

出たままの見本。色やはみ出しを、自動の検査でも見る。

## components-tracklist

アルバムやプレイリストの曲のリストです。

- 曲を押すか Enter キーを押すと再生する。ポインターを乗せると、番号が再生の印に変わる
- `current` はプレイヤーにある曲に印を付ける。`playing` を渡すと印の棒が動き、読み上げソフトには「再生中」と伝わる
- `disabled` の曲は表示されるが押せない。まだ公開されていない曲に使う
- `covers` は番号の代わりに小さなジャケットを出す。いろいろなアルバムの曲が並ぶプレイリストに向く
- `loading`、`error` と `onRetry`、`empty` は、ほかのリストと同じ状態を表す

## components-tracklist--covers

番号の代わりに小さなジャケットを出します。

## components-tracklist--empty

まだ曲が入っていないプレイリストです。

## components-tracklist--failed

曲を取得できなかったときです。

## components-tracklist--loading

曲を取得している間です。線は少し待ってから出るので、すぐに返事が来たときは何も出ません。

## components-tree

フォルダーのように、中に中があるものです。

- 右の矢印で開いて中へ、左の矢印で閉じて外へ。上と下、Home と End、題の先頭の文字でも動く
- Tab キーで止まるのは 1 か所だけ
- ページの行き先を並べるだけなら `NavList`
- 行の中身は `children` で描ける。リンクやボタンを置くと、Enter で最初の 1 つが押される
- 何千行あってもよい。見える分を先に出し、残りはすぐ後から足す。ページ内検索でも見つかる
- 開いたときに中身を取ってくるフォルダでは、項目の `loading` と `error` で様子を伝える

## components-tree--on-demand

開いたときに中身を取ってくるフォルダです。`onExpand` には、開いたフォルダの id が渡ります。中身が届くまでは `children: []` と `loading` を、取ってこられなかったときは `error` を渡します。失敗を伝える行へは矢印キーで行けて、そこで Enter を押すと `onRetryItem` が呼ばれます。

## components-treeselect

ツリーから 1 つを選びます。ファイルの移動先のフォルダなどに使います。

- ツリーは欄の下に開く。選ばれているものまでの道は開いた状態で出る
- キーは `Tree` と同じ。矢印キーで動いて開き、Enter で選び、Escape で閉じる
- `leavesOnly` を付けると、中にほかの項目を持つ項目は開閉するだけになる
- 平らな一覧には `RichSelect` か `Select` を使う

## components-treeselect--leaves-only

まだ何も選ばれていない。選べるのは、中にほかの項目を持たない項目だけ。

## components-uiprovider

アプリのいちばん外に 1 つ置きます。中の部品ぜんぶに、言葉・国・テーマが届きます。

- 中から変えるときは `useUi()`。`{ locale, theme, setLocale, setTheme }` が返る
- テーマは CSS の変数だけで変わるので、部品は描き直さない。言葉は使っている部品だけを描き直す
- `words` は部品が自分で言う言葉（「閉じる」「次の月」）。英語は入っていて、ほかは `{ ja, 'zh-Hans': zhHans }` のように要るものだけ渡す
- 用意のない言葉は同じ形で書いて渡す（`{ fr: { close: 'Fermer' } }`）。足りないところは英語になる
- 選んだものを次も使うなら、`onChange` で受けて保存し、次に `locale` と `theme` で渡す
- `theme="system"` は、端末の設定に合わせる
- 中にもう 1 つ置くと、そこだけ変えられる。置かなくても部品は動く（ライトで、言葉はページの `lang`）

## components-uiprovider--nested

中にもう 1 つ。渡した国だけが変わり、テーマは外のまま。向きも国に合わせて右からになる。

## components-uploadlist

選ばれたファイルの一覧です。`DropZone` か `FileField` の下に置きます。

- `busy` と、0 から 1 までの `progress` を渡すとバーが出る。`progress` が無ければ輪が回る
- `error` には、ファイルが届かなかった理由を書く。`onRetry` を渡すと、送り直すボタンが出る
- `done` を渡すと、届いたファイルにチェックが付く。まだ送っていないファイルには渡さない
- `onCancel` は送っている途中のファイルを止め、`onRemove` は一覧から外す
- 届いたものと失敗したものは、読み上げソフトに 1 回だけ伝わる。送るのはアプリで、この部品は何も送らない

## components-uploadlist--default

大きさが分かっていて送っている途中のもの、大きさが分からないもの、失敗したもの、届いたものを並べています。

## components-uploadlist--with-drop-zone

`DropZone` と一緒に使う例です。先に選んだファイルを送っている途中でも、ファイルを足せます。

## components-video

自前のボタンを持つ動画の部品です。どのブラウザーでも同じ見た目になります。

- ボタンは画面の下に出たままになる。再生、10 秒戻す・進める、時間の線、音量、速度、全画面がある。字幕、ブラウザーの小さいウィンドウ、シアター表示は使えるときに出る
- キーは動画サイトと同じ。スペースか K、J と L、矢印、M、F、C、数字、`<` と `>`
- `sources` にいくつかの形式を書くと、ブラウザーは再生できる最初のものを再生する。どれも再生できないときは、形式の名前を伝えて、ファイルをダウンロードできるようにする

## components-video--captions

`tracks` は WebVTT の字幕。メニューか C キーで表示できる。

## components-video--theater

`onTheaterChange` を渡すと、シアター表示のボタンが出る。幅を広げるのはページの側で、ここでは外側の箱の幅の上限を外している。

## components-video--cannot-play

どのブラウザーも再生できない形式の例。形式の名前を伝えて、ファイルをダウンロードできるようにする。

## components-virtuallist

何千件もの一覧を、見えている分だけ描きます。

- 高さはどの行も同じ（`itemHeight`）
- ブラウザーのページ内検索では、見えていない行が見つからない。絞り込む欄を付ける
- 数百件までなら、ふつうの一覧のほうがよい
- 何件のうちの何番目かは読み上げソフトに伝わる

## components-voicecall

アシスタントや人との、声での会話です。どちらの番か、声に合わせて動く形、話している内容の文字、ミュートと終了のボタンを見せます。

- `state` はどちらの番かを表す。`listening` は使う人が話せるとき、`thinking` は答えを作っているとき、`speaking` は答えが聞こえているとき。`level` は今聞こえている声の大きさ
- `caption` は話している内容の文字。聞こえない人や、うるさい場所にいる人が読む
- 状態は、変わったときに読み上げソフトへ伝わる。字幕は伝えない。声がそのまま話しているため
- 部品は見せるだけ。マイクを開く（`useMicrophone`）、音をサーバーやモデルに送る、答えを再生する、の 3 つはアプリがする。`level` に渡す値は `useVoiceLevel` でストリームから測れる

このページのストーリーは何も聞かず、何も話しません。台本が状態を動かします。

## components-voicecall--refused

マイクが許可されなかったとき。`error` に理由を書く。ボタンでもう一度始められる。

## components-voicecall--states

`VoiceOrb` だけを、状態ごとに並べたもの。`listening` は輪、`speaking` は塗った丸なので、色が無くても見分けられる。横に状態を書いた文字が無い所では `label` を付ける。

## components-voicecall--transcript

ここまでに話した内容は、チャットのメッセージとして下に置く。答えは、聞こえている間は字幕として出る。

## charts-barchart

量を横に並べて比べます。`data` の 1 行ごとに、棒のまとまりを 1 つ描きます。

- ポインターを棒のまとまりに載せると数字が出る。スクリプトは使わない。同じ数字は「データの表」にもあり、読み上げソフトはこの表を読む
- 系列は 8 色のチャートの色を順に使う。名前は凡例に出るので、色だけに意味を持たせない
- `@soroe/ui` とは別のパッケージ `@soroe/charts` に入っている

## charts-barchart--grouped

2 つの系列はまとまりの中で横に並びます。どちらがどれかは凡例に出ます。

## charts-barchart--stacked

`stacked` を付けると、系列は 1 本の棒の部分になります。棒の高さは合計です。

## charts-barchart--below-zero

0 より小さい数は 0 の線から下に伸びます。`format` で金額として書いています。

## charts-barchart--many-rows

行が多いと棒は細くなり、名前は一部だけを書きます。幅が狭い所では、さらに減ります。数の無い行には棒がありません。

## charts-barchart--loading

数を取ってきている間は、チャートが入る場所に `loading` の言葉が同じ高さで出ます。すでに出ている行は残り、言葉はその下に出ます。

## charts-barchart--failure

`error` で何が届かなかったかを伝えます。`onRetry` を渡すと、やり直すボタンが出ます。

## charts-linechart

順に並んだものに沿って、数がどう変わるかを見せます。多くは時間です。系列ごとに線を 1 本描きます。

- ポインターのある位置の数字が全部の系列について出る。スクリプトは使わない。同じ数字は「データの表」にもあり、読み上げソフトはこの表を読む
- 軸は 0 から始まる。変えるなら `min` に書く
- 訪問数と割合のように大きさの違う 2 つは、2 つのチャートに分ける。値の軸は 1 本だけ

## charts-linechart--area

系列が 1 つのときの `area`。0 の線まで薄く塗ります。

## charts-linechart--gaps

数の無い行では線が切れます。間の値を作って埋めることはしません。行が多いと、名前は一部だけを書きます。

## charts-linechart--percent

`min` と `max` で軸の端を決め、`format` で数の書き方を決めます。ここではパーセントです。

## charts-sparkline

並んだ数の形を、単語ほどの大きさで見せます。数字のタイルや表で、いまの数字の横に置きます。

- 軸もホバーも無い。何を表すかを `label` に言葉で書く。読み上げソフトに届くのはそれだけ
- いちばん小さい値からいちばん大きい値までを描くので、伝わるのは向きで、大きさではない
- `@soroe/ui` とは別のパッケージ `@soroe/charts` に入っている

## charts-sparkline--area

`area` を付け、チャートの色の別の 1 つにした見本。

## charts-sparkline--in-stats

`Stat` の数字の下に置いた見本。それぞれ `Card` に入れています。

## markdown-markdown

Markdown で書いた文章を Soroe UI の見た目で表示します。CommonMark に加えて、GitHub の表、タスクリスト、打ち消し線、記号なしのリンクを読みます。

- 誰が書いた文章でも安全。文章の中の HTML は書いたとおりに出て、実行されない。リンクと画像の行き先は、ウェブ、メールアドレス、電話番号、自分のサイトだけ
- サーバーが書いた HTML だけで出来上がる。React ではサーバーコンポーネント
- `@soroe/ui` とは別のパッケージ `@soroe/markdown` に入っている

## markdown-markdown--table-and-tasks

表は列ごとの揃え方を指定でき、置かれた場所より広いとその場でスクロールします。タスクのチェックボックスは済んだかどうかを示します。押せません。

## markdown-markdown--from-anybody

訪れた人が書いたコメントの見本。`headingLevel` を付けると、コメントの `#` はページの見出しより下の見出しになります。`breaks` を付けると改行がそのまま残り、`images={false}` にすると画像はリンクだけになり、`newTab` を付けるとリンクを開いてもページが残ります。スクリプト、スクリプトを動かそうとする画像、`javascript:` へのリンクは文字になるだけです。

## examples-sign-in-sign-in

コピーして使う画面の見本です。Soroe UI の部品だけで組んであり、CSS は書いていません。実際のログインの処理はしません。
元のコードは `packages/ui-catalog/stories/auth/` にあります。

- `autoComplete` は `username` と `current-password` なので、パスワード管理ソフトが両方を入力できる。貼り付けも止めない（WCAG 3.3.8）
- メールアドレスが違うときも、パスワードが違うときも、同じ文を出す。誰がアカウントを持っているかは、この文からは分からない
- 送信中は欄を読めるが変えられない。ボタンは回る
- 外部サービスの絵はアプリが渡す。Soroe UI には 1 つも入っていない

## examples-sign-in-sign-in--other-ways

フォームの下に、外部サービスとパスキーを並べます。

## examples-sign-in-sign-in--mistakes

入力していない欄はそれぞれの欄の下で伝えます。フォーカスはその最初の欄に移ります。

## examples-sign-in-sign-in--sign-in-failed

サーバーが断ったときです。2 つのどちらが違ったのかは伝えません。

## examples-sign-in-sign-in--too-many-tries

何度も間違えたあとです。どれだけ待つかを伝え、待たずに済む方法も示します。

## examples-sign-in-sign-in--try-it

全部の画面をつなげたものです。サーバーは作りものです。`aoi@example.com` とパスワード `correct horse` でログインし、
コード `123456` を入力してください。

## examples-sign-in-sign-up

新しいアカウントを作る流れを、フォームから最初の質問まで並べます。登録、メールを待つ画面かコードの入力、招待からの参加、最初の設定です。

- すでにアカウントがあるアドレスも、フォームでは断らない。次の画面は同じで、メールがそのことを伝える
- `autoComplete` は `name`、`email`、`new-password`
- 利用規約は、利用者が自分で入れるチェックボックスにする。先に入れておかない

## examples-sign-in-sign-up--check-your-email

メールのリンクが押されるのを待つ画面です。

## examples-sign-in-sign-up--email-code

メールのコードをここに入力する形です。メールを別の端末で読むアプリに向きます。

## examples-sign-in-two-step-verification

ログインの 2 つ目の確認です。アカウントが持てる方法を全部並べます。認証アプリのコード、SMS やメールのコード、
パスキーやセキュリティキー、予備のコードです。

- コードは `autoComplete="one-time-code"` の付いた 1 つの欄。スマートフォンがメッセージのコードを出し、貼り付けもできる。覚えることも、写して打つことも要らない（WCAG 3.3.8）
- どの画面にも別の方法へ進む道があり、その先にアカウントを取り戻す道がある
- 「この端末では求めない」は、利用者が入れるまで外れている
- QR コードと予備のコードで 2 段階認証を有効にするのは、設定の画面

## examples-sign-in-two-step-verification--default

認証アプリのコードです。

## examples-sign-in-two-step-verification--text-message

SMS で送ったときです。送り先は番号の大部分を隠して示し、もう一度送るボタンを付けます。

## examples-sign-in-two-step-verification--wrong-code

コードが違うか、古かったときです。欄は空に戻り、フォーカスがあります。

## examples-sign-in-two-step-verification--passkey-failed

ブラウザーのウィンドウを閉じたときと、キーがこのアカウントのものではないときです。

## examples-sign-in-two-step-verification--choose-a-way

このアカウントが設定した方法だけを出します。

## examples-sign-in-company-sign-in

会社のログインページを通るログイン（シングルサインオン）です。会社のメールアドレスからそのページへ行き、戻ってくるまでを並べます。

- どこへ進むかはアドレスだけで決まるので、アドレスを先に聞く
- 会社が自社のページだけを認めているときは、試せるパスワードの欄を出さない
- 会社のページがログインさせずに利用者を戻したとき、利用者が自分で直せることはほとんどない。画面は誰に聞けばよいかを伝え、会社のページの答えを管理者のために残す

## examples-sign-in-company-sign-in--email-first-of-all

最初はアドレスだけを聞きます。そのあとサーバーがパスワードへ進むか会社へ進むかを決めます。

## examples-sign-in-company-sign-in--only-through-company

アドレスが、自社のページからのログインだけを認める会社のものだったときです。

## examples-sign-in-password-reset

パスワードの再設定を、頼むところから終わりまで並べます。頼む、メールを送った、新しいパスワードを決める、終わった、
リンクがもう使えない、の 5 つです。

- 「メールを送りました」はどのアドレスにも同じ文を出す。そうしないと、頼むだけで誰が利用者かを調べられる
- 新しいパスワードは 1 回だけ入力する。欄の中のボタンで見られる
- 欄は `new-password` で、アドレスも `username` としてフォームに入っている。パスワード管理ソフトは新しいパスワードを作ると申し出て、正しいアカウントに保存する
- 決まりは長さだけで、間違える前に伝える。強さは入力している間に出る

## examples-sign-in-password-reset--new-one-refused

サーバーが断ったときです。短すぎるか、流出したものとして知られています。

## examples-sign-in-password-reset--link-expired

リンクが使用済みか、1 時間より古いときです。新しいリンクを頼むフォームの上で伝えます。

## examples-sign-in-accounts-and-sessions

1 つの端末に複数のアカウントがあるときの画面と、セッションに起きることの画面です。アカウントを選ぶ、一覧から外す、
ログインしたまま切り替える、チームを選ぶ、もう一度ログインする、ログアウトした、止められた、を並べます。

- 一覧のアドレスは大部分を隠す。ほかの人も使うパソコンで、次の人に誰が使ったかを読ませないため。端末を共有するのがふつうの場所では、一覧を残さない
- 行のボタンは 1 つで、名前に人が入る。「続ける 田中 葵」のように読み上げる
- もう一度ログインするときはパスワードだけを聞き、作業の内容が残っていることを伝える

## examples-sign-in-accounts-and-sessions--switch

アプリの中です。バーにあるアカウントのメニューから、ログアウトせずに別のアカウントへ移ります。

## examples-sign-in-accounts-and-sessions--sign-in-once-more

しばらく操作がなくて、ログアウトしたあとです。

## markdown-markdowneditor

Markdown を書く欄です。プレビューは `Markdown` が描きます。

- ふつうの文字の欄なので、日本語や中国語などの入力方式がほかの欄と同じに動く。元に戻す操作、スペルチェック、音声入力も同じ
- ボタンは選んだ所の前後か行の先頭に Markdown の記号を書き、もう一度押すと記号を消す。太字、斜体、コード、リンクにはショートカットがある
- リストの中で Enter を押すと次の項目が始まり、空の項目で Enter を押すとリストが終わる
- ボタンの列には Tab キーで 1 回だけ止まる。ボタンの間は矢印キー、Home、End で動く

## markdown-markdowneditor--preview

プレビューは、あとで `Markdown` が表示するのと同じ見た目で文章を出します。`viewer` には、表示する場所と同じ props を渡します。プレビューを開いている間は欄が隠れ、入力した文章は残ります。

## markdown-markdowneditor--in-a-form

`FormField` の中に置いた見本。`FormField` がラベル、ヒント、エラーの文を付けます。`name` を付けると、文章がフォームと一緒に送られます。

## markdown-richtexteditor

仕上がりの見た目のまま文章を書く欄です。太字は太字で、リストはリストで表示されます。アプリが受け取るのは `MarkdownEditor` と同じ Markdown なので、書いた文章は `Markdown` で表示できます。

- 日本語や中国語などの入力方式で書ける。変換の途中で押したキーは、書式のショートカットとして扱わない
- 行の先頭に `#`、`-`、`1.`、`>`、`[ ]` のどれかと空白を書くと、Markdown と同じようにその種類の行になる
- ボタンはカーソルのある場所の書式を示す。太字、斜体、コード、リンクにはショートカットがある
- ボタンの列には Tab キーで 1 回だけ止まる。欄の中で Tab キーを押すと欄から出る
- ほかの部品とは別のパス `@soroe/markdown/react/rich` から import する。編集の仕組みを読み込むのは、この欄を使うページだけ

## markdown-richtexteditor--kept-as-written

表のように、このエディターが自分では書かない Markdown は、書かれたままの文字で破線の枠の中に残ります。枠の中は文字として直せます。何も失われません。

## markdown-richtexteditor--in-a-form

`FormField` の中に置いた見本。`FormField` がラベル、ヒント、エラーの文を付けます。`name` を付けると、Markdown がフォームと一緒に送られます。

## 3d-modelviewer

3D モデルをアプリの見た目で表示します。読者はモデルを回し、近くから見られます。開けるのは GLB と glTF、VRM、STL、OBJ、PLY、3MF です。

- `@soroe/ui` とは別のパッケージ `@soroe/model` に入っている。モデルを読んで描くのは three.js で、アプリが `three` を一緒にインストールする。three.js は最初のモデルが現れたときに読み込まれる
- `label` に何のモデルかを書く。読み上げソフトは絵を読めないので、`label` と、回すたびに今どこから見ているかを伝える
- ドラッグで回し、Shift を押しながらか右ボタンでのドラッグで動かす。ある場所を 2 回押すと、そこを中心に見る。ホイールはモデルを押すまではページを動かし、押したあとは拡大と縮小に使う
- 矢印キーで回し、Shift を押しながらの矢印キーで動かす。`+` と `-` で拡大と縮小、Home で最初の向きに戻る
- ファイルの中のアニメーションはボタンで始まる。自分から動くのは VRM の人物だけで、一時停止のボタンで止まる。動きを減らす設定の人には動かさない

## 3d-modelviewer--front

`view` には向きの名前か、自分で決めたカメラ `{ turn, tilt, distance, target }` を渡します。

## 3d-modelviewer--for-printing

STL には色も単位も無く、z が上です。モデルが横倒しになるときは `up` で直します。

## 3d-modelviewer--point-cloud

面の無い PLY は点の集まりです。スキャナーがこの形で書き出します。

## 3d-modelviewer--details

バーの端のボタンを押すと、形式と大きさ、三角形と点の数が出ます。

## 3d-modelviewer--avatar

VRM は人物のファイルです。`vrm` で `@pixiv/three-vrm` を渡すと、人物が呼吸とまばたきをし、髪が揺れます。バーの一覧で表情を変えられます。詳細には作者と利用条件が出ます。

## 3d-modelviewer--with-comments

`comments` を渡すと、モデルの上の場所にコメントを付けられます。一覧のプラスのボタンを押してから、場所を押します。モデルを回しても印は付けた場所にあり、裏側に回ると薄くなります。コメントを選ぶと、付けたときの向きに戻ります。新しいファイルでその場所にモデルの面が無くなったコメントは、そのことを示して一覧に残ります。

## 3d-modelviewer--loading

モデルが届くまでの表示です。

## 3d-modelviewer--failure

モデルではないファイルです。

## components-comments

どんな種類のファイルのビューアーにも使える、ファイルへのコメントです。ファイルの中に印を付け、横の一覧に返信も並べます。

- `PdfViewer` にはすでに入っていて、`comments` を渡すだけで使える。こちらは、自分で作ったビューアーに入れるためのもの
- 選んでいるコメントと書きかけの場所は `useComments` が持つ。`CommentArea` でファイルを囲むと一覧が出る。`CommentToggle` は一覧を開くボタン、`CommentPin` は場所の印、`CommentOffer` は選んだ文字の横に出すボタン
- コメントを保存するのはアプリ。`comments` の関数は Promise を返してよい。その間ボタンは待ち、失敗しても書いた文章は入力欄に残る
- `onAdd` や `onReply` などを渡さなければ、読むだけになる

## components-comments--on-a-picture

画像の上のピンです。押すと、一覧でそのコメントが開きます。

## components-comments--new-comment

プラスのボタンを押すと、先に場所を聞かれます。画像の上を押すか、キーボードなら案内の横のボタンで決めます。

## components-comments--only-to-read

`threads` だけを渡すと、コメントは読めますが、何も書き込めません。

## components-comments--beside-selected-text

ファイルの中で文字を選んだときに、その横に出すボタンです。

## pdf-pdfviewer

PDF をページの中に、アプリの見た目で表示します。ページをスクロールし、めくり、拡大でき、文字を選んでコピーできます。ファイルを保存するボタンも付けられます。

- `@soroe/ui` とは別のパッケージ `@soroe/pdf` に入っている。ファイルを読むのは pdf.js で、アプリが `pdfjs-dist` を一緒にインストールする。pdf.js は最初のビューアーが現れたときに読み込まれる
- `label` に何のファイルかを書く。ページの文字は本物の文字なので、読み上げソフトが読む
- 高さは `className` で決める。描くのは見えているページだけなので、長いファイルも短いファイルと同じくらい軽い
- PDF の中のスクリプトは決して動かない。フォームにも入力できない

## pdf-pdfviewer--download

`download` を付けると、ファイルを保存するボタンが出ます。文字列を渡すと、保存するファイルの名前になります。

## pdf-pdfviewer--whole-page

`zoom="page"` にすると、1 ページ全体が一度に見えます。数を渡すと倍率になり、1 が 100% です。

## pdf-pdfviewer--japanese

フォントを埋め込んでいない日本語のファイルです。pdf.js の `cmaps/` が要るので、`assets` でその場所を渡しています。文字は読者の端末にある日本語のフォントで描きます。

## pdf-pdfviewer--long-file

500 ページのファイルです。ページ番号を入れると、どのページにもすぐに移動できます。

## pdf-pdfviewer--thumbnails

バーの最初のボタンを押すと、ページの小さな絵が並んだ列が出ます。`thumbnails="open"` なら列は最初から出ています。絵を押すとそのページへ移動し、矢印キーで列の中を移動できます。

## pdf-pdfviewer--search

虫めがねのボタンか、ビューアーの中での Ctrl+F と ⌘F で、ファイル全体を検索します。描いていないページも検索します。Enter で次の場所へ、Shift+Enter で前の場所へ進みます。

## pdf-pdfviewer--links

ファイルの中のリンクは使えます。ファイルの中のページへのリンクはそのページへ移動し、Web のアドレスとメールのアドレスへのリンクは別のタブで開きます。ほかの種類のアドレスと、リンクが実行するものは外します。`links={false}` ですべてのリンクを外せます。

## pdf-pdfviewer--with-comments

`comments` を渡すと、文章、場所、ページ全体にコメントを付けられます。文字を選んで「コメント」を押すか、一覧のプラスを押します。コメントを保存するのはアプリです。新しいファイルに替えると同じ文章を探し直し、無くなっていたコメントは、そのことを示して一覧に残します。

## pdf-pdfviewer--loading

ファイルが届くまでの表示です。最初の 0.3 秒は何も出しません。すぐに届くファイルで表示が一瞬だけ出るのを避けるためです。

## pdf-pdfviewer--failure

PDF ではないファイルです。「もう一度試す」ボタンが出ます。

## office-docxviewer

Word のファイルを、ページの中で読めるように表示します。見出し、文章、箇条書き、表、画像、注を、場所の幅に合わせた 1 枚の長い紙に並べます。

- `@soroe/ui` とは別のパッケージ `@soroe/office` に入っている。ファイルはブラウザーの中でこの部品が読む
- 印刷したページの写しではない。行とページの切れ目は Word と違い、ヘッダーとフッターは表示しない
- `label` に何のファイルかを書く。見出し、リスト、表は本物の要素なので、スクリーンリーダーで順にたどれる
- マクロは決して動かず、ファイルの外にあるものは取りに行かない

## office-docxviewer--download

`download` を付けると、ファイルを保存するボタンが出ます。文字列を渡すと、保存するファイルの名前になります。

## office-docxviewer--with-comments

`comments` を渡すと、文章と段落にコメントを付けられます。文字を選んで「コメント」を押すか、一覧のプラスを押してから段落を押します。コメントを保存するのはアプリです。新しいファイルに替えると同じ文章を探し直し、無くなっていたコメントは、そのことを示して一覧に残します。

## office-docxviewer--japanese

日本語の契約書で使う「第一条」のような番号と、漢字のルビです。

## office-docxviewer--failure

Word のものではないファイルです。もう一度試しても同じ結果になるので、そのためのボタンは出ません。

## office-xlsxviewer

Excel のファイルを、ページの中で読めるように表示します。値は Excel と同じ書き方で出し、色、罫線、セルの結合、固定した行も表示します。

- `@soroe/ui` とは別のパッケージ `@soroe/office` に入っている。ファイルはブラウザーの中でこの部品が読む
- 数式はファイルに保存されている結果を表示する。計算はしない
- グラフ、画像、条件付き書式の色は表示しない。グラフや画像があるシートでは、下にそのことを書く
- 矢印キーでセルを移動し、Ctrl+C か ⌘C で選んだセルをコピーする

## office-xlsxviewer--download

`download` を付けると、ファイルを保存するボタンが出ます。文字列を渡すと、保存するファイルの名前になります。

## office-xlsxviewer--with-comments

`comments` を渡すと、セルにコメントを付けられます。セルを選んで表の下のボタンを押すか、一覧のプラスを押します。コメントを保存するのはアプリです。新しいファイルに替えると行ごと探し直します。値が変わっていたコメントは、そのことを示して一覧に残します。

## office-xlsxviewer--japanese

ファイルの指定どおり、日付を和暦で表示します。

## office-xlsxviewer--long-file

5 万行のファイルです。描くのは見えているセルだけです。

## office-xlsxviewer--failure

Excel のものではないファイルです。もう一度試しても同じ結果になるので、そのためのボタンは出ません。

## charts-barchart--goal

`marks` は、目標など大事な数の位置に線を引きます。軸はその線まで伸び、読み上げソフトにも伝わります。

## charts-linechart--before

`dashed` を付けた系列は破線になります。ここでは、今週と比べる先週の数です。

## charts-donutchart

全体の中の割合を輪で見せます。横に、それぞれの数と割合が並びます。

- 合計に意味がある、6 つくらいまでの部分に使う。小さいものは「その他」にまとめる
- たくさんを比べるなら `BarList` にする。角度より長さのほうが比べやすい
- 輪の横のリストに全部の数があるので、ポインターを載せなくても読める。読み上げソフトもこのリストを読む

## charts-donutchart--reached

`total` で真ん中に別のものを出し、`color` で色を選びます。ここでは目標までの割合です。

## charts-donutchart--loading

数を取ってきている間は、輪が入る場所に `loading` の言葉が同じ高さで出ます。

## charts-barlist

順位を見せます。名前と数が並び、それぞれの下に比べるための棒が付きます。

- 訪問の多いページや売れた商品に使う。名前が長くても、行が多くても読める
- 並び順は渡したまま。並べ替えはアプリの側でし、大きいものから並べるとよい
- 数は全部書いてあるので、ポインターを載せなくてよい

## charts-barlist--shares

`max` を 1 にすると、棒の長さは線全体に対する割合になります。名前に `Link` を渡すと、その行のページへ行けます。

## charts-barlist--failure

`error` で何が届かなかったかを伝えます。`onRetry` を渡すと、やり直すボタンが出ます。

## charts-scatterchart

2 つの数がどう関わるかを見せる散布図です。プルリクエストの大きさとマージまでの時間のように、1 つのものを 1 つの点で表します。

- ポインターを点に近づけると、名前と数が出る。クリックするとその点が選ばれ、指でタップするといちばん近い点が選ばれる
- キーボードでは、左右の矢印が 1 つの軸の順に、上下の矢印がもう 1 つの軸の順に点を進む。Escape で選択を外す
- 点の種類は、色だけでなく形でも分かれる。塗った点と輪がある
- 数はすべて「データの表」にもある

## charts-scatterchart--highlighted

`highlight` は一部の点を目立たせ、それが何かを凡例に書きます。横線は目標です。

## charts-scatterchart--thousand

1,000 個の点を、高さを増やして描きます。点が多く重なる所ほど濃く見えます。

## charts-scatterchart--linear

`log` が無ければ、同じ間隔は同じ差を表します。`min` で 0 を指定すると、軸が 0 から始まります。

## charts-heatmap

2 つのものが交わる所を色で見せます。曜日と時間ごとの注文や、何週目に何人が戻ってきたかなどです。

- 数が大きいほど色が濃く、5 段階で変わる。傾向を見るためのもので、正確な数はポインターをマスに載せると出る
- 点線のマスは空き。数えていないという意味で、0 とは違う
- 同じ数は「データの表」にもあり、読み上げソフトはこの表を読む

## charts-heatmap--percent

0 から 100% までの割合を、チャートの色の別の 1 つで見せます。最初に買ってから何か月後にも注文している人の割合です。

## charts-heatmap--loading

新しい数を取ってきている間も、すでに出ている数は残ります。言葉はその下に出ます。

## components-dashboard

数字・チャート・リストなどのウィジェットを並べます。`editing` の間は、使う人が自分に合わせて並べ替えられます。

- つまみをドラッグすると動き、角をドラッグすると大きさが変わる。Escape で取り消す
- つまみと角の上で矢印キーを押しても、同じことができる
- どちらも使えない人のために、つまみを押すと同じことをするボタンが出る

幅があれば 4 列、狭くなると 2 列、1 列になります。順番はいつも同じです。ウィジェットはアプリの state にあるリストで、`onChange` がリスト全体を渡すので、そのまま保存できます。

## components-dashboard--actions

`actions` は、編集していない間、題名の行の終わりに何かを置きます。

## components-dashboard--no-widgets

ウィジェットが全部無くなると `empty` が出ます。

## examples-shop-overview

小さい店のアプリの最初のページです。コピーして使えます。ワンタッチで選べる期間（`DateRangePicker`）、変化の付いた数字（`Stat`）、`@soroe/charts` のチャート、人ごとに並べ替えられるウィジェット（`Dashboard`）を、CSS を書かずに組み合わせています。

- 上の期間は全部のウィジェットに効き、それぞれが前の期間と比べる
- 「並べ替える」で編集に入る。外したウィジェットは「元に戻す」かメニューから戻せる
- 人ごとに保存するのは id と大きさだけなので、題名を変えてもウィジェットを足しても、保存したものを直さなくてよい

## examples-shop-overview--arranging

並べ替えている間です。どのウィジェットにも、つまみと角と、外すボタンがあります。

## examples-messaging-app

コピーして使う、メッセージアプリの画面です。会話の一覧と、開いている会話が並びます。スマートフォンではどちらか 1 つが出ます。返事はタイマーで届き、どこにも送りません。

## maps-worldmap

国ごとに分かっていることで色を塗る世界地図です。

- 国は ISO 3166-1 のコード（`JP`）で指す。国の名前はブラウザー（`Intl.DisplayNames`）がページの言語で出す
- 色だけに意味を持たせない。凡例が段の範囲を示し、国にポインターを載せると名前と数字が出て、読み上げソフトにも同じものが伝わる。行は「データの表」にもある
- Tab で地図に入り、矢印キーで国から国へ動く。文字を打つと、その文字で始まる次の国へ動く
- 輪郭は Natural Earth（パブリックドメイン）のもの。Natural Earth はその地域を実際に治めている側に合わせて国境を引いている。`map` で自分の地図に替えられる
- `@soroe/ui` とは別のパッケージ `@soroe/maps` に入っている

## maps-worldmap--categories

`category` を付けると、種類ごとに別の色になります。`patterns` を付けると色の上に線や点が重なり、色が無くても種類を見分けられます。

## maps-worldmap--one-by-one

`color` には、国ごとに決めた色が入っているキーを書きます。

## maps-worldmap--select

`onSelect` を付けると、国は選べる項目になります。クリックするか Enter を押すと選べます。選んだ国は輪郭が太くなり、読み上げソフトには選ばれていると伝わります。

## maps-worldmap--zoom

`zoom` を付けると、ボタン、Ctrl か ⌘ を押しながらのホイール、ドラッグ、2 本の指で地図を拡大したり動かしたりできます。
地図の全体が見えているあいだは 1 本の指でページがスクロールし、拡大したあとは 1 本の指で地図が動きます。

## maps-worldmap--part-of-the-world

`focus` に地域の名前を書くと、その地域が枠に収まります。

## maps-worldmap--some-countries

`focus` に国のコードを並べるとその国々が枠に収まり、`only` を付けるとほかの国は描かれません。

## maps-worldmap--one-country

1 つの国だけの地図。この大きさでは軽い地図は粗いので、細かい地図（`@soroe/maps/detailed`）を使っています。細かい地図は、アプリが使う所でだけ読み込みます。

## maps-worldmap--around-the-pacific

`center` で真ん中に来る経線を決めます。ここでは東経 150 度で、日本で作られる地図と同じです。
地図は地球の反対側で切り開かれ、いつもの端をまたぐ国（ロシア、フィジー）は切れずに描かれます。

## maps-worldmap--small-countries

小さくて見えない国には点が付きます（ここではマルタ、シンガポール、フィジー）。`markers="all"` にすると小さい国のすべてに付き、`none` にすると付きません。

## maps-worldmap--mercator

`projection` で地球を平らにする方法を変えます。ここではウェブの地図と同じメルカトル図法です。

## maps-worldmap--projections

`projection` で地球を平らにする方法を選びます。すべてをそのまま写せる平らな地図はありません。`equal-earth` と `mollweide` は面積、
`mercator` は角度が変わらず、`winkel-tripel` はどれも少しずつずれます。`orthographic` と `azimuthal-equidistant` は丸い地図で、`center` の場所が真ん中に来ます。

## maps-worldmap--globe

地球を外から見た形です。`center` に書いた場所が真ん中に来ます。`zoom` を付けると、マウスや指のドラッグで回り、クリックした場所が真ん中に来ます。
拡大は 2 本の指かボタンでできます。裏側にある国は表で読めます。

## maps-worldmap--from-one-place

`azimuthal-equidistant` では、どの場所も真ん中からの距離と方角が地球の上と同じになります。ここでは東京が真ん中です。地球の反対側は縁に沿って引き伸ばされます。

## maps-worldmap--northern-territories

地図の国境は、その地域を実際に治めている側に合わせて引いてあります。択捉島、国後島、色丹島、歯舞群島を日本の一部として描くアプリは、
`withNorthernTerritories` でその地図を作れます。元の地図は `light` でも `detailed` でもかまいません。
左が `detailed` のままの地図、右が `withNorthernTerritories` で作った地図です。

## maps-worldmap--prefectures

日本の 47 都道府県の地図です。`map` に `@soroe/maps/japan` の `japan` を渡します。都道府県は ISO 3166-2 のコード（`JP-13`）で指します。
`focus` を書かなくても、日本の全体が枠に収まります。

## maps-worldmap--region-of-japan

日本の地図では、`focus` に地方の名前も書けます。`hokkaido`、`tohoku`、`kanto`、`chubu`、`kinki`、`chugoku`、`shikoku`、`kyushu` の 8 つです。

## maps-streetmap

道が見えるまで拡大でき、自分の場所をピンで示せる地図です。

- `@soroe/ui` とは別のパッケージ `@soroe/street-map` に入っている。地図を描くのは MapLibre で、アプリが `maplibre-gl` を一緒にインストールする。MapLibre は最初の地図が現れたときに読み込まれる
- どこの地図を使うかは `map` で決める。書いた場所のほかからは何も読み込まない。この見本の町は架空のもので、このページの中に入っている
- 地図の提供元はいつも隅に表示される。提供元を渡さないと OpenStreetMap と表示する
- ピンには Tab キーで 1 回だけ止まり、矢印キーで次のピンへ動く。すべてのピンは一覧にもあるので、地図が見えなくても場所を探せる
- 国ごとに色を塗る世界地図には、`@soroe/maps` の `WorldMap` を使う

## maps-streetmap--details

ピンを押すと吹き出しが開きます。中身は `details` で描きます。この見本では文とボタンを置いています。

## maps-streetmap--many-pins

2,000 本のピンです。近くにあるピンは 1 つにまとまって本数を示し、押すと拡大します。

## maps-streetmap--list-of-places

上のボタンでピンの一覧が開きます。`list="open"` にすると最初から出ます。一覧の場所を押すと、そのピンへ移動します。

## maps-streetmap--where-you-are

`location` を渡すと、使っている人の現在地に印が付きます。円の大きさは誤差の幅で、一覧には各場所までの距離が出ます。地図がブラウザーに現在地を尋ねることはありません。使う人が望んだときに、アプリが尋ねます。

## maps-streetmap--refused

`actions` に `LocationButton` を置くと、使っている人の現在地をブラウザーに尋ねます。分からなかったときは、理由を地図の上に表示します。この見本では必ず断られます。

## maps-streetmap--in-a-long-page

`polite` を付けると、ホイールと 1 本の指では地図の周りのページが動きます。長いページの途中に置く地図に使います。付けないと、先を読みたいだけの人も地図の上でスクロールが止まります。

## maps-streetmap--loading

地図を読み込んでいる間です。最初の 0.3 秒は何も表示しないので、すぐに出る地図では表示がちらつきません。

## maps-streetmap--failure

地図を読み込めなかったときです。場所の一覧はそのまま読めます。

## maps-placefield

場所を尋ねる欄です。地図を押すと、そこにピンが付きます。

- 緯度と経度を書いて入れることもできるので、地図が見えなくても、マウスを使わなくても入力できる。キーボードでは矢印キーで地図を動かし、Enter キーで地図の中央にピンを付ける
- `search` を渡すと、住所や名前で探す欄が付く。場所を探すのはアプリで、このパッケージは住所を知らず、どのサービスにも問い合わせない
- 選ばれた場所は `onChange` に渡される。外されたときは `null` になる。`name` を付けると、フォームと一緒に送られる
- `StreetMap` と同じ `@soroe/street-map` に入っていて、同じ `map` を渡す

## maps-placefield--search

`search` を渡すと、住所や名前で場所を探せます。「図書館」で試せます。検索するのは Enter キーかボタンを押したときで、1 文字ごとには検索しません。

## maps-placefield--in-a-form

フォームの中に置いた見本です。最初の場所を渡してあり、アプリのエラーの文が欄の下に出ています。

## maps-states-and-provinces

1 つの国の州や省、地域の地図です。`WorldMap` の `map` に、その国の輪郭を渡して描きます。

- 国ごとに import が分かれていて、アプリは使う国だけを読み込む
- 州や省は ISO 3166-2 のコード（`US-CA`）で指す。イギリスだけは国家統計局のコードを使う
- 面積の比は変わらない。遠くにある地域は別の枠に描く
- 輪郭は Natural Earth（パブリックドメイン）のもので、点の数を減らしてある

## maps-states-and-provinces--united-states

アメリカの 50 州とワシントン D.C. の地図です。`map` に `@soroe/maps/united-states` の `unitedStates` を渡します。アラスカとハワイは別の枠に描き、アラスカだけは縮尺を小さくしてあります。

## maps-states-and-provinces--china

中国本土の省、自治区、直轄市と、香港、マカオの地図です。`map` に `@soroe/maps/china` の `china` を渡します。同じ import にある `chinaWithTaiwan` には台湾も入っています。

## maps-states-and-provinces--united-kingdom

スコットランド、ウェールズ、北アイルランドと、イングランドの 9 つの地域の地図です。`map` に `@soroe/maps/united-kingdom` の `unitedKingdom` を渡します。地域は、イギリス国家統計局のコードで指します。

## maps-states-and-provinces--france

フランスの 18 の地域圏の地図です。`map` に `@soroe/maps/france` の `france` を渡します。海外の 5 つは別の枠に描き、縮尺は枠ごとに違います。

## maps-states-and-provinces--germany

ドイツの 16 州の地図です。`map` に `@soroe/maps/germany` の `germany` を渡します。ドイツ語のページでは、州の名前がドイツ語で出ます。

## diagrams-diagrameditor

図を描くエディターです。図形を線でつないだ図を 1 ページか複数のページに描き、`.drawio` ファイルとして開いたり保存したりできます。

- `@soroe/ui` とは別のパッケージ `@soroe/diagram` に入っている
- 選んだ図形の横に出る矢印から別の図形までドラッグすると、線でつながる。矢印を押すと、つながった図形が増える
- 図形をダブルクリックすると文字を書ける。キーボードでもすべて操作できる。Enter で最初の図形、Tab で次の図形を選び、矢印キーで動かす
- エディターが知らないものも、保存したファイルにそのまま残る
- `label` に何の図かを書き、高さは `className` で決める

## diagrams-diagrameditor--empty

新しい図です。一覧の図形を押すと真ん中に置かれます。マウスなら置きたい場所までドラッグできます。

## diagrams-diagrameditor--finding

Ctrl+F で、どのページの文字も探せます。隅の全体図には、ページのどこが見えているかが出ます。

## diagrams-diagrameditor--containers

コンテナーには図形を入れられます。図形をドラッグして出し入れでき、コンテナーを動かすと中の図形も一緒に動きます。見出しにある印を押すと折りたためます。

## diagrams-diagrameditor--own-shapes

「マイ図形」にはよく使うものを登録できます。ページで選んでプラスのボタンを押すと登録でき、どのページにも置けます。

## diagrams-diagrameditor--sequence-diagram

「図形を探す」では、すべての種類の図形から名前で探せます。ライフラインにつないだ線の端は、離した高さに固定されます。

## diagrams-diagrameditor--around-shapes

新しく引く線は、間にある図形をよけて通ります。図形を線の上に動かすと、線は別の道を通ります。

## diagrams-diagrameditor--from-text

Mermaid や SQL のテキストを、編集できる図形と線にします。「ファイル」メニューの「テキストから図を作る」で貼り付けます。

## diagrams-diagrameditor--tables

1回押すと表を選び、もう1回押すとセルを選びます。Tab で次のセルに続けて書け、最後のセルでは行が増えます。

## diagrams-diagrameditor--templates

「ファイル」メニューの「ひな形から作る」に、描き始めるための図が並びます。`templates` に渡したアプリのひな形が先に出ます。

## diagrams-diagrameditor--links-and-data

図形の文字の中の名前に、データが入ります。`readOnly` を付けた図では、図形をクリックするとリンクが開きます。

## diagrams-diagrameditor--formulas

文字の中の数式を MathJax で描きます。MathJax は、数式のあるページを最初に開いたときに読み込みます。書き方は draw.io と同じです。

## diagrams-diagrameditor--style-rules

ページのルールで、データに合わせて図形と線の色を変えます。この例では、止まっているサービスを赤くし、ほかのサービスを負荷に合わせた色にしています。

## diagrams-diagrameditor--office-network

オフィスの機器と、機器をつなぐケーブルです。ほかの機器は、図形の一覧の「ネットワーク」にあります。

## diagrams-diagrameditor--bpmn-process

BPMN で描いた業務の流れです。右のパネルで、選んだイベント・タスク・ゲートウェイの記号を変えられます。

## diagrams-diagrameditor--hand-drawn-and-flow

手で描いたような図形と、破線・点・輪が動いて流れの向きを示す線です。動きはボタンで止められます。

## diagrams-diagrameditor--dark-paper

ダークテーマでは紙も暗くなり、どの色も白い紙の上とほぼ同じくらい見分けられる色に変わります。`paper="white"` を渡すと、白い紙のままになります。

## diagrams-diagrameditor--read-only

`readOnly` を付けると、図を動かす、拡大・縮小する、ダウンロードすることはでき、変更はできません。

## components-imagecrop

枠の後ろに画像を置き、残す部分を選ぶ。

- `useImageCrop` はファイルをブラウザーの中で読み、大きな写真は先に小さくする。`ImageCrop` がそれを表示し、`controls.toBlob()` が枠の中の部分を新しいファイルにして返す
- 指 1 本かマウスで画像を動かし、指 2 本かホイールで大きくし、指 2 本で回す。同じことはボタンとスライダーでも全部できるので、キーボードの人も、ドラッグをしない人も使える
- 新しいファイルに入るのはピクセルだけ。写真が持っている撮った場所と時刻は入らない
- 人やチームの画像を登録するなら、`AvatarUpload` に最初から最後までの手順が入っている

## components-imagecrop--round

`round` を付けると、`Avatar` に出る丸い範囲が見える。書き出すファイルは四角のまま。

## components-imagecrop--ratios

`ratios` を渡すと、使う人が枠の形を選べる。

## components-imagecrop--save

`controls.toBlob()` は枠の中の部分を返す。幅は頼んだとおりで、形式は並べたうちブラウザーが書き出せる最初のものになる。

## components-imagecrop--file

自分のファイルで試せる。ファイルはブラウザーの外に出ない。

## components-imagecrop--failed

画像ではないファイルや、ブラウザーが開けない形式のときは、枠の中にそう出る。アドレスから読む画像はもう一度試せる。

## components-avatarupload

人やチームの画像を登録する。

- ファイルを選ぶ、画像の上に落とす、貼り付ける、写真を撮る、のどれかで画像を渡す。そのあと枠の中で動かし、大きさを変え、回して保存する
- `onSave` は新しい画像を `Blob` で受け取る。頼んだ大きさと形式の小さな画像で、写真が持っている撮った場所と時刻は入っていない。アプリはそれを、画像を置いている場所へ送る。選んだ元のファイルはブラウザーの外に出ない
- `onSave` の Promise が終わるまで、ボタンは待っている印になる。reject されたときは失敗が伝えられ、もう一度押せる
- サーバーでも確かめる。サーバーに届くのは、クライアントが送ったものなら何でもありうる

## components-avatarupload--empty

画像がないときは名前の頭文字が出る。削除するボタンは出ない。

## components-avatarupload--square

`square` はチーム、プロジェクト、会社に使う。角は丸いまま。

## components-avatarupload--camera

`camera` を付けると、写真を撮るボタンが増える。カメラのある端末でだけ出る。

## components-avatarupload--save-fails

ここでは 1 回目の保存が失敗する。ダイアログは合わせた画像のまま開いていて、`Save` でもう一度試せる。

## components-avatarupload--refused

大きすぎるファイルや画像ではないファイルのときは、ボタンの横にそう出る。

## examples-account-settings

アカウントとチームの設定画面です。部品だけで組んであります。`stories/settings/` のファイルをコピーして、`later` の所にアプリのリクエストを書きます。幅の広い窓ではページの一覧が横に並び、スマホではページの一覧から始まります。すぐ反映する設定と、ボタンで保存する設定は、別のページに分けてあります。

## examples-account-settings--profile

ボタンで保存するページです。名前を変えると帯が出ます。

## examples-account-settings--appearance

すぐ反映するページです。保存のボタンも帯もありません。

## examples-account-settings--page-list

スマホで最初に出るページです。幅の広い窓では、この一覧が横に並びます。

## examples-account-settings--saving

保存している間は何も変えられず、ボタンは待っている表示になります。

## examples-account-settings--save-failed

帯が理由を伝えます。入力した内容は残ります。

## examples-account-settings--leave-unsaved

保存していない変更があるままほかのページへ移ろうとすると、先に確かめます。

## examples-account-settings--delete-account

元に戻せない操作です。メールアドレスを入力しないと進めません。

## examples-account-settings--new-api-key

キーを見せるのは 1 回だけです。チェックを入れるまで閉じません。

## components-settingrow

設定 1 つ分の行です。何の設定か、何が変わるかを書き、行の終わりに操作を置きます。

- 続けて並べた行の間には線が入る。`Card` にそのまま入れる
- ラベルの要る操作は関数で描く。題名が操作のラベルになり、説明も一緒に読み上げられる
- 幅が狭い所では、操作がひとりでに文の下へ回る。`below` を付けるといつも下に置く
- `Switch` のようにすぐ反映する設定と、ボタンで保存する欄は、同じページに置かない。ボタンで保存するほうには `UnsavedBar` を付ける

## components-settingrow--rows

スイッチ、リスト、ボタン、見せるだけの値を並べた例です。

## components-settingrow--below

`below` を付けると、操作が文の下で幅いっぱいに広がります。

## components-settingrow--unsaved

`UnsavedBar` です。何かを変えると出て、自分が入っているフォームを送ります。保存した値と欄の値が同じに戻ると消えます。フォーカスは元の場所に戻ります。

## components-settingrow--save-failed

`error` を渡すと、帯の文の代わりに、保存できなかった理由が出ます。入力した内容は残ります。

## components-fontviewer

フォントの中身を見るための部品です。自由に書き換えられる見本を何種類かのサイズで表示し、入っている文字の一覧と、ライセンスなどフォント自身が持つ情報も表示します。

- TrueType、OpenType、WOFF、WOFF2 を、アドレスかバイト列で受け取る
- バリアブルフォントには軸ごとのスライダーと、名前の付いたスタイルのリストが付く
- フォントに無い文字は、文の下に並べて知らせる。その文字は別のフォントで描かれる
- フォントを使うのはビューアーの中だけで、ページのほかの部分には使わない
- Chrome は WOFF2 の展開をページに提供していない。`unpack` を渡さなければ、Chrome で出るのは見本だけになる

## components-fontviewer--default

バリアブルフォントです。太さを 400 から 700 まで変えられます。

## components-fontviewer--characters

フォントで描けるすべての文字を、種類ごとに見られます。文字を押すと、大きな表示とコードが出ます。

## components-fontviewer--details

フォント自身が持つ情報です。だれが作ったか、どう使ってよいかが分かります。

## components-fontviewer--with-comments

`comments` を渡すと、フォント全体にも、1 つずつの文字にもコメントを付けられます。文字を選び、その下の「コメント」を押します。見本と詳細を開いているときは、一覧のプラスを押すとフォント全体へのコメントになります。コメントを保存するのはアプリです。新しいフォントに無くなった文字へのコメントは、そのことを示して一覧に残ります。

## components-fontviewer--failure

名前がどうであっても、中身がフォントではないファイルです。

## code-codeviewer

コードを言語ごとの色で表示します。

- `@soroe/ui` とは別のパッケージ `@soroe/code` にある。言語は、その言語のコードが初めて出たときに取ってくる。届くまでは 1 色で表示する
- 言語は `name` の拡張子か `language` で決まる
- 高さはコードに合わせて伸びる。`className` で高さを決めるか、高さのある箱を `fill` で満たすと、中でスクロールする
- 行番号はコードと一緒にはコピーされない

## code-codeviewer--marked-lines

話に出す行に印を付けます。`line` を渡すと、その行までスクロールもします。

## code-codeviewer--with-comments

行に付いたコメント。コードを選ぶか、一覧のプラスを押してから行を押します。

## code-codeviewer--from-the-middle

ファイルの途中の一部です。

## code-codeviewer--long-file

5 万行のファイルです。1 行ずつ描くのは、表示している範囲に近づいた行だけです。

## code-codeviewer--in-markdown

アシスタントの答えの中です。`Markdown` がコードのブロックを渡します。

## code-codeviewer--in-a-preview

`codeFiles` は、コードとただのテキストのファイルを `FilePreview` で開きます。

## code-diffviewer

2 つの文章のどこが変わったかを、言語ごとの色で表示します。

- 2 つの文章か、`git diff` の出力を `patch` に渡す
- 1 列で見るか左右に並べて見るかは、使う人が選ぶ。2 列にする幅が無い場所では 1 列のまま
- 変わっていない行は折りたたむ。パッチにはその行が入っていないので、何行目からかを表示する
- 行の中で変わった語に印を付ける。まったく別の行になったときは付けない
- 記号と番号はコピーされない。左右に並べているときは、選び始めた側だけがコピーされる。読み上げソフトは行の前に「追加」「削除」と読む

## code-diffviewer--a-patch

`git diff` の出力です。変えたファイル、新しいファイル、名前を変えたファイル、削除したファイル、画像が入っています。

## code-diffviewer--with-comments

レビューのときのように、変更点の行に付いたコメント。変更前か変更後のどちらかの文章に付きます。

## components-csvviewer

CSV や TSV のファイルを表計算ソフトのように見せます。ファイルは変えません。

- 列の見出しを押すとその列で並べ替え、もう一度押すと逆の順になる。数の列は大きさで並べる。行の先頭の番号はファイルでの番号のまま
- 検索すると、入れた言葉を全部含む行が残る
- 矢印でセルを移り、Shift でいくつかを選べる。Ctrl+C でコピーすると表計算ソフトに貼り付けられる。セルの全文は表の下に出る
- 区切りの文字は最初の数行から判断する。見出しのないファイルでは `header={false}` を渡す
- 見えている所だけを描くので、何十万行でも使える

## components-csvviewer--many-rows

5 万行のファイルです。

## components-csvviewer--without-titles

1 行目もデータのファイルです。列の名前は表計算ソフトと同じになります。

## components-csvviewer--with-comments

`comments` を渡すと、セルと見出しにコメントを付けられます。セルを選び、表の下の「コメント」を押します。コメントを保存するのはアプリです。新しいファイルに替えると、行ごと探し直します。セルが無くなっていたコメントは、そのことを示して一覧に残します。

## components-jsonviewer

JSON を開閉できるツリーで見せます。

- ファイルに書いてあるとおりに見せる。長い数の全部の桁、キーの順番、2 回出てくるキーも残る
- 検索はキーと値の両方を探す。Enter で次の結果、Shift+Enter で前の結果に移る
- 選んだ値の全文と、そこまでのパス（`$.items[0].price`）が下に出る。どちらもコピーできる
- JSON として読めないときは、誤りのある行と文字の位置を出す
- 値が 100 個を超えるリストはまとめて見せるので、大きいファイルでも使える

## components-jsonviewer--many-values

1 つのリストに 2 万個の値があります。

## components-jsonviewer--lines

1 行に 1 つずつ値を書いたファイル（JSON Lines）です。ログによくある形です。

## components-jsonviewer--mistake

JSON ではないファイルです。誤りの場所を出します。

## components-jsonviewer--with-comments

`comments` を渡すと、値にコメントを付けられます。値を選び、ツリーの下の「コメント」を押します。新しいファイルに替えると、キーも隣の値も同じ所を探し直します。

## components-sheetview

`CsvViewer` の表だけの部品です。表計算ソフトやデータベースなど、ほかから来た行に使います。

- `rows` には文字の配列を渡すか、行の数と、セルの文字を返す関数を渡す
- `frozen` の行と列はスクロールしても残り、`merges` のセルは結合される。高さか幅を 0 にすると、その行か列が隠れる
- `cell` でセルの中身を、`cellStyle` で色と罫線を決める。内容が変わらないあいだは同じ関数を渡す
- セルは見るだけ。編集するなら `DataGrid`、短い一覧なら `DataTable` を使う

## components-sheetview--as-on-paper

結合したセル、自分の色、高さの違う行がある表です。ダークテーマでも表は明るいままです。

## components-tiltcard

好きなものを載せて、手で回せるカードです。

- ドラッグすると指に付いて動き、離すとばねのように戻る。はじくか、押すと裏返る
- マウスを重ねると少し傾き、上を光が動く。`finish` で素材を選ぶ
- 下のボタンなら、ドラッグしなくても裏返せる。動きを減らす設定の人には、すぐに反対の面を見せる
- 指を上下に動かしたときは、いつもどおりページがスクロールする

## components-tiltcard--finishes

素材の違いは、カードを動かすと分かります。

## components-tiltcard--one-side

裏が無いカードです。傾いて戻るだけで、裏返りません。

## components-tiltcard--appears

追加した直後のカードに使います。回りながら現れます。

## components-paymentcard

クレジットカードやデビットカードです。保存してあるカードにも、入力中のカードにも使えます。

- 見せるだけの部品。番号の保存も送信もしない
- 保存してあるカードには `last4` を渡す。アプリはそれ以上の桁を持たないほうがよい
- セキュリティコードの入力中などに、`side` で外から裏返せる
- Visa などのマークは各社のもの。使ってよいものを `logo` に入れる

## components-paymentcard--while-typing

入力した内容がカードに入ります。裏にあるコードの欄に移ると、カードが裏返ります。

## components-membercard

会員証、学生証、社員証に使うカードです。

- 読み取り機にかざすものは `code` で裏に載せる。ダークテーマでも白地で、光は重ならない
- `code` には `QrCode` か `Barcode` を渡す。自分で用意した画像でもよい
- `appears` を付けると回りながら現れる。入会した直後の画面に使う

## components-ticket

催し、列車、飛行機のチケットです。下の半券は入口で切り離します。

- コードはダークテーマでも白地で、光は重ならない。手に持って傾けていても読み取れるようにするため
- `used` を付けると、半券が切り離されてスタンプが付く
- 裏に載せるものを渡すと裏返せる。渡さなければ傾くだけになる

## examples-card-wallet

カード入れです。1 枚押すと出てきて、手に取るように回せます。`PaymentCard`、`MemberCard`、`Ticket` で作っています。入れてある間は `still`、取り出したら `appears` を付けます。

## components-linkcard

リンク先のページが自分について伝えている内容を、リンクと一緒に見せるカードです。メッセージ、メモ、コメントなど、人がリンクを貼る場所に使います。

- リンク先の情報は、アプリがサーバーで取りに行き、読んだものを渡す。この部品は問い合わせをしない
- カードのどこを押してもリンク先が開く。リンクになっているのは題名。何も伝えていないページは、アドレスをそのまま出す
- ホスト名はいつも出る。ページは好きな名前を名乗れるため
- スクリプトのように、Web のアドレスではないものは開けない
- 自分のページのリンクがほかの場所に貼られたときに見せる内容は、`ShareTags` で用意する

## components-linkcard--default

文字の横に正方形の画像を置いた形。

## components-linkcard--in-a-message

リンクが入ったメッセージの下に置く。送る前なら、ボタンでカードを外せる。

## components-linkcard--large

文字の上に画像を置いた形。多くのサイトが用意する画像の縦横比に合わせてある。

## components-linkcard--little-known

画像の無いページや、何も伝えていないページも多い。読み込めない画像は、場所を空けずに消える。

## components-linkcard--loading

サーバーが問い合わせている間。アドレスは最初から出ている。

## components-shareimage

自分のページのリンクと一緒に、ほかのサイトが見せる画像です。大きさは 1200 × 630 ピクセルで、ここでは縮めて見せています。

- PNG にするには、サーバーで `next/og` か satori を使うか、ビルドのときにブラウザーで撮る。それぞれの例がガイドにある
- 文字の大きさは、長さに合わせて決まる。長すぎる分は省略する
- ほかのサイトに出るものなので、ページのテーマではなく `theme` と `accent` に従う
- 画像のアドレス、題名、説明をページの `<head>` に入れるのは `ShareTags`

## components-shareimage--dark

`theme` と、自分で決めた `accent`。

## components-shareimage--long-title

長い題名は小さく書き、それでも入らない分は省略する。サイト名の位置は変わらない。

## components-shareimage--tags

`ShareTags` が `<head>` に入れるもの。その下は、リンクがただの文字のままになる GitHub 向けの Markdown。

## components-shareimage--with-picture

写真や、ページそのものの画面を入れる。

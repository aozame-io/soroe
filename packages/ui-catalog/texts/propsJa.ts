// oxlint-disable max-lines -- 訳の表。分けても読みやすくならない
/** Soroe UI の props の説明の日本語訳。キーは部品のソース（packages/ui/jsx）のコメントで、1 行に直したもの。無いものは英語のまま出る */
export const PROPS_JA: Readonly<Record<string, string>> = {
  'What the color says. `neutral` says nothing: a count, a tag.':
    '色が伝えること。`neutral` は何も伝えません（件数やタグなど）。',
  'What a color says. `neutral` says nothing: a count, a tag.':
    '色が伝えること。`neutral` は何も伝えません（件数やタグなど）。',
  '`primary`: the one thing to do here, at most once in a view. `danger`: it cannot be undone.':
    '`primary` は、ここでいちばんしてほしいこと。1 つの画面に 1 つまで。`danger` は、元に戻せないこと。',
  'The id of a `Dialog` to open. The browser does it, so it works without client JavaScript.':
    '開く `Dialog` の id。ブラウザーが開くので、クライアントの JavaScript が無くても動きます。',
  'The id of a `Dialog` to close, in the same way.': '閉じる `Dialog` の id。仕組みは同じです。',
  'An icon of `@soroe/icons` or of any other set: `<SearchIcon />`.':
    '`@soroe/icons` か、ほかのアイコン集のアイコン。例: `<SearchIcon />`。',
  'The accessible name and the tooltip.': 'アクセシブルな名前とツールチップ。',
  'What the `opens` and `closes` of a `Button` name.':
    '`Button` の `opens` と `closes` に書く名前。',
  'The whole message, line breaks included.': 'メッセージの全文。改行もそのまま出ます。',
  'For the result of what the user did: a screen reader reads it when it appears.':
    '使う人がしたことの結果のため。現れると読み上げられます。',
  'The label.': 'ラベル。',
  "The language of the label, when it is not the UI's.":
    'ラベルの言語。画面の言語と違うときに書きます。',
  '`radiogroup` for radio buttons, `group` for checkboxes.':
    'ラジオボタンなら `radiogroup`、チェックボックスなら `group`。',
  'The question, for screen readers.': '質問。読み上げソフト用です。',
  'Next to each other instead of below.': '縦ではなく横に並べます。',
  'Marks a value that cannot be used, for the eye and for screen readers.':
    '使えない値の印を付けます。目で見ても、読み上げソフトでも分かります。',
  'For JSON and the like: a fixed-width font.': 'JSON などのため。等幅の書体になります。',
  'Makes it a toggle, with a check mark while it is on.':
    'オンとオフの項目にします。オンの間はチェックの印が付きます。',
  'The shortcut, already formatted for the platform.':
    'ショートカット。使う環境に合わせて書いたもの。',
  'The `id` of the `Tabs`.': '`Tabs` の `id`。',
  'The selected tab, which names the view.': '選んだタブ。中身の名前になります。',
  'What the tabs switch, for screen readers.': 'タブが何を切り替えるか。読み上げソフト用です。',
  'Ties the tabs to their `TabPanel`: the same `id` there as `tabs`.':
    'タブと `TabPanel` を結び付けます。そちらの `tabs` と同じ `id` にします。',
  'Highlights a tool that has no `aria-pressed`: one that opens a menu, while something in it is on.':
    '`aria-pressed` の無い道具を目立たせます。メニューを開く道具で、中のどれかがオンのときなどです。',
  'The accessible name and the tooltip, with the shortcut: `Zoom in [⌥ +]`.':
    'アクセシブルな名前とツールチップ。ショートカットも書きます。例: `Zoom in [⌥ +]`',
  'On or off, for a tool that stays pressed. Leave it out for one that only does something.':
    '押したままになる道具の、オンかオフ。何かをするだけの道具では省きます。',
  'Below the checkboxes.': 'チェックボックスの下に出すもの。',
  "An item with the value '' resets the choice.": "値が '' の項目は、選んだものを元に戻します。",
  "Matched against the items' values.": '項目の値と比べます。',
  'An icon before the value.': '値の前のアイコン。',
  'Tooltip, when it says more than the label.': 'ツールチップ。ラベルより詳しいことを書くとき。',
  'Shows the label before the value, for a tool without an icon.':
    '値の前にラベルを出します。アイコンの無い道具のためです。',
  'The language and the country: `ja-JP`. They decide the dates, the digits and the direction.':
    '言語と国。例: `ja-JP`。日付、数字、書く向きが決まります。',
  'Which way it is written. Else as the locale is.': '書く向き。省くと `locale` に合わせます。',
  '`system` follows the setting of the device. Left out it is light, or that of the provider around.':
    '`system` は端末の設定に合わせます。省くとライトか、外側のプロバイダーと同じになります。',
  'What the components say themselves, by language: `{ ja }`. Else it is English.':
    '部品が自分で言う言葉。言語ごとに渡します。例: `{ ja }`。無ければ英語です。',
  'Called when the app changed one with `useUi`, to keep it for the next visit.':
    '`useUi` で変えられたときに呼ばれます。次に開いたときのために保存できます。',
  'For a page with a strict Content-Security-Policy: the nonce of its `style-src`.':
    'Content-Security-Policy を厳しくしているページのため。`style-src` の nonce です。',
  '`false` leaves the styles out, for a page that links `@soroe/ui/styles.css`.':
    '`false` ならスタイルを書きません。`@soroe/ui/styles.css` をリンクするページのためです。',
  'Draws the control: `(control) => <TextField {...control} name="title" />`.':
    '入力欄を描きます。例: `(control) => <TextField {...control} name="title" />`',
  'The id of the control. Left out, it gets one of its own.': '入力欄の id。省くと自動で付きます。',
  'The word that says it has to be filled in, after the label: `Required`. Not only a `*`.':
    '必須であることを示す言葉。ラベルの後ろに出ます。例: `Required`。`*` だけにはしません。',
  'What to write, before the user gets it wrong.': '間違える前に読んでほしい、書き方の説明。',
  'Why the value cannot be used, and what to do. It marks the control as invalid.':
    'その値が使えない理由と、どうすればよいか。入力欄にも誤りの印が付きます。',
  'Where it is in the outline: one `1` a page, and none skipped. The size follows from it.':
    'ページの見出しの中での段。`1` は 1 ページに 1 つで、途中を飛ばしません。大きさもこれで決まります。',
  'The text of the button.': 'ボタンの文字。',
  '`MenuItem`s and `MenuSeparator`s.': '`MenuItem` と `MenuSeparator`。',
  'Shown in place of the label, which becomes the accessible name and the tooltip.':
    'ラベルの代わりに見せるもの。ラベルはアクセシブルな名前とツールチップになります。',
  'The side of the button that the list lines up with.': '一覧をボタンのどちら側にそろえるか。',
  'After the text: a `Button` that does something about it, or closes it.':
    '文の後ろに置くもの。対処したり閉じたりする `Button`。',
  'Interrupts a screen reader when it appears. Only for what cannot wait.':
    '現れたとき、読み上げに割り込みます。待てないことにだけ使います。',
  'What is going on, for screen readers.': '何が進んでいるか。読み上げソフト用です。',
  'What is going on, for screen readers. With `text`, it is also shown over the bar.':
    '何が進んでいるか。読み上げソフト用です。`text` があるときはバーの上にも出ます。',
  'The value in words, shown over the bar beside the label: `12 of 30`, `40%`.':
    '言葉で書いた値。バーの上の、ラベルの横に出ます。例: `12 of 30`、`40%`',
  'Side by side, on to the next line when there is no room.':
    '横に並べます。入りきらなければ次の行に折り返します。',
  'The space between: tokens.': '間隔。トークンの大きさです。',
  'In a row: where what is in it goes. `between` pushes the first and the last to the edges.':
    '横に並べたときの中身の寄せ方。`between` は最初と最後を両端に寄せます。',
  'What the rows are, for screen readers.': '何の行か。読み上げソフト用です。',
  '`<thead>` and `<tbody>`. The first cell of a row is a `<th scope="row">` when it names the row.':
    '`<thead>` と `<tbody>`。行の名前になる最初のセルは `<th scope="row">` にします。',
  'Makes the title a heading, so that screen readers can go from one to the next.':
    '題を見出しにします。読み上げソフトで見出しから見出しへ移れます。',
  'Of those with the same name, the browser keeps one open.':
    '同じ名前のものは、ブラウザーが 1 つだけ開いておきます。',
  'Whether it starts open. The browser opens and closes it.':
    'はじめから開いているか。開け閉めはブラウザーがします。',
  'What the fields have in common, or the question that the choices answer.':
    '欄に共通すること。または、選択肢が答える質問。',
  'What is wrong with them together. For one field, use the `error` of its `FormField`.':
    'まとまり全体の誤り。欄 1 つの誤りには、その `FormField` の `error` を使います。',
  'Turns all of them off.': '中の欄を全部使えなくします。',
  'What the range is of, for screen readers.': '何の範囲か。読み上げソフト用です。',
  "The value in words, with its unit: `(value) => value + ' px'`. Shown, and read.":
    "単位を付けた、言葉での値。例: `(value) => value + ' px'`。画面に出て、読み上げられます。",
  "The names of its two ends: `['From', 'To']`.": "両端の名前。例: `['From', 'To']`",
  'How many digits there are.': '数字の桁数。',
  'The names of the buttons: `Decrease` and `Increase`.':
    'ボタンの名前。例: `Decrease` と `Increase`',
  'The name of the button that shows what was typed: `Show password`.':
    '打った文字を見せるボタンの名前。例: `Show password`',
  'The name of the button that empties the field: `Clear`.':
    '欄を空にするボタンの名前。例: `Clear`',
  'What is chosen, for screen readers.': '何を選ぶのか。読み上げソフト用です。',
  'The name in the form that is sent.': '送るフォームの中での名前。',
  'What is measured, for screen readers.': '何の量か。読み上げソフト用です。',
  'The value in words: `3 of 5 GB`. Say there, too, what the color says.':
    '言葉での値。例: `3 of 5 GB`。色が伝えていることも、ここに書きます。',
  'Whether it is getting too much, or too little.': '多すぎる、または少なすぎるか。',
  'The name of this part of the page: `Breadcrumbs`.': 'ページのこの部分の名前。例: `Breadcrumbs`',
  'From the top to the page itself, which needs no `href`.':
    '一番上から今のページまで。今のページには `href` は要りません。',
  'With more levels than this, those in the middle fold into a button that lists them. At least 2.':
    '階層がこの数より多いと、途中の階層は一覧を出すボタンにたたまれます。2 以上。',
  'The name of that button: `(count) => count + " more levels"`.':
    'そのボタンの名前。例: `(count) => count + " more levels"`',
  'Said after the title of a step that is behind: `Done`.':
    '終わった段階の題の後ろで読まれる言葉。例: `Done`',
  'The page that is shown.': '今開いているページ。',
  'Pages below it.': 'その下のページ。',
  'The name of this part of the page: `Pages`.': 'ページのこの部分の名前。例: `Pages`',
  'The page that is open, from 1.': '開いているページ。1 から数えます。',
  'How many there are.': '全部でいくつあるか。',
  'The address of a page. Links work before any client JavaScript, and in a new tab.':
    'ページのアドレス。クライアントの JavaScript より先に使えて、新しいタブでも開けます。',
  'For the digits of the pages: `ar-EG`. Left out, those of the provider.':
    'ページの数字のため。例: `ar-EG`。省くとプロバイダーに合わせます。',
  'To change the page without loading: it takes the place of following the link.':
    '読み込み直さずにページを変えるとき。リンクで移動する代わりに呼ばれます。',
  'How many lines of text will be here.': 'ここに入る文字の行数。',
  'Take it out of the `NoticeArea`: its time is over, or the user closed it.':
    '`NoticeArea` から取り除きます。時間が過ぎたか、使う人が閉じたときに呼ばれます。',
  'The name of the button that closes it: `Close`.': '閉じるボタンの名前。例: `Close`',
  'How long it stays, in seconds. The time stops while the pointer or the focus is on it.':
    '出ている時間（秒）。ポインターかフォーカスが乗っている間は止まります。',
  'What the `opens` of a `Button` names.': '`Button` の `opens` に書く名前。',
  'The question, with what it is about: `Delete “Report”?`.':
    '何についてかが分かる質問。例: `Delete “Report”?`',
  'What happens, and whether it can be undone.': '何が起きるか、元に戻せるか。',
  'What the button does, not `OK` or `Yes`: `Delete`.':
    'ボタンがすること。`OK` や `Yes` ではなく、`Delete` のように書きます。',
  'The name of the panel.': '面の名前。',
  'A few words more. Nothing that the user has to know: touch screens may not show it.':
    '短い補足。タッチ画面では出ないことがあるので、知らないと困ることは書きません。',
  'Draws the control: `(control) => <Button {...control}>Save</Button>`.':
    '部品を描きます。例: `(control) => <Button {...control}>Save</Button>`',
  'The name is written beside it: screen readers do not have to say it twice.':
    '隣に名前が書いてあります。読み上げソフトが 2 回読まずに済みます。',
  'What it is, for screen readers: a long one is scrolled with the keyboard.':
    '何のコードか。読み上げソフト用です。長いものはキーボードでスクロールします。',
  'Else `Copy`.': '省くと `Copy` です。',
  'Shown, and said, once it is done: `Copied`.':
    '終わったときに画面に出て、読み上げられる言葉。例: `Copied`',
  'The least width of a column. As many as fit stand next to each other.':
    '列の最小の幅。入るだけ横に並びます。',
  'What changes in it is read at once. Keep it on the page while it is empty.':
    '中身が変わると、すぐに読み上げられます。空の間もページに置いておきます。',
  'What they are, for screen readers.': '何のタグか。読み上げソフト用です。',
  '`tone` colors one of them, as a `Badge`: a label that says a state.':
    '`tone` を付けた項目は `Badge` と同じ色になります。状態を表すラベルに使います。',
  'Before the words, in their color: `<CheckIcon />`.':
    '言葉の前に置くアイコン。色は言葉と同じです。例: `<CheckIcon />`',
  'In the field, before the text: an icon, or a few characters such as `$` or `https://`.':
    '欄の中の、文字の前に置くもの。アイコンや、`$`、`https://` のような数文字です。',
  'In the field, after the text: a unit such as `kg`, an icon, or a small button.':
    '欄の中の、文字の後ろに置くもの。`kg` のような単位、アイコン、小さなボタンです。',
  'Makes each of them removable.': '1 つずつ外せるようにします。',
  'The name of the button that removes one: `(title) => "Remove " + title`.':
    '外すボタンの名前。例: `(title) => "Remove " + title`',
  'What there is to choose. With `onSearch`, what was found for the words so far.':
    '選べるもの。`onSearch` を使うときは、今の言葉で見つかったもの。',
  '`undefined` when the field is emptied.': '欄が空になると `undefined` です。',
  'Given by a `FormField`.': '`FormField` が渡します。',
  'Finds the items elsewhere, such as on a server. Called for each change of the words.':
    'サーバーなど、ほかの場所で探します。言葉が変わるたびに呼ばれます。',
  '`Searching`, while the items are on their way.':
    '項目が届くのを待っている間の言葉。例: `Searching`',
  "What is said, and shown when there is none: `(count) => count === 0 ? 'No results' : ...`.":
    "読み上げられる言葉。1 つも無いときは画面にも出ます。例: `(count) => count === 0 ? 'No results' : ...`",
  'The name of the button that opens the list: `Show the list`.':
    '一覧を開くボタンの名前。例: `Show the list`',
  'The name of the list of what is chosen: `Chosen`.': '選んだものの一覧の名前。例: `Chosen`',
  'What the `opens` of a `Button` names. For a shortcut of the app, call `showModal()` on it.':
    '`Button` の `opens` に書く名前。アプリのショートカットで開くなら、要素の `showModal()` を呼びます。',
  'The name of the field, also shown in it: `Find a command`.':
    '欄の名前。欄の中にも出ます。例: `Find a command`',
  'What is said, and shown when there is none.':
    '読み上げられる言葉。1 つも無いときは画面にも出ます。',
  'A second line, smaller.': '小さい 2 行目。',
  'Other words that find it.': 'これでも見つかる、ほかの言葉。',
  'Its shortcut, written for the platform.': 'ショートカット。使う環境に合わせて書いたもの。',
  'The ids of what is chosen.': '選んだものの id。',
  'Any number of them. Else choosing one lets the other go.':
    'いくつでも選べます。無ければ、1 つ選ぶと前のものは外れます。',
  'The id of what is chosen.': '選んだものの id。',
  'Shown while nothing is chosen: `Choose one`.': '何も選んでいない間に出る言葉。例: `Choose one`',
  'Its name in a form that is sent.': '送るフォームの中での名前。',
  'The day that is chosen: `2026-12-22`.': '選んだ日。例: `2026-12-22`',
  'The language and the country: `ja-JP`. They say the words, the digits, the day a week begins with, the days off and the calendar. Left out, it is that of the provider, or of the page. Another calendar is asked for as `ja-JP-u-ca-japanese`.':
    '言語と国。例: `ja-JP`。言葉、数字、週の始まりの曜日、休みの曜日、暦がこれで決まります。省くとプロバイダーか、ページに合わせます。ほかの暦は `ja-JP-u-ca-japanese` のように書きます。',
  'The first and the last day that can be chosen: `2026-12-22`.':
    '選べる最初の日と最後の日。例: `2026-12-22`',
  'Whether a day cannot be chosen, such as one that is taken.':
    'その日が選べないか。もう埋まっている日などです。',
  'The day a week begins with, 0 for Sunday. Else as usual in the country.':
    '週の始まりの曜日。日曜が 0。省くと、その国でふつうの曜日になります。',
  'For a page that is drawn on a server, which may be a day ahead of the user: see `todayIn`.':
    'サーバーで描くページのため。サーバーは、使う人より 1 日進んでいることがあります。`todayIn` を使います。',
  'What is special about a day, such as the name of a holiday. It gets a dot, and is written below.':
    '祝日の名前など、その日のこと。日に点が付き、下に名前が出ます。',
  'While it is typed, one end or both may be missing.':
    '打っている間は、片方か両方が無いことがあります。',
  'Called with both ends, in their order.': '両端が、日付の順で渡されます。',
  "What to do, for the first and for the second day: `['Choose the first day', 'Choose the last day']`.":
    "1 日目と 2 日目に、何をすればよいか。例: `['Choose the first day', 'Choose the last day']`",
  'Given by a `FormField`, whose label then names every part.':
    '`FormField` が渡します。そのラベルが、どの部分の名前にも付きます。',
  'Its name in a form that is sent, with the value as in `value`.':
    '送るフォームの中での名前。値は `value` と同じ形です。',
  "The names of the parts for screen readers. Else the browser's words in that language.":
    '部分ごとの名前。読み上げソフト用です。省くと、その言語でのブラウザーの言葉になります。',
  "The language and the country that say how the date is typed: `de-DE`. With `-u-ca-` also in which calendar: `ja-JP-u-ca-japanese`. Left out, it is that of the provider. Without either it is the browser's own field.":
    '日付の打ち方を決める言語と国。例: `de-DE`。`-u-ca-` を付けると暦も決まります。例: `ja-JP-u-ca-japanese`。省くとプロバイダーに合わせ、それも無ければブラウザーの欄になります。',
  "The browser's own field, in the order the user has set, with the picker a phone has for it.":
    'ブラウザーの欄にします。使う人が設定した順で打て、スマートフォンでは端末の選び方が出ます。',
  '`bday` lets the browser fill in the birthday.':
    '`bday` なら、ブラウザーが誕生日を入れられます。',
  'The language and the country that say whether there are 12 or 24 hours. As in `DateField`.':
    '12 時間か 24 時間かを決める言語と国。`DateField` と同じです。',
  "The browser's own field, as in `DateField`.": 'ブラウザーの欄にします。`DateField` と同じです。',
  'How far apart the times are, in seconds. Under 60, there are seconds in the field too.':
    '時刻の刻み（秒）。60 より小さいと、欄に秒も出ます。',
  'As `2026-12-22`. `undefined` while there is no whole date.':
    '`2026-12-22` の形。日付になっていない間は `undefined` です。',
  'The name of the button that opens the calendar: `Open the calendar`.':
    'カレンダーを開くボタンの名前。例: `Open the calendar`',
  "The names of the parts that are typed. Else the browser's words in that language.":
    '打つ部分ごとの名前。省くと、その言語でのブラウザーの言葉になります。',
  "The names of the two fields: `['From', 'To']`.": "2 つの欄の名前。例: `['From', 'To']`",
  'The first one names the row.': '最初の列が、行の名前になります。',
  'The table sorts and filters them by the `value` of a column. For a column without one they are shown as given: sorting and filtering it is up to you, or to your server.':
    '表が、列の `value` で並べ替えて絞り込みます。`value` の無い列については渡したとおりに表示するので、並べ替えと絞り込みはアプリかサーバーがします。',
  'Left out, the table keeps the order the user asks for. `null`: none, and you keep it.':
    '省くと、使う人が求めた並び順を表が覚えます。`null` は並び順なしで、並び順はアプリが持ちます。',
  'The order at first, while the table keeps it.': '表が並び順を覚えるときの、最初の並び順。',
  'Left out, the table keeps what the user filters by.': '省くと、使う人の絞り込みを表が覚えます。',
  'The filters at first, while the table keeps them.':
    '表が絞り込みを覚えるときの、最初の絞り込み。',
  'The language whose order the text is sorted in: `ja`. Left out, it is that of the provider.':
    '文字を並べる順番の言語。例: `ja`。省くと、プロバイダーの言語になります。',
  'What the column is sorted and filtered by: a text, a number, or a day as `2026-12-22`. With it the table sorts and filters the rows itself. Leave it out when your server does it.':
    '列の並べ替えと絞り込みに使う値。文字、数、または `2026-12-22` の形の日です。渡すと、表が自分で行を並べ替えて絞り込みます。サーバーがするときは省きます。',
  "Puts a filter in its head: for text, for a range of numbers or of days, or a few to tick. `'select'` offers the values that the rows have; `[{ id, title }]` names them yourself.":
    "見出しに絞り込みを付けます。文字、数の範囲、日の範囲、いくつかにチェックを付けるものがあります。`'select'` は行にある値を並べ、`[{ id, title }]` は選択肢に自分で名前を付けます。",
  'The ids of the chosen rows. With `onSelect`, each row has a checkbox.':
    '選んだ行の id。`onSelect` があると、行ごとにチェックボックスが付きます。',
  'What went wrong. It picks the drawing, and the words when you give none: `notFound` (404), `forbidden` (403), `signedOut` (401), `serverError` (500), `maintenance` (503), `offline`, `busy` (429) or `loadFailed`.':
    '何が起きたか。絵と、文を渡さないときの文が決まります。`notFound`（404）、`forbidden`（403）、`signedOut`（401）、`serverError`（500）、`maintenance`（503）、`offline`、`busy`（429）、`loadFailed` のどれかです。',
  'A code above the title, for those who report it: `404`.':
    '題の上に出すコード。報告する人のためのものです。例は `404`。',
  'What happened, in a few words. Left out, the words of the `kind`.':
    '何が起きたかを短く。省くと `kind` の文が出ます。',
  'What to do next. Left out, the words of the `kind`.':
    '次に何をすればよいか。省くと `kind` の文が出ます。',
  'The way out: a `Button` that tries again, a link back. Always give at least one.':
    '出口。やり直す `Button` や、戻るリンクを置きます。必ず 1 つは渡します。',
  'The technical message, for whoever looks into it. It stays folded until asked for.':
    '調べる人のための技術的なメッセージ。開くまで畳んであります。',
  'The line that opens `details`: `Details`.': '`details` を開く行の文。既定は `Details`。',
  'In place of the drawing of the `kind`. `null` shows none.':
    '`kind` の絵の代わりに出すもの。`null` なら絵を出しません。',
  'Where the title is in the outline. `1` for a page of its own, `2` or `3` inside a page.':
    '題が見出しの何段目か。1 枚のページなら `1`、ページの中なら `2` か `3`。',
  'Smaller, for a part of a page that failed: a card, a panel.':
    '小さく出します。カードやパネルなど、ページの一部が失敗したときに使います。',
  'As high as the window, with the message in the middle: for a page that shows nothing else.':
    '画面の高さいっぱいにして、文を真ん中に置きます。ほかに何も出さないページで使います。',
  'The drawing of a kind of error. Only for the eye: the words beside it say what happened.':
    'エラーの種類ごとの絵。見るためだけのもので、何が起きたかは横の文が伝えます。',
  'What went wrong, as far as the drawing and the words go.':
    '何が起きたか。絵と文は、これで決まります。',
  'Shown when there are no rows: an `Empty`.': '行が無いときに出すもの。`Empty` を渡します。',
  'There is more: called when the end comes into sight, or when the button is pressed. Add the items that come to the ones that are there. Leave it out once there is no more.':
    '続きがあるときに渡します。終わりが見えたときか、ボタンが押されたときに呼ばれます。届いた項目は、すでにある項目に足してください。続きがなくなったら省きます。',
  'How more is asked for: by itself at the end (`scroll`), or with a button. Take `button` when something follows that has to stay in reach, such as the footer of the page.':
    '続きの求め方。終わりで自動で求める（`scroll`）か、ボタンで求めます。ページのフッターのように、あとに続くものへ届く必要があるときは `button` にします。',
  'Items are on their way: `true`, or the words to say it with. The ones that are there stay.':
    '項目を読み込んでいるとき。`true` か、それを伝える言葉を渡します。すでにある項目は残ります。',
  'Why the items did not come, for the user. The ones that are there stay.':
    '項目を読み込めなかった理由。使う人に向けて書きます。すでにある項目は残ります。',
  'With `error`: shows a button to try again.': '`error` があるときに、やり直すボタンを出します。',
  'Shown at the end once there is no more: `No more orders`.':
    '続きがなくなったときに、終わりに出すもの。例: `No more orders`',
  'Draws an item: a line of text, or a row of your own.':
    '項目を描きます。1 行の文字でも、自分で作った行でもかまいません。',
  'Shown when there are no items: an `Empty`.': '項目が無いときに出すもの。`Empty` を渡します。',
  'Its title becomes a button that sorts by it.': '題が、その列で並べ替えるボタンになります。',
  'For numbers: at the end, so that the digits stand under each other.':
    '数の列のため。桁がそろうように、端に寄せます。',
  'What is in it, for screen readers.': '何が入っているか。読み上げソフト用です。',
  'The ids of the items that are open.': '開いている項目の id。',
  'No line around it until it is pointed at: for a bar, a row, or beside a more important one.':
    '指すまで枠を出しません。バーや行の中、またはもっと大事なボタンの横で使います。',
  '`s` for rows and narrow bars.': '行や狭いバーでは `s`。',
  'Gets what is open then, and the item that was opened or closed. Without it, all stays as it is.':
    'そのあと開いている項目と、開いた（閉じた）項目を受け取ります。省くと、開け閉めできなくなります。',
  'Whether a letter leads to the next item that starts with it. Not where letters are shortcuts.':
    '文字を打つと、その文字で始まる次の項目に移るか。文字をショートカットに使う所では `false` にします。',
  'Draws the content of a row, in place of the arrow, the icon and the title. A link or a button in it does its own work: Enter on the row presses the first one. Keep the function the same while nothing changes, and the rows are not drawn again.':
    '矢印・アイコン・題の代わりに、行の中身を描きます。中のリンクやボタンは自分の仕事をし、行で Enter を押すと最初の 1 つが押されます。何も変わらない間は同じ関数を渡すと、行を描き直しません。',
  'The id of what names a row, when `children` puts more in it than its name.':
    '行の名前になる要素の id。`children` で名前以外のものも行に入れるときに使います。',
  'An item was pressed, or Enter or Space on it.':
    '項目が押されたか、その上で Enter か Space が押されました。',
  'The id of the chosen item.': '選んだ項目の id。',
  'What is in it. An empty list is a folder with nothing in it.':
    '中に入っているもの。空の配列は、何も入っていないフォルダです。',
  'The height of each item, in pixels. All of them have the same.':
    '項目の高さ（ピクセル）。どれも同じです。',
  'The height of the part that shows, in pixels.': '見えている部分の高さ（ピクセル）。',
  'What the color is for, for screen readers.': '何の色か。読み上げソフト用です。',
  'As `#5b5bd6`.': '`#5b5bd6` の形。',
  "The names of the parts: `{ h: 'Hue', s: 'Saturation', v: 'Brightness', hex: 'Hex' }`.":
    "部分ごとの名前。例: `{ h: 'Hue', s: 'Saturation', v: 'Brightness', hex: 'Hex' }`",
  'For the digits that screen readers hear: `ar-EG`.':
    '読み上げソフトが読む数字のため。例: `ar-EG`。',
  'Colors to take at once, such as those of the brand.': 'すぐに選べる色。ブランドの色など。',
  'What to put in it: `Drop pictures here, or choose them`.':
    '何を入れる所か。例: `Drop pictures here, or choose them`',
  'More about it, such as the kinds and the size.': '種類や大きさなど、詳しいこと。',
  'As in HTML: `image/*,.pdf`.': 'HTML と同じ書き方。例: `image/*,.pdf`',
  'Files that were dropped and that `accept` does not take. Say so, with a `Notice`.':
    '落とされたうち、`accept` に合わないもの。`Notice` で伝えてください。',
  'Called with all of them, in the new order.': '新しい順番で、全部の項目が渡されます。',
  'The name of the handle: `(title) => "Move " + title`.':
    '持ち手の名前。例: `(title) => "Move " + title`',
  'Said after a move: `(title, place, count) => title + ", " + place + " of " + count`.':
    '動かした後に読み上げられる言葉。例: `(title, place, count) => title + ", " + place + " of " + count`',
  'At the end of each row, where they stay while the text wraps: a button, a menu.':
    '行の右端に置くもの。ボタンやメニューを渡します。文が長くて折り返しても、右端に残ります。',
  'As wide as the place it is in, such as a phone. Else as wide as its days.':
    '置いた場所の幅いっぱいに広げます。スマートフォンの画面などで使います。省くと、日の並びに合わせた幅になります。',
  'What shows of an item. Else its title.': '項目の見せ方。省くと題が出ます。',
  '`s` for rows and narrow bars, `l` for the main thing on a page and for fingers.':
    '`s` は行や狭いバーに、`l` はページでいちばん大事なものや指で押すものに。',
  "Another color than the app's accent. The text on it is black or white by itself. With it, `style` has to be an object.":
    'アプリのアクセントとは別の色。上の文字は自動で黒か白になります。一緒に使う `style` はオブジェクトで書きます。',
  'For its place on the page, such as the width.': '幅など、ページの中での置き方のため。',
  "The app's own colors, corners and fonts: `{ accent: { light: '#0f7b4d', dark: '#5fd39f' } }`. The text on a color and the pale one behind text come with it. A provider inside keeps them.":
    "アプリの色、角丸、書体。例: `{ accent: { light: '#0f7b4d', dark: '#5fd39f' } }`。色の上の文字と、文字の後ろの薄い色も一緒に決まります。中に置いたプロバイダーにも引き継がれます。",
  "A button in it, such as `{ label: 'Undo', onPress: undo }`. The toast then stays until it is closed.":
    "中に置くボタン。例: `{ label: 'Undo', onPress: undo }`。ボタンがあると、閉じるまで消えません。",
  'At the end of the bar: a theme switch, a menu of the account.':
    'バーの終わりに置くもの。テーマの切り替えや、アカウントのメニューなど。',
  'Goes to another page of the app without loading it: `navigate={router.push}`. It gets the `href` of the links in it. Those to other sites, to a new tab or with `rel="external"` stay with the browser.':
    'アプリの別のページへ、読み込み直さずに移動します。例: `navigate={router.push}`。中のリンクの `href` を受け取ります。ほかのサイトや新しいタブへのリンクと、`rel="external"` の付いたリンクはブラウザーに任せます。',
  'How long it stays, in seconds.': '出ている長さ（秒）。',
  'How wide the content gets: 400px for a sign-in, 720px for a form or a text, 1100px, or all there is.':
    '中身の幅の上限。ログインなら 400px、フォームや文章なら 720px、ほかに 1100px か、画面の幅いっぱい。',
  'In the middle of the window, for a page with one small thing on it.':
    '中身をウィンドウの真ん中に置きます。小さいものが 1 つだけのページに使います。',
  'Its name in a form that is sent, with the `id` of what is chosen.':
    'フォームで送るときの名前。選んだものの `id` が送られます。',
  'Keeps it on one line. For short values, which a narrow window would break, Japanese ones most of all.':
    '折り返さずに 1 行で見せます。狭い画面で折り返されると困る短い値に使います。日本語では特に役立ちます。',
  'Left out, the browser keeps it: read it from the form, and start it with `defaultChecked`.':
    '書かなければブラウザーが状態を持ちます。値はフォームから読み、はじめの状態は `defaultChecked` で渡します。',
  'Sends a form instead: the address it is posted to, which works without client JavaScript, or in React a server action.':
    '代わりにフォームを送ります。送り先のアドレスを書くと、クライアントの JavaScript が無くても動きます。React ではサーバーアクションも渡せます。',
  "The address of a page: `(page) => '/orders?page=' + page`, or `/orders?page={page}`, which a server component can give too. Links work before any client JavaScript, and in a new tab.":
    "ページごとのアドレス。`(page) => '/orders?page=' + page` か、サーバーコンポーネントからも渡せる `/orders?page={page}`。リンクはクライアントの JavaScript より先に使えて、新しいタブでも開けます。",
  'The id of a `Dialog` or a `Drawer` to open, as in `Button`.':
    '開く `Dialog` か `Drawer` の id。`Button` と同じです。',
  'The id of a `Dialog` to open, as in `Button`.': '開く `Dialog` の id。`Button` と同じです。',
  'The id of one to close.': '閉じるものの id。',
  'The name of the app, at the start of the bar on top.':
    'アプリの名前。上のバーの始まりに出ます。',
  "The names of the two fields in a form that is sent: `['from', 'to']`.":
    "フォームで送るときの、2 つの欄の名前。例: `['from', 'to']`。",
  'The page itself.': 'ページの中身。',
  'Beside the content, at the end: the details of what is chosen, settings, the headings of the page, a chat. A button in the bar closes and opens it. On a small screen it is in a `Drawer`.':
    '中身の横、終わりの側に出すもの。選んだものの詳細、設定、ページの見出しの一覧、チャットなど。バーのボタンで閉じたり開いたりできます。小さい画面では `Drawer` に入ります。',
  'What `aside` is, for its button, for screen readers and for the drawer: `Details`.':
    '`aside` の名前。そのボタン、読み上げソフト、`Drawer` の題が使います。例: `Details`。',
  'Whether `aside` is open, where the app keeps that: with `onAsideOpenChange`.':
    '`aside` が開いているかどうか。アプリの側で持つときに、`onAsideOpenChange` と一緒に渡します。',
  'Whether it is open at first, where the app does not keep that. Open unless this is `false`.':
    'アプリの側で持たないときに、最初に開いているかどうか。`false` でなければ開いています。',
  'The edge of `aside` can be dragged, and moved with the arrow keys: from 240px to 640px.':
    '`aside` の端をドラッグするか矢印キーで動かして、幅を 240px から 640px のあいだで変えられます。',
  'How wide `aside` is, in px, where the app keeps that: with `onAsideWidthChange`.':
    '`aside` の幅（px）。アプリの側で持つときに、`onAsideWidthChange` と一緒に渡します。',
  'How wide it is at first: 320px.': '最初の幅。書かなければ 320px。',
  'The button of the menu is in a wide window too, and hides the pages and shows them again. With `rail` they are not hidden but become a narrow row of icons: give every item of the `NavList` an `icon`.':
    'メニューのボタンが広い画面にも出ます。押すとページの一覧が隠れ、もう一度押すと戻ります。`rail` にすると、隠れる代わりにアイコンだけの細い列になります。`NavList` のどの項目にも `icon` を付けてください。',
  'The edge of the pages can be dragged, and moved with the arrow keys: from 180px to 480px.':
    'ページの一覧の端をドラッグするか矢印キーで動かして、幅を 180px から 480px のあいだで変えられます。',
  'How wide the pages are, in px, where the app keeps that: with `onNavWidthChange`.':
    'ページの一覧の幅（px）。アプリの側で持つときに、`onNavWidthChange` と一緒に渡します。',
  'How wide they are at first: 220px.': '最初の幅。書かなければ 220px。',
  'The name of the list, for screen readers: `Pages`.':
    '一覧の名前。読み上げソフトが使います。例: `Pages`。',
  'Only the icons, with the titles as their names and tooltips, and without the pages below others. An item without an icon shows its first letter. Inside an `AppLayout` that folds its pages (`navCollapsible="rail"`) this happens by itself.':
    'アイコンだけを見せます。題はアイコンの名前とツールチップになり、下の階層のページは出ません。アイコンの無い項目は、題の最初の 1 文字を見せます。ページを畳む `AppLayout`（`navCollapsible="rail"`）の中では、自動でこの形になります。',
  'The few main pages, as a `BottomNav`: a bar at the bottom of a narrow window, as phone apps have it. A wide window does not show it, so the same pages belong in `nav` too.':
    '主なページ（`BottomNav`）。スマホのアプリのように、狭い窓の下にバーで出ます。広い窓には出ないので、同じページを `nav` にも入れます。',
  "A link at the start of the bar that goes one level up: `{ href: '/orders', label: 'Orders' }`.":
    "バーの始まりに置く、1 つ上へ戻るリンク。例: `{ href: '/orders', label: 'Orders' }`",
  'One or two words: it is always shown below the icon.':
    '1 語か 2 語。いつもアイコンの下に出ます。',
  'The name of this part of the page: `Main pages`.': 'ページのこの部分の名前。例: `Main pages`',
  'Two to five places: more do not fit a phone.':
    '2 つから 5 つ。それより多いとスマホに収まりません。',
  'The pages, as a `NavList`: at the side, and on a small screen in a `Drawer` behind a button.':
    'ページの一覧（`NavList`）。横に出ます。小さい画面では、ボタンで開く `Drawer` に入ります。',
  'What it does is going on: it turns, and another press does nothing. It keeps the focus, which a `disabled` one loses.':
    '押したことの途中です。印が回り、もう一度押しても何も起きません。`disabled` と違い、フォーカスは残ります。',
  'What the form sends along, as hidden fields.':
    'フォームで一緒に送るもの。非表示の欄で書きます。',
  'A few words in bold above the text, when the text is longer than a sentence.':
    '文の上に太字で出す短い言葉。文が 1 文より長いときに付けます。',
  'Shows a button to close it, and is called when it is pressed. The app takes the notice away: leave it out for what has to stay until it is solved.':
    '渡すと閉じるボタンが出て、押されたときに呼ばれます。通知を消すのは使う側です。解決するまで残すものには渡しません。',
  'Shows a button to close it, and is called when it is pressed. The app takes the notice away: leave it out for what has to stay until it is solved. Take it out of the `NoticeArea`: its time is over, or the user closed it.':
    '閉じるボタンが出て、押されたときに呼ばれます。ここで `NoticeArea` から取り除きます。時間が過ぎたときにも呼ばれます。',
  'A drawing above the words: `<SearchIcon />`. It says nothing by itself.':
    '言葉の上に出す絵。例: `<SearchIcon />`。絵だけでは何も伝えません。',
  'What is missing, in a few words: `No results`.': '何が無いのかを短く書きます。例: `No results`',
  'Why, or how to get something here. Alone, it is the whole message.':
    '無い理由か、どうすれば出るか。これだけを渡すと、これが全文になります。',
  'Below the words: the `Button` that brings the first thing here.':
    '言葉の下に置くもの。最初の 1 つを作る `Button` など。',
  'What the box holds, in bold at its top. With `level` it is a heading.':
    '箱の中身の名前。上に太字で出ます。`level` を付けると見出しになります。',
  'Makes the title a heading, so that screen readers can go from one card to the next.':
    '題名を見出しにします。読み上げソフトでカードからカードへ移れます。',
  'Beside the title, at the end of its line: a `Button`, a `Badge`.':
    '題名の行の終わりに置くもの。`Button` や `Badge` など。',
  'Below a line at the bottom: what goes on from here, or when it was changed.':
    '下の線の下に置くもの。この先の操作や、変更した日など。',
  'The picture. Without one, or when it cannot be loaded, the first letters of the name show.':
    '写真。無いときと読み込めないときは、名前の頭文字が出ます。',
  '`s` for a row of a table or a line of text, `xl` for the page of a person.':
    '`s` は表の行や文の中に置くとき、`xl` はその人のページに置くとき。',
  'With corners: a team, a project or a company, where a circle is a person.':
    '角のある形にします。チーム・プロジェクト・会社に使い、丸は人に使います。',
  'Who they are, for screen readers: `Members`.': '誰なのか。読み上げソフト用です。例: `Members`',
  'The people, the most important first.': '人の一覧。大事な人を先に書きます。',
  'How many are shown. The rest is a number: `+3`.':
    '何人まで見せるか。残りは `+3` のような数になります。',
  'What the buttons have in common, for screen readers: `Text style`.':
    'ボタンに共通すること。読み上げソフト用です。例: `Text style`',
  '`Button`s, `ButtonLink`s, `ToggleButton`s or a `MenuButton`.':
    '`Button`・`ButtonLink`・`ToggleButton`・`MenuButton` を入れます。',
  'For its place on the page.': 'ページの中での置き方のため。',
  'Width by height: `16 / 9`, `1`.': '幅を高さで割った値。例: `16 / 9`、`1`',
  'One picture, video, map or frame. It fills the box, and is cut where it does not fit.':
    '写真・動画・地図・フレームのどれか 1 つ。箱いっぱいに広がり、収まらない分は切れます。',
  'The text, as plain text.': '文。文字だけで渡します。',
  'What was looked for: one word or several. Upper and lower case are the same.':
    '探した言葉。1 つでもいくつでも渡せます。大文字と小文字は区別しません。',
  'What is rated, for screen readers: `Your rating`.':
    '何の評価か。読み上げソフト用です。例: `Your rating`',
  'How many stars are chosen. In a view that only shows it, halves and the like are drawn too.':
    '選ばれている星の数。見せるだけのときは、半分などの値もそのまま描きます。',
  'The stars it starts with, where the browser keeps the value: a form without client JavaScript.':
    '最初の星の数。値をブラウザーに任せるとき（クライアントの JavaScript が無いフォーム）に使います。',
  'How many stars there are.': '星の数。',
  'The name it is sent under in a form. Without one it is not sent.':
    'フォームで送るときの名前。無ければ送られません。',
  'Only shows a rating, as one picture with its value in words.':
    '評価を見せるだけにします。値を言葉で持つ 1 枚の絵になります。',
  'The moment: a `Date`, a time in milliseconds, or text that `Date` reads (ISO 8601).':
    '時刻。`Date`、ミリ秒の数、`Date` が読める文字（ISO 8601）のどれかで渡します。',
  "The moment to count from. With it the words never change by themselves, and a server writes the same as the browser. Without it, the browser's clock is used and the words keep up with it.":
    '数え始める時刻。渡すと言葉はひとりでに変わらず、サーバーとブラウザーが同じ文字を書きます。渡さないとブラウザーの時計から数え、時間が経つと言葉も変わります。',
  'Left out, the language of the provider or of the page.':
    '省くと、プロバイダーかページの言語になります。',
  'What the number is: `Orders today`.': '何の数字か。例: `Orders today`',
  "The number, already in the form of the reader's country: `1,204`, `¥3,400`.":
    '数字。読む人の国の書き方にしてから渡します。例: `1,204`、`¥3,400`',
  'The number it was before, smaller and in front of `value`: from `3.6 hours` to `11.5 hours`.':
    '前の数字。`value` の前に小さく出ます。例: `3.6 hours` から `11.5 hours`',
  '`l` is for the one number that a page is about.':
    '`l` は、ページの主役になる 1 つの数字に使います。',
  'How it changed, in words that say the direction themselves: `12% more than last week`.':
    'どう変わったか。向きが言葉で分かるように書きます。例: `12% more than last week`',
  'An arrow in front of `change`. It is not read: the words say it.':
    '`change` の前の矢印。読み上げません。向きは言葉で伝えます。',
  'Whether the change is good or bad. Up is not always good, so it is yours to say.':
    '変化が良いか悪いか。増えるのがいつも良いとは限らないので、使う側が決めます。',
  'Small, below everything: where the number comes from, or when.':
    'いちばん下に小さく出すもの。数字の出どころや、いつの数字かなど。',
  'What the list is of, for screen readers: `History of the order`.':
    '何の一覧か。読み上げソフト用です。例: `History of the order`',
  '`TimelineItem`s, in the order they happened or will happen.':
    '`TimelineItem` を、起きた順か起きる順に入れます。',
  'Tells the events apart.': '出来事を見分けるための id。',
  'When it happened, as a clock on the wall shows it: `2026-12-22T09:30`. A day alone has no time.':
    '起きた時刻。壁の時計が示すとおりに書きます。例: `2026-12-22T09:30`。日だけなら時刻は出ません。',
  'The `key` of one of `kinds`: it gives the dot its color and shape.':
    '`kinds` のどれかの `key`。点の色と形が決まります。',
  'How large the dot is. Say in `title` what makes it large: the size is for the eye.':
    '点の大きさ。目で見るためのものなので、大きくした訳は `title` にも書きます。',
  'What is under `kind` in the events of this kind.': 'この種類の出来事の `kind` に入っている値。',
  'Its name, above the rows and at each event.': '名前。行の上と、それぞれの出来事に出ます。',
  'The color of its dots.': '点の色。',
  'A filled dot or a ring, so that the color is not the only sign.':
    '塗った点か輪か。色だけに頼らずに見分けるためのものです。',
  'Tells the periods apart.': '期間を見分けるための id。',
  'What went on: `Outage`.': '続いていたこと。例: `Outage`。',
  'When it began: `2026-12-22T09:40`, or a whole day, `2026-12-22`.':
    '始まり。`2026-12-22T09:40` のような時刻か、`2026-12-22` のような日。',
  'When it ended. A whole day is the last one it was on. Left out, it still goes on.':
    '終わり。日で書くと、その日いっぱいまで続きます。省くと、まだ続いています。',
  'The color of the band. Left out, `danger`.': '帯の色。省くと `danger`。',
  'What the list is of, for screen readers: `Events of the server`.':
    '何の一覧か。読み上げソフト用です。例: `Events of the server`',
  'What happened, in any order.': '起きたこと。順は問いません。',
  'What a row stands for.': '1 行が表す長さ。',
  'The kinds of events, with their names, colors and shapes.':
    '出来事の種類。名前と色と形を持ちます。',
  'What went on for a while: a band beside the rows.': 'しばらく続いたこと。行の横の帯になります。',
  'The first time to show, even if nothing happened: `2026-12-22T00:00`. Left out, the first event or period.':
    '出し始める時刻。何も起きていなくても出ます。例: `2026-12-22T00:00`。省くと、最初の出来事か期間から。',
  'The last time to show. The hour or day it is in is still there. Left out, the last event or end of a period.':
    '出し終える時刻。その時刻を含む時間や日までは出ます。省くと、最後の出来事か、期間の終わりまで。',
  'Instead of the rows when there are none.': '行が 1 つも無いときに、代わりに出すもの。',
  'What happened, in a few words.': '起きたことを短く書きます。',
  'When, as text: a `RelativeTime`, a date.':
    'いつのことか。文字で渡します。`RelativeTime` や日付など。',
  'In the dot on the line: `<CheckIcon />`. It says nothing by itself.':
    '線の上の点に入れる絵。例: `<CheckIcon />`。絵だけでは何も伝えません。',
  'The color of the dot. Never the only sign: the title says the same.':
    '点の色。色だけに意味を持たせず、同じことを題名でも伝えます。',
  'More about it, below the title.': '題名の下に出す詳しい話。',
  '`l` has room for a few characters in its middle.': '`l` は真ん中に数文字を書けます。',
  'In the middle of an `l` one, for the eye: `70%`. Screen readers get the value itself.':
    '`l` の真ん中に出す文字。目で見るためのものです。例: `70%`。読み上げソフトには値そのものが伝わります。',
  'A preview of what the link leads to: a person, a page. Nothing that is only here, and nothing to press: a touch screen does not show it, and a screen reader goes on to the link.':
    'リンク先の予告。人やページのあらましを書きます。ここにしか無いことと、押すものは入れません。タッチの画面には出ず、読み上げソフトはそのままリンクへ進みます。',
  'The side of the link that the card lines up with.': 'カードをリンクのどちら側にそろえるか。',
  'The link, or the name that the card says more about.':
    'リンク。または、カードが詳しく説明する名前。',
  'What the actions are for, for screen readers: `Actions for the file`.':
    '何に対する操作かを、読み上げソフトに伝える名前。例: `Actions for the file`。',
  'What the menu belongs to: a row, a card, a picture.':
    'このメニューの持ち主。行、カード、絵など。',
  'The choice, in a few words.': '選択肢を数語で。',
  'What choosing it means: a price, what comes with it.':
    '選ぶとどうなるか。値段や、付いてくるものを書きます。',
  'Before the words: an icon, a picture.': '言葉の前に置くアイコンや絵。',
  '`circle` for a face or an icon, `box` for a picture or a card. Left out, lines of text.':
    '`circle` は顔写真やアイコン、`box` は絵やカードの形。省くと文字の行になります。',
  'Of a `circle` or a `box`, in any CSS length: `40px`, `100%`. A circle is as high as it is wide.':
    '`circle` と `box` の幅。CSS の長さで書きます。例: `40px`、`100%`。丸の高さは幅と同じになります。',
  'Of a `box`.': '`box` の高さ。',
  'A tab with `disabled` is in the row, and can be neither chosen nor reached with the keys.':
    '`disabled` を付けたタブは並びには出ますが、選べず、キーでも行けません。',
  'What the text is, for screen readers: `Title`.': '何の文字か。読み上げソフト用です。例: `Title`',
  'Told the new text on Enter and when the focus leaves the field. Not on Escape, nor when nothing changed.':
    'Enter を押したときと、欄からフォーカスが出たときに、新しい文字が渡されます。Escape のときと、何も変わっていないときは呼ばれません。',
  'Shown while there is no text: `Add a title`.': '文字が無い間に出す言葉。例: `Add a title`',
  'The name of the button that starts it: `(label) => "Edit " + label`.':
    '編集を始めるボタンの名前。例: `(label) => "Edit " + label`',
  'What the handle resizes, for screen readers: `Sidebar`.':
    '線が広さを変える部分の名前。読み上げソフト用です。例: `Sidebar`',
  'How much of the room the first part takes, in percent.':
    '最初の部分が取る広さ。パーセントで書きます。',
  'The least and the most the first part takes, in percent.':
    '最初の部分が取る広さの下限と上限。パーセントで書きます。',
  'One part above the other.': '上下に分けます。',
  'The first part: at the start, or at the top.': '最初の部分。書き始めの側か、上に出ます。',
  'The second part, which takes the rest.': '2 つ目の部分。残りの広さを取ります。',
  'The chosen time, as `09:30` in every language. Left out, the list keeps it itself.':
    '選ばれている時刻。どの言語でも `09:30` の形です。渡さなければ、一覧が自分で持ちます。',
  'The time that is chosen at first, where the app does not keep it.':
    '最初に選ばれている時刻。アプリが値を持たないときに使います。',
  'The first and the last time of the list: `09:00`, `18:00`.':
    '一覧の最初と最後の時刻。例: `09:00`、`18:00`',
  'How far apart the times are, in minutes.': '時刻の間隔。分で書きます。',
  'Shown while no time is chosen: `Choose a time`. Without it, the first time is chosen.':
    '時刻が選ばれていない間に出す言葉。例: `Choose a time`。渡さなければ、最初の時刻が選ばれます。',
  'The language and the country that say whether there are 12 or 24 hours.':
    '12 時間制か 24 時間制かを決める言語と国。',
  'Given by a `FormField`, whose label then names both lists.':
    '`FormField` から渡されます。そのラベルが両方の一覧の名前になります。',
  'The chosen month, as `2026-03` in every language. Undefined while one of the two is not chosen.':
    '選ばれている月。どの言語でも `2026-03` の形です。月と年のどちらかが選ばれていない間は undefined です。',
  'The first and the last month to choose: `2020-01`, `2030-12`. Their years are the list of years.':
    '選べる最初と最後の月。例: `2020-01`、`2030-12`。年の一覧はこの 2 つの年の間になります。',
  'The language that says the names of the months, and whether the year comes first.':
    '月の名前と、年を先に置くかどうかを決める言語。',
  'Only an item that holds no others can be chosen. One that does opens and closes.':
    '中にほかの項目を持たない項目だけを選べるようにします。持つ項目は開閉するだけになります。',
  'Shown while nothing is chosen: `Choose a folder`.':
    '何も選ばれていない間に出す言葉。例: `Choose a folder`',
  'The tree to choose from. An item with `children` holds others.':
    '選ぶもとになるツリー。`children` のある項目は中にほかの項目を持ちます。',
  'What is on it, for screen readers.': '何が載っているか。スクリーンリーダーが読みます。',
  'From the first step to the last.': '最初の段階から最後の段階までの列。',
  'The cards of all columns. Those of one column are in their order.':
    '全部の列のカード。同じ列のカードはこの順に並びます。',
  'Called with all cards, the moved one in its new column and place, and with where that is.':
    '動かしたカードを新しい列と場所に置いた全部のカードと、その場所が渡されます。',
  'The buttons that take a card to another column: `(column) => "Move to " + column`.':
    'カードを別の列へ動かすボタンの名前。例: `(column) => "Move to " + column`',
  'Said after a move: `(title, column, place, count) => title + ", " + column + ", " + place + " of " + count`.':
    '動かしたあとに読み上げる言葉。例: `(title, column, place, count) => title + ", " + column + ", " + place + " of " + count`',
  'What shows of a card. Else its title.': 'カードに見せるもの。なければタイトルです。',
  'A cell was changed: put the text into the row, or refuse it by leaving the row as it is.':
    'セルが変更されたときに呼ばれます。渡された文字列を行に入れます。行をそのままにすれば変更を断れます。',
  'The text of the cell: what is edited, and what is handed back changed.':
    'セルの文字列。編集されるのも、変更されて渡されるのもこの文字列です。',
  'What shows of it while it is not edited, such as a `Badge`. Else the text.':
    '編集していない間に見せるもの。`Badge` など。なければ文字列をそのまま見せます。',
  'How it is edited: as text, as a number, or as one of a few (`[{ id, title }]`, where `value` gives the id). Without it the cells are only read.':
    '編集のしかた。文字、数、少ない中からの 1 つのどれかです。選択肢は `[{ id, title }]` と書き、`value` は id を返します。なければセルは読むだけです。',
  'Whose schedule it is, for screen readers.': 'だれの予定表か。スクリーンリーダーが読みます。',
  'A day that is shown, `2026-12-22`: with its month, with its week, or alone.':
    '表示する日。`2026-12-22` の形です。その日の月、その日の週、その日だけのどれかで表示します。',
  'With it, there is a switch between the views, and the number of a day leads to that day.':
    'これがあると、表示の切り替えが出ます。日の数字を押すとその日の表示に移ります。',
  'A press on an event: open it, in a `Dialog` for one.':
    '予定を押したときに呼ばれます。`Dialog` などでその予定を開きます。',
  'A press on the button of a day, or on a free hour: add an event at these times, or ask for the rest first.':
    '日のボタンか空いている時間を押したときに呼ばれます。渡された時間に予定を足すか、先に残りの項目を尋ねます。',
  'The language and the country: the words, the day a week begins with, 12 or 24 hours.':
    '言語と国。言葉、週の最初の曜日、12 時間と 24 時間のどちらで書くかが決まります。',
  'The time it is, `2026-12-22T09:30`: a line marks it in the hours. Without it there is no line.':
    'いまの時刻。`2026-12-22T09:30` の形です。時間の中のその位置に線が引かれます。なければ線は出ません。',
  'The first and the last hour of a day that always show. Events outside them add their hours.':
    '1 日のうち、いつも見せる最初と最後の時間。その外に予定があれば、その時間も見せます。',
  'How many events of a day the month shows before it counts the rest.':
    '月の表示で、1 日に見せる予定の数。残りは件数で見せます。',
  '`Previous month`, or week, or day.': '`Previous month`。週と日の表示では、前の週と前の日です。',
  '`Next month`, or week, or day.': '`Next month`。週と日の表示では、次の週と次の日です。',
  'The name of the switch between the views: `View`.': '表示の切り替えの名前。例: `View`',
  'The button of a day that adds an event: `(day) => "Add on " + day`.':
    'その日に予定を足すボタンの名前。例: `(day) => "Add on " + day`',
  'The events of a day that the month does not show: `(count) => count + " more"`.':
    '月の表示で見せていない予定の数え方。例: `(count) => count + " more"`',
  '`2026-12-22T09:30`, as the clock on the wall shows it, or `2026-12-22` for whole days. Both ends are written the same way.':
    '`2026-12-22T09:30` の形。壁の時計に見えるとおりに書きます。終日の予定は `2026-12-22` と書きます。始まりと終わりは同じ形で書きます。',
  'When it is over. For whole days the last of them.': '終わる時刻。終日の予定では最後の日です。',
  'What the chart shows, in a few words: its name for screen readers, and the caption of its table.':
    'チャートが何を表すかを短く書きます。スクリーンリーダーが読む名前と、表のキャプションになります。',
  'One row for each place along the horizontal axis, in order.':
    '横の軸に並ぶ場所ごとに 1 行。並べる順に書きます。',
  "The key of the name of a row: `day` for `{ day: 'Mon', orders: 12 }`.":
    "行の名前が入っているキー。`{ day: 'Mon', orders: 12 }` なら `day`。",
  'What is drawn: for each series the key of its numbers, and its name.':
    '描くもの。系列ごとに、数字が入っているキーと名前を書きます。',
  "How numbers are written: options of `Intl.NumberFormat` such as `{ style: 'percent' }`, or a function.":
    "数の書き方。`{ style: 'percent' }` のような `Intl.NumberFormat` のオプションか、関数。",
  'Where the value axis starts. Left out, at zero, or below it when there are negative numbers.':
    '値の軸の始まり。省くと 0 から。負の数があるときは 0 より下から。',
  'Where the value axis ends. Left out, at a round number above the largest value.':
    '値の軸の終わり。省くと、いちばん大きい値より上のきりのよい数。',
  'The height of the plot in pixels, without the legend and the names. Left out, 200.':
    '描く領域の高さ（ピクセル）。凡例と名前は含みません。省くと 200。',
  'The names of the series above the plot. Left out, they are there when there are two or more.':
    '描く領域の上に出す系列の名前。省くと、系列が 2 つ以上のときに出ます。',
  '`false` takes away the link that opens the numbers as a table. Screen readers get the table either way.':
    '`false` にすると、数字を表で開くリンクが無くなります。どちらでも、スクリーンリーダーには表が届きます。',
  'The heading of the first column of the table: what `x` is, such as `Day`.':
    '表の最初の列の見出し。`x` が何かを書きます（`Day` など）。',
  'The words of the link to the table. Left out: "Data table", in English, Japanese or Chinese.':
    '表を開くリンクの言葉。省くと「Data table」が英語、日本語、中国語のどれかで出ます。',
  'A locale for the numbers, such as `de-DE`. Left out, that of `UiProvider`, then of the page.':
    '数字のロケール（`de-DE` など）。省くと `UiProvider` のもの、それも無ければページのもの。',
  'The series of a row on top of each other, as parts of one bar, instead of side by side.':
    '1 行の系列を横に並べず、1 本の棒の部分として積み重ねます。',
  'A light fill from each line down to zero. Best with one series: fills of several hide each other.':
    '線から 0 までを薄く塗ります。系列が 1 つのときに向きます。いくつもあると、塗りが互いを隠します。',
  'What the line says, in words, for screen readers: `Orders, last 12 weeks: up from 120 to 176`. Nothing else of it is read.':
    '線が表すことを言葉で書きます。スクリーンリーダー用です（`Orders, last 12 weeks: up from 120 to 176`）。ほかには何も読まれません。',
  'The numbers in order, the newest last. `null` leaves a gap.':
    '数を順に並べます。いちばん新しいものが最後。`null` の所は線が切れます。',
  'One of the eight chart colors by its number, or any CSS color. Left out, the first.':
    '8 色のチャートの色の 1 つを番号で書くか、CSS の色を書きます。省くと 1 番。',
  'A light fill under the line.': '線の下を薄く塗ります。',
  'The Markdown: CommonMark with the tables, task lists, ~~strikethrough~~ and bare links of GitHub.':
    'Markdown の文章。CommonMark に、GitHub の表、タスクリスト、~~打ち消し線~~、記号なしのリンクを足したものを読みます。',
  'The level a `#` gets in a page that has its own `<h1>`: with `2`, `#` is an `<h2>`. None goes past `<h6>`.':
    '自分の `<h1>` があるページの中で `#` が何番目の見出しになるか。`2` なら `#` は `<h2>` です。`<h6>` より下にはなりません。',
  'Every line end in a paragraph is a line break, as in a comment on GitHub or a chat.':
    '段落の中の改行を全部そのまま改行にします。GitHub のコメントやチャットと同じです。',
  '`false` loads no pictures: each is a link with its description. For a text from a stranger, who would learn who opened it.':
    '`false` にすると画像を読み込まず、画像はその説明のリンクになります。知らない人の文章に使います。画像を読み込むと、誰が開いたかがその人に伝わるからです。',
  'Links open in a new tab.': 'リンクを新しいタブで開きます。',
  'With it, events are moved: dragged with a mouse, or with Shift and an arrow key. Called with the event and its new times, as long as before: put them into the event, or leave it to refuse.':
    'これがあると、予定を動かせます。マウスでつかむか、Shift と矢印キーで動かします。予定と、長さを変えない新しい時刻が渡されるので、予定に入れます。予定をそのままにすれば、動かすのを断れます。',
  'With it, events are made longer or shorter: at their lower edge with a pointer, or with Alt, Shift and an arrow key. Called with the event and its new times, which begin as before.':
    'これがあると、予定を長く、または短くできます。下の端をポインターでつかむか、Alt と Shift と矢印キーで変えます。予定と新しい時刻が渡されます。始まりの時刻は変わりません。',
  'Said after an event was moved or changed its length: `(title, when) => title + ", " + when`.':
    '予定を動かしたあとと、長さを変えたあとに読み上げる言葉。例: `(title, when) => title + ", " + when`',
  'Said after a move: `(title, when) => title + ", " + when`.':
    '動かしたあとに読み上げる言葉。例: `(title, when) => title + ", " + when`',
  'What the code is, for screen readers: `The example with a loop`.':
    'コードの説明。読み上げソフト用です。例: `The example with a loop`',
  'The JavaScript to run. `await` works at the top, `return` gives a value back, and so does a single expression such as `1 + 1`. TypeScript is not JavaScript: it does not run.':
    '実行する JavaScript。いちばん外側で `await` を使えます。値は `return` で返します。`1 + 1` のような 1 つの式だけなら、その値を返します。TypeScript は JavaScript ではないので動きません。',
  'Variables for the code, by name. They are copied (`structuredClone`): no functions, no elements.':
    'コードに渡す変数を、名前ごとに書きます。コピーして渡す（`structuredClone`）ので、関数や要素は渡せません。',
  "The HTML of the page the code runs in, `''` for an empty one. The page is shown. Without it the code runs in a worker: there is no `document`, and an endless loop can always be ended. Scripts and `onclick` in the HTML do not run, only `code` does.":
    "コードが動くページの HTML。空なら `''`。ページは表示されます。渡さないとコードは Worker で動きます。そのときは `document` が無く、無限ループもいつでも終了できます。HTML の中のスクリプトと `onclick` は動かず、動くのは `code` だけです。",
  'The height of that page, in pixels or as any CSS length.':
    'そのページの高さ。ピクセルの数か、CSS の長さ。',
  'Gives that page the theme of where it is: light or dark, and the colors and sizes as `--soroe-*` properties, for its CSS to use.':
    'そのページに、置いた場所のテーマを渡します。ライトとダークの別と、CSS で使う `--soroe-*` のプロパティ（色と大きさ）です。',
  "What the code may do: `network` (`true`, or a list of origins), `dialogs`, `popups`, `downloads`. It may do none of these unless you say so. The app's page, its cookies and its storage are out of its reach whatever you say.":
    'コードに許すこと: `network`（`true` かオリジンの一覧）、`dialogs`、`popups`、`downloads`。書かなければどれもできません。どう書いても、アプリのページ、Cookie、保存したデータには触れられません。',
  'After this many milliseconds the code is ended. `0` never ends it.':
    'このミリ秒が過ぎるとコードを終了します。`0` なら終了しません。',
  'The console takes this many lines in one run. The rest is dropped.':
    '1 回の実行でコンソールが受け取る行数。残りは捨てます。',
  'Runs the code as soon as it is there, and again after it has changed. Else it waits for the button.':
    'コードが表示されたときに実行し、変わったあとにも実行します。付けなければボタンを待ちます。',
  'The code has come to its end, or has been ended: what it gave, or the error.':
    'コードが終わったか、終了させられたときに呼ばれます。返した値かエラーを受け取ります。',
  'What is in the frame, for screen readers: `Map of the office`.':
    'フレームの中身。読み上げソフト用です。例: `Map of the office`',
  'The address of the page to show.': '見せるページのアドレス。',
  'HTML to show instead of an address, as a page of its own: a mail, a preview. Its scripts do not run and it cannot reach the page around it, unless `sandbox` says so.':
    'アドレスの代わりに見せる HTML。メールやプレビューなどを、独立したページとして見せます。`sandbox` で許さない限り、スクリプトは動かず、外側のページに手が届きません。',
  'The height in pixels, or any CSS length. With `fit`: the height until the page inside has said its own.':
    '高さ。ピクセルの数か、CSS の長さで書きます。`fit` があるときは、中のページが自分の高さを伝えるまでの高さです。',
  'Width by height, instead of a height: `16 / 9`.':
    '高さの代わりに書く、幅と高さの比率。例: `16 / 9`',
  'As tall as the page inside, also when that changes. Works by itself for `html` and for a page of the same origin; a page of another origin has to call `connectParent` (`@soroe/ui/frame`).':
    '中のページと同じ高さにします。高さが変わったときも付いていきます。`html` と同じオリジンのページではそのまま働き、別のオリジンのページは `connectParent`（`@soroe/ui/frame`）を呼ぶ必要があります。',
  'With `fit`: never lower than this, in pixels.':
    '`fit` があるとき、これより低くなりません。ピクセルで書きます。',
  'With `fit`: never taller than this, in pixels. The page inside then scrolls.':
    '`fit` があるとき、これより高くなりません。ピクセルで書きます。それより高い中のページはスクロールします。',
  'The width the page inside is laid out at, in pixels: `1280`. Where the frame is narrower, the page is shown smaller instead of being squeezed.':
    '中のページをレイアウトする幅。ピクセルで書きます。例: `1280`。フレームのほうが狭い所では、ページを押し縮めずに小さく見せます。',
  "What the page inside may do. Without it, a page of another origin runs its scripts and forms as itself, and cannot take the page around it elsewhere, open windows or start downloads; a page of the app's own origin runs them, but not as itself; `html` may do nothing. `false` takes the sandbox away. A page of the app's own origin can take off a sandbox that has both `allow-scripts` and `allow-same-origin`: say `false` for one that the app trusts.":
    '中のページにできること。書かないと、別のオリジンのページはそのページ自身としてスクリプトとフォームを動かしますが、外側のページを別の場所へ移す、ウィンドウを開く、ダウンロードを始める、はできません。アプリと同じオリジンのページは、スクリプトとフォームを動かしますが、そのページ自身としては動きません。`html` は何もできません。`false` は sandbox を外します。アプリと同じオリジンのページは、`allow-scripts` と `allow-same-origin` の両方がある sandbox を外せます。アプリが信頼するページには `false` と書きます。',
  'The device features the page inside may use, as the `allow` attribute: `fullscreen; clipboard-write`.':
    '中のページが使ってよい端末の機能。`allow` 属性と同じ書き方です。例: `fullscreen; clipboard-write`',
  '`eager` loads it with the page. Otherwise it loads when it comes near the screen.':
    '`eager` はページと一緒に読み込みます。それ以外は画面に近づいたときに読み込みます。',
  'Shown until the user asks for the frame: nothing is loaded before, so the other site learns nothing about the visit. A picture, or `true` for the button alone.':
    '利用者がフレームを頼むまで見せるもの。それまで何も読み込まないので、相手のサイトは訪問について何も知りません。絵を渡すか、ボタンだけにするなら `true` を渡します。',
  'After this many milliseconds without the page, the frame says so and offers to try again. `0` waits for ever. It cannot see a site that refuses to be framed: use `awaitLink` for that.':
    'このミリ秒の間にページが届かないと、フレームはそう伝え、もう一度試せるようにします。`0` はいつまでも待ちます。埋め込みを断るサイトは見分けられません。それには `awaitLink` を使います。',
  'The link to the page inside, from `useFrameLink`.':
    '中のページとのリンク。`useFrameLink` で作ります。',
  'The page counts as there only once it has connected (`connectParent` inside). This is the one way to notice a page that the browser did not show.':
    'ページがつながって（中で `connectParent` を呼んで）初めて、届いたものとして扱います。ブラウザーが表示しなかったページに気づく方法は、これだけです。',
  "The words when the page did not come, instead of the frame's own.":
    'ページが届かなかったときの言葉。フレーム自身の言葉の代わりに出ます。',
  'The page did not come in time.': 'ページが時間内に届かなかったときに呼ばれます。',
  'The user asked to try again. The frame loads the page again by itself.':
    '利用者がもう一度試すよう頼んだときに呼ばれます。ページはフレームが自分で読み込み直します。',
  "CSS for the page inside. It gets into `html`, into a page the app can read, and into a page that takes it (`connectParent({ takes: ['css'] })`). No other page can be given any.":
    "中のページ用の CSS。`html`、アプリが読めるページ、CSS を受け取るページ（`connectParent({ takes: ['css'] })`）に入ります。ほかのページには入れられません。",
  "Gives the page inside the theme of where the frame is: light or dark, and the colors and sizes as `--soroe-*` properties, for its CSS to use. For the same pages as `css` (`takes: ['theme']`).":
    "中のページに、フレームのある場所のテーマを渡します。ライトかダークかと、色と大きさが `--soroe-*` のプロパティとして渡り、中のページの CSS で使えます。渡せるページは `css` と同じです（`takes: ['theme']`）。",
  "Functions to run in the page inside when it has come, each made by `frameScript(fn, ...args)`. In `html` they run only where `sandbox` has `allow-scripts`; a page of another origin has to take them (`takes: ['scripts']`).":
    "中のページが届いたときに、そこで動かす関数。それぞれ `frameScript(fn, ...args)` で作ります。`html` では `sandbox` に `allow-scripts` があるときだけ動きます。別のオリジンのページは受け取ると書いている必要があります（`takes: ['scripts']`）。",
  'As `#5b5bd6`. With `alpha` also `#5b5bd680`, where the last two digits say how much shows.':
    '`#5b5bd6` の形。`alpha` を付けると `#5b5bd680` の形も使えます。最後の 2 桁が、どれだけ透けないかを表します。',
  'The parts, in any order and with any layout between them.':
    '中に置くパーツ。順番も、間のレイアウトも自由です。',
  'Lets the color be see-through. Put a `ColorSlider channel="alpha"` in for it.':
    '透ける色も選べるようにします。選ぶためのつまみとして `ColorSlider channel="alpha"` を中に置きます。',
  'Only for a part outside of a `ColorGroup`: the color, as `#5b5bd6`.':
    '`ColorGroup` の外で単体で使うときだけ指定します。`#5b5bd6` の形の色。',
  'Only for a part outside of a `ColorGroup`.': '`ColorGroup` の外で単体で使うときだけ指定します。',
  'Its name for screen readers, in place of the names of what it changes: `Hue`, `Saturation`.':
    '読み上げソフト用の名前。省くと、変える値の名前（`Hue`、`Saturation` など）になります。',
  'What goes into the middle: a `ColorPlane`, a `ColorTriangle`, a `ColorSample`.':
    '輪の中に置くもの。`ColorPlane`、`ColorTriangle`、`ColorSample` など。',
  'What it changes.': '変える値。',
  'Its name for screen readers, in place of the name of the channel.':
    '読み上げソフト用の名前。省くと、変える値の名前になります。',
  'Says what the sample shows, in place of the code of the color: `New color`.':
    '見本が何の色かを表す言葉。例: `New color`。省くと色のコードが読まれます。',
  'A color to show beside it, to compare with: the one from before.':
    '比べるために隣に並べる色。変える前の色など。',
  'What the colors are for, or what they are: `Label color`, `Brand colors`.':
    '何のための色か、またはどんな色の集まりか。例: `Label color`、`Brand colors`',
  "The colors, each with a name that is said and shown on hover: `{ value: '#0f7b4d', title: 'Green' }`.":
    "並べる色。それぞれに名前を付けます。名前は読み上げられ、ポインターを載せると出ます。例: `{ value: '#0f7b4d', title: 'Green' }`",
  'Its name for screen readers, in place of `Color code`.':
    '読み上げソフト用の名前。省くと `Color code` になります。',
  'How the color is written: `#5b5bd6`, `rgb(91 91 214)`, `hsl(240 60% 59.8%)`, `oklch(…)`.':
    '色の書き方。`#5b5bd6`、`rgb(91 91 214)`、`hsl(240 60% 59.8%)`、`oklch(…)` のどれか。',
  "More than one shows a list to choose the format from: `['hex', 'rgb', 'hsl', 'oklch']`.":
    "2 つ以上を渡すと、書き方を選ぶ一覧が出ます。例: `['hex', 'rgb', 'hsl', 'oklch']`",
  'Its name, in place of `Pick a color from the screen`.':
    'ボタンの名前。省くと `Pick a color from the screen` になります。',
  'Shows the label on the button, before the color. Else it is only said.':
    'ラベルをボタンの上にも、色の前に出します。付けなければ読み上げられるだけです。',
  'The side of the button that the panel lines up with.': 'パネルをボタンのどちら側にそろえるか。',
  "What the picture shows, in words: `Two cups on a table`. `''` only where it adds nothing to the text beside it.":
    "画像に何が写っているかを言葉で書きます。例: `Two cups on a table`。`''` にするのは、横の文章に何も足さないときだけです。",
  'Width by height of the box: `16 / 9`, `1`. The room is kept while the picture loads.':
    '箱の横と縦の比。例: `16 / 9`、`1`。画像を読み込んでいる間も場所が取られます。',
  'In a box with a `ratio`: `cover` fills it and cuts the edges, `contain` shows all of the picture.':
    '`ratio` のある箱での収め方。`cover` は箱いっぱいに広げて端を切り、`contain` は画像の全体を見せます。',
  'The size of the file in pixels. With both, the room is kept without a `ratio`, and nothing is cut.':
    'ファイルの大きさ。ピクセルで書きます。両方あれば `ratio` が無くても場所が取られ、どこも切れません。',
  'The same picture in other sizes, as in `<img srcset>`.':
    '同じ画像の別の大きさ。`<img srcset>` と同じ書き方です。',
  'How wide it is shown, as in `<img sizes>`.': '表示する幅。`<img sizes>` と同じ書き方です。',
  'Loads at once: for the main picture at the top of a page. The others load when they come near the window.':
    'すぐに読み込みます。ページの上にある主な画像に使います。付けない画像は、窓に近づいたときに読み込まれます。',
  'A line below the picture: where it is from, what to notice.':
    '画像の下の 1 行。どこの画像か、何を見てほしいかを書きます。',
  'A press shows the picture as large as the window allows. Escape, the button or a press beside it closes.':
    '押すと、窓に入る大きさまで画像を大きく表示します。Escape、閉じるボタン、画像の外を押すと閉じます。',
  'A larger file for that. It loads only when asked for.':
    '大きく表示するときに使う、より大きいファイル。開いたときにだけ読み込まれます。',
  'Shown in the box when the picture cannot be loaded. Left out, an icon and the `alt`.':
    '画像を読み込めなかったときに箱の中に出すもの。省くと、アイコンと `alt` が出ます。',
  'The name of the button that shows it large: `Enlarge`.':
    '大きく表示するボタンの名前。例: `Enlarge`',
  'The name of the button that closes the large picture: `Close`.':
    '大きく表示した画像を閉じるボタンの名前。例: `Close`',
  'With it, a button under the `alt` tries the same file again, and tells the app.':
    '渡すと、`alt` の下に、同じファイルをもう一度読み込むボタンが出ます。押されたことはアプリに伝わります。',
  'The name of that button: `Try again`.': 'そのボタンの名前。例: `Try again`',
  "The same picture in other formats, the best first: `[{ src: 'hills.avif', type: 'image/avif' }]`. The browser takes the first it can show, and `src` when it knows none of them.":
    "同じ画像の別の形式。良いものから順に書きます。例: `[{ src: 'hills.avif', type: 'image/avif' }]`。ブラウザーは表示できる最初のものを使い、どれも表示できなければ `src` を使います。",
  'One file, or several sizes as in `<source srcset>`.':
    '1 つのファイルか、`<source srcset>` と同じ書き方のいくつかの大きさ。',
  'The format, which lets the browser skip a file it cannot show: `image/avif`, `image/webp`.':
    '形式。書いておくと、ブラウザーは表示できないファイルを読み込まずに飛ばします。例: `image/avif`、`image/webp`',
  'Only for windows that match, as in `<source media>`: `(min-width: 600px)`.':
    '当てはまる窓でだけ使います。`<source media>` と同じ書き方です。例: `(min-width: 600px)`',
  'Where it is, in seconds.': '今の再生位置。秒で渡します。',
  'How long it is, in seconds. Until that is known (0), or with no end, the line cannot be moved.':
    '全体の長さ。秒で渡します。長さが分かるまで（0）と、終わりが無いときは、線を動かせません。',
  'Up to which second it is loaded. Drawn on the line.': '何秒まで読み込んだか。線に描きます。',
  'Called with the time to go to: once when a drag is let go, and for each press of a key. While it is dragged, only the line and the time beside it move.':
    '移る先の時間を受けて呼ばれます。つかんで引いたときは離したときに 1 回、キーでは押すごとに呼ばれます。引いている間は、線と横の時間だけが動きます。',
  'Its name for screen readers. Left out, `Seek` in the language of the app.':
    '読み上げソフト用の名前。省くと、アプリの言語の「再生位置」になります。',
  'How many seconds an arrow key moves it.': '矢印キーで動く秒数。',
  'What is written at its right end: how long it is, how much is left (`-1:20`), or no times at all.':
    '右の端に書くもの。全体の長さか、残りの時間（`-1:20`）か、時間を出さないかを選びます。',
  'From 0 to 1.': '0 から 1 の値。',
  'With it there is a button that turns the sound off and on again.':
    '渡すと、音を消して戻すボタンが付きます。',
  '`ChatMessages`, and a `ChatInput` below.': '`ChatMessages` と、その下の `ChatInput`。',
  'What the conversation is, for screen readers: `Conversation with Soroe`.':
    '何の会話か。読み上げソフト用です。例: `Conversation with Soroe`',
  '`ChatMessage`s, the oldest first. Anything else can go between: a date, a button for older ones.':
    '`ChatMessage` を古い順に並べます。日付や、古いメッセージを読み込むボタンなども間に置けます。',
  'The name of the button that goes back to the end: `Go to the latest`.':
    '最後まで戻るボタンの名前。例: `Go to the latest`',
  'Who wrote it: `You`, `Soroe`. Screen readers say it before the message.':
    '書いた人。例: `You`、`Soroe`。読み上げソフトはメッセージの前に読みます。',
  'Written by the person at the screen: at the other side, in the accent color.':
    '画面の前の人が書いたメッセージです。反対側に、アクセントの色で出ます。',
  'Shows the name above the message: where more than two people write.':
    'メッセージの上に名前を出します。3 人以上が書く会話で使います。',
  'An `Avatar` or an icon beside the message.': 'メッセージの横に置く `Avatar` かアイコン。',
  'When it was written, as the app writes times: `10:42`, a `RelativeTime`.':
    '書いた時刻。アプリの書き方で渡します。例: `10:42`、`RelativeTime`',
  'The message is still coming in. Three dots show after what is there, and screen readers get the whole message once this is over, not every piece.':
    'メッセージがまだ届いている途中です。届いた分の後ろに 3 つの点が出ます。読み上げソフトには、届くたびではなく、終わったときに全体が 1 回だけ伝わります。',
  'No bubble around it: a long answer with headings, lists and code.':
    '吹き出しで囲みません。見出しや箇条書きやコードのある長い答えに使います。',
  "The person's own message is on its way. Said below it, once it takes more than a moment.":
    '自分のメッセージを送っている途中です。少し時間がかかったときだけ、メッセージの下に送信中と出ます。',
  'What went wrong with it, below the message, and what to do: `Not sent. Check the connection.`':
    'うまくいかなかったことと、次にすること。メッセージの下に出ます。例: `Not sent. Check the connection.`',
  'With an `error`, a button to try again shows beside it.':
    '`error` があるとき、その横にやり直すボタンが出ます。',
  '`ChatAttachment`s that came with it.': '一緒に届いた `ChatAttachment`。',
  'Buttons below the message: copy, try again, a rating.':
    'メッセージの下のボタン。コピー、やり直し、評価など。',
  'The message. Text, or what the app draws from Markdown.':
    'メッセージ。文字か、アプリが Markdown から描いたもの。',
  'The person, or the name of the group.': '人の名前か、グループの名前。',
  'The picture. Without one, the first letters of the name show.':
    '画像。無ければ、名前の頭文字が出ます。',
  'A group: a picture with corners, where a circle is a person.':
    'グループです。人の丸い画像に対して、角のある画像になります。',
  'The last message, on one line.': '最後のメッセージ。1 行で出ます。',
  'When it came, as the app writes times: `10:42`, `Yesterday`.':
    '届いた時刻。アプリの書き方で渡します。例: `10:42`、`Yesterday`',
  'How many messages have not been read.': 'まだ読んでいないメッセージの数。',
  'One of them mentions the person at the screen.':
    '未読の中に、画面の前の人へのメンションがあります。',
  'No notifications: the number of unread ones is not in the accent color.':
    '通知を出さない会話です。未読の数はアクセントの色になりません。',
  'Kept at the top. The app puts it there.': '上に固定した会話です。並べるのはアプリです。',
  'The other person is writing. Said in place of the last message.':
    '相手が書いています。最後のメッセージの代わりに出ます。',
  'What was written and not sent. Shown in place of the last message.':
    '書いて、まだ送っていない文字。最後のメッセージの代わりに出ます。',
  'A page of its own: the row is a link.': '会話ごとのページの URL。行がリンクになります。',
  'What is in it, for screen readers: `Conversations`.':
    '何の一覧か。読み上げソフト用です。例: `Conversations`',
  'In the order they show, the newest first.': '出す順に並べます。新しいものを先にします。',
  'The `id` of the one that is open.': '開いている会話の `id`。',
  'Told the `id` of the one that is pressed.': '押された会話の `id` が渡されます。',
  'At the end of a row: a `Menu` to pin it, mute it or leave.':
    '行の最後に置くもの。ピン留め、通知オフ、退出などの `Menu`。',
  'Shown when there are none, and nothing is loading or failed: an `Empty`.':
    '1 つも無く、読み込み中でもエラーでもないときに出すもの。`Empty` を渡します。',
  'The day, or that what follows is new: `Today`, `New messages`.':
    '日付か、ここから新しいことを示す言葉。例: `Today`、`New messages`',
  'What follows has not been read yet: the line is in the accent color.':
    'この下はまだ読まれていません。線がアクセントの色になります。',
  'What happened: `Grace joined`, `Ada deleted a message`.':
    '起きたこと。例: `Grace joined`、`Ada deleted a message`',
  'Before the words: `<UserPlusIcon />`.': '言葉の前のアイコン。例: `<UserPlusIcon />`',
  'How far the message got: to the server, to the others, or seen by them.':
    'メッセージがどこまで届いたか。サーバーに届いた、相手に届いた、読まれた、の 3 つです。',
  'How many have read it, where more than two people talk: `Read by 3`.':
    '読んだ人の数。3 人以上の会話で使います。例: `Read by 3`',
  'Who has read it. Shown as small pictures in place of the words.':
    '読んだ人。言葉の代わりに小さい画像で出ます。',
  'Who is writing now. Nobody: the line stays empty, so that nothing moves.':
    'いま書いている人。誰もいないときも空の行が残るので、画面は動きません。',
  'With more people than this, only how many they are.':
    'これより多いときは、名前を出さずに人数だけを出します。',
  'How the names are joined, as in `Intl`. Left out, that of the provider.':
    '名前のつなぎ方の言語。`Intl` と同じ書き方です。省くとプロバイダーのものになります。',
  'Who wrote the message that is quoted.': '引用したメッセージを書いた人。',
  'What it is, in place of the name, for another use: `Pinned by Ada`.':
    'ほかの用途で、名前の代わりに出す説明。例: `Pinned by Ada`',
  'Before the words: `<PinIcon />`.': '言葉の前のアイコン。例: `<PinIcon />`',
  'The start of the message. It is cut off after a line.': 'メッセージの始まり。1 行で切れます。',
  'A small picture, for a message with one.': '画像付きのメッセージのときの、小さい画像。',
  'Pressed: go to that message.': '押されたときに呼ばれます。元のメッセージに移動してください。',
  'With it a button takes it away: above the field, while the reply is being written.':
    'これがあると、引用を外すボタンが出ます。返信を書いている間、入力欄の上で使います。',
  'The name of that button: `Cancel the reply`.': 'そのボタンの名前。例: `Cancel the reply`',
  'How many replies there are.': '返信の数。',
  'Who replied.': '返信した人。',
  'When the last one came: `10:42`, a `RelativeTime`.':
    '最後の返信が届いた時刻。例: `10:42`、`RelativeTime`',
  'Opens the replies: in a panel beside the conversation, or on a page of their own.':
    '返信を開きます。会話の横のパネルや、別のページに出してください。',
  'What screen readers call it: `Thumbs up`. Left out, they read the emoji in their own words.':
    '読み上げソフト用の名前。例: `Thumbs up`。省くと、読み上げソフトが絵文字を自分の言葉で読みます。',
  'The person at the screen is one of them.': '画面の前の人もその中にいます。',
  'Who they are, as far as the app knows.':
    'リアクションした人。アプリが知っている範囲で渡します。',
  'Told the emoji that is pressed: put it there, or take it back if it is `mine`. Without it they only show.':
    '押された絵文字が渡されます。リアクションを付けるか、`mine` なら取り消してください。省くと、見せるだけになります。',
  'After them: a `ReactionButton`.': '並びの最後に置くもの。`ReactionButton` を渡します。',
  'The few that are at hand. A string, or with the name for screen readers.':
    'すぐ選べる少しの絵文字。文字列か、読み上げソフト用の名前を付けたもの。',
  'Told the one that is chosen. The panel closes.':
    '選ばれた絵文字が渡されます。パネルは閉じます。',
  'The name of the button: `Add a reaction`.': 'ボタンの名前。例: `Add a reaction`',
  'Below them, for more: a picker with all of them.':
    '絵文字の下に置くもの。もっと選べるように、全部の絵文字のピッカーなどを入れます。',
  'What was written, as plain text.': '書かれた文字。書式の無いもの。',
  "The names that can be mentioned: `['Ada Lovelace', 'everyone']`. `@Ada Lovelace` then stands out.":
    "メンションできる名前。例: `['Ada Lovelace', 'everyone']`。文中の `@Ada Lovelace` が目立つようになります。",
  'Those of them that mean the person at the screen, which stand out more.':
    '画面の前の人を指す名前。ほかのメンションより目立ちます。',
  'What is written after the `@`: `Ada Lovelace`, `everyone`.':
    '`@` の後に書く名前。例: `Ada Lovelace`、`everyone`',
  'A second line: what they do, or whom `everyone` reaches.':
    '2 行目の説明。担当や、`everyone` が誰に届くかなど。',
  'Other words that find them: how the name is read, a short name.':
    '検索で見つけるためのほかの言葉。名前の読み方や、短い呼び名など。',
  'What is chosen from, for screen readers: `People to mention`.':
    '何を選ぶ一覧か。読み上げソフト用です。例: `People to mention`',
  'Who can be mentioned, those who wrote last first.':
    'メンションできる人。最近書いた人を先にします。',
  'Told who is chosen. The name is in the text already.':
    '選ばれた人が渡されます。名前はもう文に入っています。',
  'The `ChatInput`.': '`ChatInput` を入れます。',
  'It goes on from the message before it, of the same person: closer to it, without the avatar and the name. Screen readers still say who wrote it.':
    '同じ人の前のメッセージの続きです。間を詰め、アバターと名前を出しません。読み上げソフトは、書いた人を変わらず読みます。',
  'Buttons beside the bubble: react, reply, a `Menu` with the rest. They show while the pointer or the focus is on the message, and always on a touch screen.':
    '吹き出しの横のボタン。リアクション、返信、残りをまとめた `Menu` など。ポインターかフォーカスがメッセージにある間に出ます。タッチ画面ではいつも出ます。',
  'What they are, for screen readers: `Suggestions`.':
    '何の並びか。読み上げソフト用です。例: `Suggestions`',
  'Things to say, each short enough for a button.':
    '言えること。どれもボタンに収まる長さにします。',
  'Told the one that is pressed. Send it, or put it into the field.':
    '押されたものが渡されます。そのまま送るか、入力欄に入れます。',
  'What the field is, for screen readers: `Message`.':
    '何の欄か。読み上げソフト用です。例: `Message`',
  'Told the text, without the space around it, on Enter and on the button. The field is emptied. Not told for an empty text, unless there are `attachments`.':
    'Enter を押したときとボタンを押したときに、前後の空白を除いた文字が渡されます。欄は空になります。文字が空のときは呼ばれません。`attachments` があるときは空でも呼ばれます。',
  'The text, where the app keeps it: for a draft, or to fill it from a suggestion.':
    '文字。アプリの側で持つときに渡します。下書きを残すときや、提案から欄に入れるときに使います。',
  'Told every change of the text. With `value`, also the empty text after a message is sent.':
    '文字が変わるたびに渡されます。`value` があるときは、送ったあとの空の文字も渡されます。',
  'A reply is coming in: nothing is sent, and with `onStop` the button stops the reply.':
    '返事が届いている途中です。この間は送れません。`onStop` があると、ボタンは返事を止めるボタンになります。',
  '`enter`: Enter sends and Shift+Enter is a new line. `mod-enter`: Enter is a new line and Ctrl or ⌘ with Enter sends, for long texts. On a phone Enter is always a new line.':
    '`enter`: Enter で送り、Shift+Enter で改行します。`mod-enter`: Enter で改行し、Ctrl か ⌘ と Enter で送ります。長い文章に向きます。スマートフォンでは Enter はいつも改行です。',
  'Told the files that are chosen with the button, pasted or dropped. With it, the button shows.':
    'ボタンで選んだファイル、貼り付けたファイル、ドロップしたファイルが渡されます。これがあるとボタンが出ます。',
  'The kinds of files, as in HTML: `image/*,.pdf`.':
    'ファイルの種類。HTML と同じ書き方です。例: `image/*,.pdf`',
  'What is attached and not yet sent, above the field: `ChatAttachment`s.':
    '添付して、まだ送っていないもの。欄の上に出ます。`ChatAttachment` を渡します。',
  'More buttons beside the one for files: a microphone, a menu.':
    'ファイルのボタンの横に置く、ほかのボタン。マイクやメニューなど。',
  'The names of the buttons: `Send`, `Stop`, `Attach files`.':
    'ボタンの名前。例: `Send`、`Stop`、`Attach files`',
  'The name of the file.': 'ファイルの名前。',
  'More about it: the size, or that it is still on its way.':
    'ファイルについての補足。大きさや、まだ送っている途中であることなど。',
  'A small picture of it. Without one, a paperclip shows.':
    'ファイルの小さい画像。無ければクリップのアイコンが出ます。',
  'With it, a button takes the file away: before the message is sent.':
    'これがあると、ファイルを外すボタンが出ます。メッセージを送る前に使います。',
  'A link to open or to save it: in a message that was sent.':
    '開くか保存するためのリンク。送ったあとのメッセージで使います。',
  'Called with the emoji that was chosen, in the skin tone that is set.':
    '選ばれた絵文字で呼ばれます。設定されている肌の色が付いています。',
  'The name of the picker for screen readers. `Emoji` in the language of the app without it.':
    'ピッカーの名前。読み上げソフト用です。無ければアプリの言語での `Emoji` になります。',
  'The language of the names and of the search: Japanese, Chinese, or English for any other.':
    '名前と検索の言語。日本語と中国語のほかは英語になります。',
  'The skin tone: 0 as the emoji are, 1 (light) to 5 (dark). With it, change it in `onToneChange`.':
    '肌の色。0 は絵文字そのまま、1（薄い）から 5（濃い）まで。渡すときは `onToneChange` で変えます。',
  'The emoji used lately, the newest first. With it, keep the list that `onRecentChange` gives.':
    '最近使った絵文字。新しいものが先です。渡すときは `onRecentChange` に来る一覧を持っておきます。',
  'Called after a choice with the new list, to keep it: in the browser, on a server.':
    '選んだあとに新しい一覧で呼ばれます。ブラウザーやサーバーに保存するために使います。',
  "Puts the focus in the search field when the picker shows: in a popup of the app's own.":
    'ピッカーが表示されたときに検索欄へフォーカスを置きます。アプリが自分で作るポップアップで使います。',
  'The name of the button and of the picker. `Emoji` in the language of the app without it: say what it is for, as `Add a reaction`.':
    'ボタンとピッカーの名前。無ければアプリの言語での `Emoji` になります。`Add a reaction` のように、何のためのボタンかを書きます。',
  'The side of the button that the picker lines up with.':
    'ピッカーをボタンのどちら側にそろえるか。',
  'Stays open after a choice, for more than one emoji. Escape or a press elsewhere closes it.':
    '選んだあとも開いたままにします。絵文字を続けて選ぶときに使います。Escape かほかの場所を押すと閉じます。',
  '0 is the emoji as it is; 1 to 5 go from light to dark, as in Unicode.':
    '0 は絵文字そのまま。1 から 5 は Unicode と同じく、薄い色から濃い色の順です。',
  'The icon that is chosen, with its style and its color. `null` for none yet. With it, change it in `onChange`.':
    '選ばれているアイコン。スタイルと色も入ります。まだ無ければ `null` です。渡すときは `onChange` で変えます。',
  'What the user chose, to keep and to give to a `PickedIcon`: plain text, also for a database.':
    '利用者が選んだもの。保存して `PickedIcon` に渡します。ただの文字なので、データベースにも入れられます。',
  'Called with the icon that was pressed, and when the style or the color of the chosen icon changes.':
    '押されたアイコンで呼ばれます。選んだアイコンのスタイルか色が変わったときにも呼ばれます。',
  "Called only when an icon is pressed, after `onChange`: to close a popup of the app's own.":
    'アイコンが押されたときだけ、`onChange` のあとに呼ばれます。アプリが自分で作るポップアップを閉じるために使います。',
  'The name of the picker for screen readers. `Icon` in the language of the app without it.':
    'ピッカーの名前。読み上げソフト用です。無ければアプリの言語での `Icon` になります。',
  "Only these icons, by their names in `@soroe/icons`: `['StarIcon', 'HeartIcon']`.":
    "選べるアイコンをこれだけにします。`@soroe/icons` での名前で書きます。例: `['StarIcon', 'HeartIcon']`。",
  'The styles to choose from. With only one, every icon has it and there is no choice.':
    '選べるスタイル。1 つだけにすると、どのアイコンもそのスタイルになり、選ぶ欄は出ません。',
  'The colors to choose from beside that of the text, in place of the seven that come along.':
    '文字の色のほかに選べる色。はじめから入っている 7 色の代わりになります。',
  'Takes away the button for any other color. With `colors={[]}`, icons have the color of the text.':
    'ほかの色を作るボタンを外します。`colors={[]}` と一緒に渡すと、アイコンは文字の色になります。',
  'The name of the component in `@soroe/icons`: `StarIcon`.':
    '`@soroe/icons` での部品の名前。例: `StarIcon`。',
  'Left out, a `PickedIcon` has the style of the theme.':
    '無ければ、`PickedIcon` はテーマのスタイルになります。',
  'Any CSS color. `currentColor` is the color of the text around the icon.':
    'CSS の色なら何でも使えます。`currentColor` はアイコンの周りの文字の色です。',
  'The width and the height: pixels, or a CSS length. Left out, it is as large as the text around it.':
    '幅と高さ。ピクセルか CSS の長さです。無ければ周りの文字と同じ大きさになります。',
  'The name for screen readers, for an icon that says something by itself.':
    '読み上げソフト用の名前。アイコンだけで意味を伝えるときに渡します。',
  'The accounts that were used on this device and not taken off the list.':
    'この端末で使われ、一覧から外されていないアカウント。',
  'Goes to the sign-in screen with empty fields.': '欄が空のログイン画面へ進みます。',
  'Shows the list with a button to take each one off.':
    '1 つずつ外すボタンの付いた一覧を出します。',
  'The link the user came with does not work any more: said above the form.':
    '利用者が開いたリンクがもう使えないことを、フォームの上で伝えます。',
  'The services the app lets its users sign in with.':
    'アプリがログインに使えるようにしているサービス。',
  'Shows the button for a passkey. The app then asks the browser (`navigator.credentials.get`).':
    'パスキーのボタンを出します。押されたら、アプリがブラウザーに頼みます（`navigator.credentials.get`）。',
  'What the server said. One sentence for a wrong address and a wrong password alike, so that nobody learns from it which addresses have an account.':
    'サーバーの答え。アドレスが違うときもパスワードが違うときも同じ 1 文にして、どのアドレスにアカウントがあるかを誰にも知らせません。',
  'The address to start with: after signing out, or from a link.':
    '最初から入れておくアドレス。ログアウトのあとや、リンクから来たときに使います。',
  'No company uses that address. Say so: which companies are customers is not a secret of a user.':
    'そのアドレスを使う会社がないとき。そのまま伝えます。どの会社が顧客かは、利用者の秘密ではありません。',
  'Where the code comes from: an app that makes one, or a message that was just sent.':
    'コードがどこから来るか。コードを作るアプリか、いま送ったメッセージです。',
  'The heading, where the code is not a second step: `Check your email` after signing up.':
    '見出し。コードが 2 つ目の確認ではないときに使います。登録のあとの `Check your email` など。',
  'Below the card. Left out, the way to the other ways of the second step.':
    'カードの下に出すもの。省くと、2 つ目の確認の別の方法へ進むリンクになります。',
  'Where it was sent, with most of it hidden: `•••• 5678`.':
    '送り先。大部分を隠して書きます。`•••• 5678` など。',
  'Sends another one. Left out for an app, which always has one.':
    'もう 1 つ送ります。アプリにはいつもコードがあるので、アプリのときは省きます。',
  'How hard the password is to guess, from 0 (nothing typed, or guessed at once) to 4. The app works it out, with its own rules or a library: this only shows it.':
    'パスワードの当てられにくさ。0（何も入力していないか、すぐに当てられる）から 4 まで。アプリが自分の決まりかライブラリで出します。この部品は見せるだけです。',
  'The score in words, and what would make it better: `Weak. Use 12 or more characters.` Screen readers read it when it changes. Empty while nothing is typed.':
    '点数を言葉にしたものと、どうすれば良くなるか。`Weak. Use 12 or more characters.` など。変わると読み上げソフトが読みます。何も入力していない間は空にします。',
  'A word in the middle of the line: `or`, between two ways to do the same thing.':
    '線の真ん中に入れる言葉。同じことをする 2 つの方法の間の `or` など。',
  'It stops by itself after so many seconds.': 'この秒数でひとりでに止まります。',
  'Another way to record, in place of the microphone of the browser.':
    'ブラウザーのマイクの代わりに使う、別の録音のしかた。',
  'What is recorded, for screen readers: `Voice message`.':
    '何を録音するか。読み上げソフト用です。例: `Voice message`',
  'Told what was recorded, when it is stopped. Nothing is sent: upload the `blob` where you want.':
    '止めたときに、録音したものが渡されます。部品はどこにも送りません。`blob` はアプリで好きな所に送ります。',
  'Told when the recording is deleted, or recorded again.':
    '録音を消したときと、録音し直したときに呼ばれます。',
  'Told why the microphone gave nothing. The words are shown here already.':
    'マイクが使えなかった理由が渡されます。理由の文は、この部品がもう出しています。',
  "Other words for the reasons: `{ denied: 'Allow the microphone in Settings > Privacy.' }`.":
    "理由ごとの別の文。例: `{ denied: 'Allow the microphone in Settings > Privacy.' }`",
  'The text of the button that starts: `Record`.': '録音を始めるボタンの文字。例: `Record`',
  'What it shows, for screen readers: `Recording, 0:12`.':
    '何を見せているか。読み上げソフト用です。例: `Recording, 0:12`',
  'How loud it is over time, each from 0 to 1.':
    '時間の順に並べた音の大きさ。それぞれ 0 から 1 です。',
  'How many bars there are. More levels are put together, the loudest of each part.':
    '棒の数。音の大きさのほうが多いときはまとめ、まとめた中で一番大きい値を使います。',
  'How much of it has been played, from 0 to 1: the bars up to there are in the accent color.':
    'どこまで再生したか。0 から 1 です。そこまでの棒がアクセントの色になります。',
  'While it records: the newest level is at the end, and the bars before it are empty at first.':
    '録音している間に使います。一番新しい音が最後に来て、始めのうちはその前の棒が空です。',
  'Digits, or a face with hands.': '数字か、針のある文字盤か。',
  'The time zone it shows, by its IANA name: `Asia/Tokyo`. Left out, that of the device.':
    '見せるタイムゾーン。IANA の名前で渡します。例: `Asia/Tokyo`。省くと端末のタイムゾーンになります。',
  'Shows the seconds too: as digits, or as a third hand.':
    '秒も見せます。数字では秒の桁、文字盤では 3 本目の針になります。',
  '12 hours with AM and PM, or 24 hours. Left out, as the country of the language does.':
    '午前・午後の付く 12 時間制か、24 時間制か。省くと、言語の国の書き方に従います。',
  'Shows the day below the time: in another time zone it may be another day.':
    '時刻の下に日付を出します。タイムゾーンが違うと日付も違うことがあります。',
  "A fixed moment to show: a `Date`, a time in milliseconds, or text that `Date` reads. With it the clock stands still, and a server writes the same as the browser. Without it, the browser's clock is used and the time keeps up with it.":
    '見せる時点を固定します。`Date`、ミリ秒の数値、`Date` が読める文字列のどれかを渡します。渡すと時計は止まり、サーバーとブラウザーが同じものを書きます。省くとブラウザーの時計を使い、時刻は時計に合わせて変わります。',
  'Its name for screen readers. Left out, `Stopwatch` in the language of the app.':
    '読み上げソフト用の名前。省くと、アプリの言語の「ストップウォッチ」になります。',
  'How fine the time is shown: `1:05`, `1:05.3` or `1:05.32`.':
    '時間をどこまで細かく出すか。`1:05`、`1:05.3`、`1:05.32` のどれかです。',
  'Without the lap button and the list of laps.': 'ラップのボタンとラップの一覧を出しません。',
  'Called at each lap with how long it took and the time since the start, in milliseconds.':
    'ラップのたびに呼ばれます。そのラップにかかった時間と、スタートからの時間を、ミリ秒で受け取ります。',
  'How long it runs, in seconds. Changing it sets the timer back.':
    '動かす長さ。秒で渡します。変えると、タイマーは最初に戻ります。',
  'Its name for screen readers. Left out, `Timer` in the language of the app.':
    '読み上げソフト用の名前。省くと、アプリの言語の「タイマー」になります。',
  'How many seconds the button for more time adds. 0 leaves the button out.':
    '時間を足すボタンが足す秒数。0 にするとボタンを出しません。',
  'Called once when the time is up: the place for a sound or a notification of the app.':
    '時間になったときに 1 回呼ばれます。アプリが音や通知を出すのはここです。',
  'The moment it counts down to: a `Date`, a time in milliseconds, or text that `Date` reads.':
    '数え下ろす先の時点。`Date`、ミリ秒の数値、`Date` が読める文字列のどれかを渡します。',
  'What comes then, for screen readers: `Until the sale`.':
    'そのとき何が来るのか。読み上げソフト用です。例: `Until the sale`',
  'Without the seconds: it then changes once a minute.':
    '秒を出しません。数字は 1 分に 1 回変わります。',
  "The moment to count from. With it the numbers stand still, and a server writes the same as the browser. Without it, the browser's clock is used.":
    '数え始める時点。渡すと数字は止まり、サーバーとブラウザーが同じものを書きます。省くとブラウザーの時計を使います。',
  'Called once when the moment comes while the page is open.':
    'ページを開いている間にその時点が来たときに、1 回呼ばれます。',
  // XlsxViewer, DocxViewer
  'The file: its address, or its bytes (`Uint8Array`, `ArrayBuffer`, `Blob`). Keep the same object while the file is the same.':
    'ファイルのアドレスかバイト列（`Uint8Array`、`ArrayBuffer`、`Blob`）。ファイルが同じあいだは同じオブジェクトを渡します。',
  'The file could not be shown. `error.kind` says why: `missing`, `network`, `invalid`, `password`, `old`, `large`…':
    'ファイルを表示できなかったときに呼ばれます。理由は `error.kind` に入ります（`missing`、`network`、`invalid`、`password`、`old`、`large` など）。',
  'A locale for the words, the numbers and the days, such as `ja`. Left out, that of `UiProvider`, then of the page.':
    '言葉と数字と日付のロケール（`ja` など）。省くと `UiProvider` のロケール、それも無ければページのロケール。',
  'The file is open.': 'ファイルが開いたときに呼ばれます。',
  'The sheet to show, by its name. When it changes, the viewer goes there. Left out, the one that was open when the file was saved.':
    '表示するシートの名前。変わると、ビューアーがそのシートに移動します。省くと、ファイルを保存したときに開いていたシート。',
  'The reader went to another sheet.': '読者が別のシートに移ったときに呼ばれます。',
  'The file is open: the names of its sheets, without the hidden ones.':
    'ファイルが開いたときに呼ばれます。隠していないシートの名前が渡されます。',
  // StreetMap, PlaceField
  'What the map is drawn from: tiles that are pictures (`{ tiles }`) or a style (`{ style }`). Nothing is loaded from anywhere the app does not name.':
    '地図の元になるもの。画像のタイル（`{ tiles }`）かスタイル（`{ style }`）を渡します。アプリが書いた場所のほかからは何も読み込みません。',
  'The same for the dark theme. Left out, the map stays as it is.':
    'ダークテーマで使う地図。省くと、地図はそのままです。',
  'The middle of the map. When it changes, the map goes there. Left out, the map shows all the pins.':
    '地図の中央。変わると、地図がそこへ移動します。省くと、すべてのピンが見える範囲になります。',
  'How near the map is: 0 is the whole world, 16 a few streets. When it changes, the map goes there.':
    '地図の拡大の度合い。0 で世界全体、16 で道が数本見えるくらいです。変わると、地図がその大きさになります。',
  'The furthest the map goes out: 0.': 'いちばん縮小したときの `zoom`。省くと 0。',
  'The nearest the map goes in: 19.': 'いちばん拡大したときの `zoom`。省くと 19。',
  'Where the person is. When it changes, the map goes there.':
    '使っている人の現在地。変わると、地図がそこへ移動します。',
  'Buttons of the app on the map, such as one that asks the browser where the person is.':
    '地図の上に置くアプリのボタン。現在地をブラウザーに尋ねるボタンなど。',
  'The wheel and one finger move the page and not the map: Ctrl or ⌘ with the wheel, or two fingers, move the map.':
    'ホイールと 1 本の指では、地図ではなくページが動きます。地図は Ctrl か ⌘ とホイール、または 2 本の指で動かします。',
  'There is no map. `error.kind` says why: `webgl`, `engine` or `map`.':
    '地図を出せなかったときに呼ばれます。理由は `error.kind` に入ります（`webgl`、`engine`、`map`）。',
  "The address of a copy of MapLibre's `maplibre-gl-worker.mjs`. A map with a `style` needs it.":
    'MapLibre の `maplibre-gl-worker.mjs` のコピーのアドレス。`style` で描く地図に要ります。',
  'What paints the map. Left out, MapLibre (`maplibre-gl`, which the app installs).':
    '地図を描くもの。省くと MapLibre（アプリがインストールする `maplibre-gl`）。',
  'A locale for the words and the distances, such as `ja`. Left out, that of `UiProvider`, then of the page.':
    '言葉と距離のロケール（`ja` など）。省くと `UiProvider` のロケール、それも無ければページのロケール。',
  "Words of your own in place of ours: `{ here: 'Your van' }`.":
    "部品の言葉の代わりに出す、アプリの言葉（`{ here: 'Your van' }` など）。",
  'What the place is for, such as `Delivery address`: the name of the field.':
    '何の場所かを書く、欄の名前（`Delivery address` など）。',
  'The chosen place; `null` for none. Left out, the field keeps it.':
    '選ばれている場所。無ければ `null`。省くと、欄が自分で覚えます。',
  'The place at the start, where the field keeps it.': '欄が自分で覚えるときの、最初の場所。',
  'A place was chosen, or `null` when it was taken away. `found` is the result of the search it came from.':
    '場所が選ばれたときに呼ばれます。外されたときは `null` が渡されます。検索から選んだときは、その結果が `found` に入ります。',
  'Finds places by an address or a name. The app asks a service for them, as this package knows none. Left out, there is no search. It is called when the person asks for it, not while they write.':
    '住所や名前から場所を探す関数。このパッケージは住所を知らないので、アプリがサービスに問い合わせます。省くと検索の欄は出ません。呼ばれるのは検索を実行したときで、入力の途中では呼ばれません。',
  'The name of the value in a form: it is sent as `35.6812, 139.7671`.':
    'フォームで送るときの名前。値は `35.6812, 139.7671` の形で送られます。',
  'What to do, before the person gets it wrong.': '間違える前に伝えておく、入力のしかた。',
  'Why the place cannot be used, and what to do.': 'その場所を使えない理由と、どうすればよいか。',
  'What the map is about, in a few words: its name for screen readers.':
    '何の地図かを短く書きます。スクリーンリーダーが読む地図の名前になります。',
  'The pins.': '地図に立てるピン。',
  '`false` keeps pins that lie close together apart, up to 500 in sight.':
    '`false` にすると、近くにあるピンを 1 つにまとめません。見えている範囲に 500 本までです。',
  'The `id` of the pin whose bubble is open; `null` for none. Left out, the map keeps it.':
    '吹き出しを開いているピンの `id`。無ければ `null`。省くと、地図が自分で覚えます。',
  'A pin was chosen, on the map or in the list; `null` when its bubble was closed.':
    '地図か一覧でピンが選ばれたときに呼ばれます。吹き出しを閉じたときは `null` が渡されます。',
  'What the bubble of a pin says under its name. Left out, its `text`.':
    'ピンの吹き出しで、名前の下に出すもの。省くとピンの `text`。',
  "`false` takes away the button with the list of the pins; `'open'` shows the list from the start.":
    "`false` でピンの一覧のボタンを外し、`'open'` で一覧を最初から出します。",
  'The map came to rest, after a person or the app moved it: its middle, its zoom and its edges.':
    '人かアプリが動かした地図が止まったときに呼ばれます。中央、`zoom`、端の緯度と経度が渡されます。',
  'The map was pressed there, beside the pins; or Enter was, which means its middle.':
    '地図の、ピンではない所が押されたときに呼ばれます。Enter キーなら地図の中央の場所が渡されます。',
  // CommentArea
  'Where the tip of the pin points. Left out, it stands in the line, as beside a line of code.':
    'ピンの先が指す位置。省くと、コードの行の横に置くときのように、文字の並びの中に出ます。',
  'The comments on a file, for the `comments` of a viewer. What is left out cannot be done: with `threads` alone they can only be read. Each function may return a promise: until it is over the buttons wait, and if it is rejected the viewer says so and keeps what was written.':
    'ファイルへのコメント。ビューアーの `comments` に渡します。省いた関数の操作はできず、`threads` だけなら読むだけになります。どの関数も Promise を返せます。終わるまでボタンは待ち、拒否されると、ビューアーは失敗を知らせて書いた文章を残します。',
  'Beside the end of the selected text.': '選んだ文字の終わりの横の位置。',
  'The comments, as the app gave them to the viewer. Without them only the file is drawn.':
    'アプリがビューアーに渡したコメント。無ければファイルだけを描きます。',
  'What `useComments` gives. The marks in the file use the same.':
    '`useComments` が返す値。ファイルの中の印にも同じものを渡します。',
  'A place in words: `Page 3`, `Line 12`. Without a thread it is that of a new comment.':
    '場所を表す言葉。`Page 3` や `Line 12` のように書きます。スレッドが渡されないときは、新しいコメントの場所です。',
  'Where a thread is in the file, as a number: the list is in this order. Left out, as the app gives them.':
    'スレッドがファイルのどこにあるかを表す数。一覧はこの順に並びます。省くと、アプリが渡した順です。',
  'Whether what a thread was about is gone from the file. It stays in the list, which says so.':
    'コメントを付けた部分がファイルから無くなったかどうか。無くなったスレッドも一覧に残り、そのことを表示します。',
  'A thread was chosen in the list: bring its place into sight.':
    '一覧でスレッドが選ばれたときに呼ばれます。その場所が見えるようにします。',
  'The button for a new comment was pressed. Call `state.start` with what is selected in the file, or `state.pick(true)` to have the person point at it.':
    '新しいコメントのボタンが押されたときに呼ばれます。ファイルの中で選ばれている部分を渡して `state.start` を呼ぶか、`state.pick(true)` を呼んで場所を指してもらいます。',
  'What to do while pointing: `Press where the comment goes.`':
    '場所を指してもらう間に出す案内。例: `Press where the comment goes.`',
  'A place that needs no pointing, for the keyboard: the page, the chosen cell.':
    '指さなくても付けられる場所。キーボードで使う人のためのもので、今のページや選んでいるセルを渡します。',
  'The file. It gets the height and the width that the list leaves.':
    'ファイルの表示。一覧を除いた残りの幅と高さを使います。',
  // PdfViewer
  'Comments on the model, which the app keeps: the threads, and what to do with a new one, a reply and the rest. Left out, there is nothing about comments in the viewer.':
    'モデルへのコメント。アプリが保存しているスレッドと、新しいコメントや返信などを受け取る関数を渡します。省くと、コメントの機能は何も出ません。',
  'Comments on the file, which the app keeps: the threads, and what to do with a new one, a reply and the rest. Left out, there is nothing about comments in the viewer.':
    'ファイルへのコメント。アプリが保存しているスレッドと、新しいコメントや返信などを受け取る関数を渡します。省くと、コメントの機能は何も出ません。',
  'The PDF: its address, or its bytes (`Uint8Array`, `ArrayBuffer`, `Blob`). Keep the same object while the file is the same.':
    'PDF のアドレスかバイト列（`Uint8Array`、`ArrayBuffer`、`Blob`）。ファイルが同じあいだは同じオブジェクトを渡します。',
  'What the file is, in a few words: the name of the viewer for screen readers.':
    '何のファイルかを短く書きます。スクリーンリーダーが読むビューアーの名前になります。',
  'The page to show, from 1. When it changes, the viewer goes there. Left out, the first.':
    '表示するページ。1 から数えます。変わると、ビューアーがそのページに移動します。省くと最初のページ。',
  'The page that fills most of the viewer changed, by scrolling or by the buttons.':
    'ビューアーをいちばん広く占めるページが、スクロールかボタンで変わったときに呼ばれます。',
  '`width` fills the width, `page` shows a whole page, a number is a scale (1 is 100%). Left out, `width`.':
    '`width` は幅いっぱい、`page` は 1 ページ全体、数は倍率（1 が 100%）。省くと `width`。',
  'The reader chose another scale or fit.': '読者が別の倍率か合わせ方を選んだときに呼ばれます。',
  'A button that saves the file. A text is the name of the saved file.':
    'ファイルを保存するボタン。文字列を渡すと、保存するファイルの名前になります。',
  "The address of a copy of pdf.js's `pdf.worker.min.mjs`. Left out, a large file holds the page up while it opens.":
    'pdf.js の `pdf.worker.min.mjs` のコピーのアドレス。省くと、大きなファイルを開くあいだ画面が止まります。',
  'The address of a folder with copies of `cmaps/`, `standard_fonts/`, `wasm/` and `iccs/` of `pdfjs-dist`.':
    '`pdfjs-dist` の `cmaps/`・`standard_fonts/`・`wasm/`・`iccs/` のコピーを置いたフォルダのアドレス。',
  'For a file that is protected by a password.': 'パスワードで保護されたファイルに使います。',
  "Sends the app's cookies along when the file is on another origin.":
    'ファイルが別のオリジンにあるときに、アプリの Cookie も一緒に送ります。',
  'The file is open: how many pages it has.':
    'ファイルが開いたときに呼ばれます。ページの数が渡されます。',
  'The file could not be opened. `error.kind` says why: `missing`, `network`, `invalid`, `password`…':
    'ファイルを開けなかったときに呼ばれます。理由は `error.kind` に入ります（`missing`、`network`、`invalid`、`password` など）。',
  'What reads the PDF. Left out, pdf.js (`pdfjs-dist`, which the app installs).':
    'PDF を読むもの。省くと pdf.js（アプリがインストールする `pdfjs-dist`）。',
  'A locale for the words and the numbers, such as `ja`. Left out, that of `UiProvider`, then of the page.':
    '言葉と数字のロケール（`ja` など）。省くと `UiProvider` のロケール、それも無ければページのロケール。',
  '`false` leaves out the links of the pages: those to an address open in another tab, those to a page go there.':
    '`false` でページのリンクを外します。付けたままなら、アドレスへのリンクは別のタブで開き、ページへのリンクはそのページへ移動します。',
  "`false` takes away the button that shows small pictures of the pages; `'open'` shows them from the start.":
    "`false` でページの小さな絵を出すボタンを外します。`'open'` なら最初から絵の列が出ます。",
  '`false` takes the search away: the button, and Ctrl+F while the viewer has the keyboard.':
    '`false` で検索を外します。ボタンと、ビューアーにキーボードがあるあいだの Ctrl+F の両方が無くなります。',
  "Words of your own in place of ours: `{ download: 'Save' }`.":
    "用意された言葉の代わりに使う言葉。`{ download: 'Save' }` のように書きます。",
  'For its place on the page, such as the height.': '高さなど、ページの中での置き方に使います。',
  'What the map shows, in a few words: its name for screen readers, and the caption of its table.':
    '地図が何を表すかを短く書きます。読み上げソフトが読む名前と、表のキャプションになります。',
  'One row for each country you know something about: its code, and what you know, under keys of your choice.':
    '何か分かっている国ごとに 1 行。国のコードと、分かっていることを、好きなキーで書きます。',
  "The key of the code of a row: `iso` for `{ iso: 'JP', users: 12 }`. Left out, `country`.":
    "行の中で国のコードが入っているキー。`{ iso: 'JP', users: 12 }` なら `iso`。省くと `country`。",
  'The key of a number. The countries are shaded by it, in steps: the more, the stronger.':
    '数が入っているキー。国はその数で段に分けて塗られ、多いほど濃くなります。',
  "The key of a kind (`plan` for `{ country: 'JP', plan: 'pro' }`). Each kind has a color of its own.":
    "種類が入っているキー（`{ country: 'JP', plan: 'pro' }` なら `plan`）。種類ごとに別の色になります。",
  'The key of a color said for that country alone: a chart color by its number, or any CSS color.':
    'その国だけの色が入っているキー。チャートの色を番号で書くか、CSS の色を書きます。',
  'The kinds, with their names and colors, in the order of the legend. Left out, the kinds of `data` as they come.':
    '種類と、その名前と色。凡例に出る順に書きます。省くと、`data` に出てくる順の種類。',
  'How many steps the shading has, or where they begin and end (`[0, 10, 100, 1000]`). Left out, 5.':
    '濃淡の段の数。段の始まりと終わりを書くこともできます（`[0, 10, 100, 1000]`）。省くと 5。',
  'The color of the shading. Left out, the first chart color.':
    '濃淡の色。省くと、チャートの 1 番の色。',
  'Lines and dots over the colors of the kinds, so that they are told apart without color.':
    '種類の色の上に線や点を重ねます。色が無くても種類を見分けられます。',
  '`false` takes away the legend.': '`false` にすると凡例が出ません。',
  '`false` takes away the link that opens the rows as a table. Screen readers get the table either way.':
    '`false` にすると、行を表として開くリンクが出ません。読み上げソフトには、どちらでも表が伝わります。',
  'The heading of the first column of the table. Left out: "Country", or what the shapes of `map` are ("Prefecture").':
    '表の 1 列目の見出し。省くと「国」か、`map` の形が何かを表す言葉（「都道府県」）。',
  'What the numbers are, such as `Users`: the heading of their column.':
    '数が何を表すか（`Users` など）。数の列の見出しになります。',
  'What the kinds are, such as `Plan`: the heading of their column.':
    '種類が何を表すか（`Plan` など）。種類の列の見出しになります。',
  'Names of your own, by code. Left out, a country has the name `Intl.DisplayNames` gives it in the language of the page.':
    '自分で決めた名前を、コードごとに書きます。省くと、`Intl.DisplayNames` がページの言語で出す名前になります。',
  'The code of the chosen country, or of several.':
    '選ばれている国のコード。いくつか書くこともできます。',
  'A country is clicked, or Enter is pressed on it. With this, the countries are options to choose from.':
    '国がクリックされたか、国の上で Enter が押されたとき。これを付けると、国は選べる項目になります。',
  "What is in the frame: a part of the world (`europe`), a country (`JP`), several (`['FR', 'DE']`), or a frame in degrees (`{ west, south, east, north }`). Left out, the whole map.":
    "枠に収めるもの。地域（`europe`）、国（`JP`）、いくつかの国（`['FR', 'DE']`）、度で書いた枠（`{ west, south, east, north }`）のどれか。省くと地図の全体。",
  'With `main`, a country in focus is framed by its largest piece and what is near it, without far islands and territories.':
    '`main` にすると、`focus` の国はいちばん大きい部分とその近くだけで枠に収まります。遠い島や領土は枠に入れません。',
  'Draws only what is in focus: the countries named, or the countries of that part of the world.':
    '`focus` に書いたものだけを描きます。名前を挙げた国か、その地域の国です。',
  'What is in the middle of the map: a longitude (`150`), the code of a country (`JP`), or a place (`[139.7, 35.7]`: longitude, latitude). A flat map takes the meridian and is cut open on the other side of the globe; a round one has the place itself in its middle. Left out: the middle of `focus`, or Greenwich.':
    '地図の真ん中に来るもの。経度（`150`）、国のコード（`JP`）、場所（`[139.7, 35.7]`。経度、緯度の順）で書きます。平らな地図はその経線を真ん中にし、地球の反対側で切り開かれます。丸い地図はその場所が真ん中に来ます。省くと `focus` の真ん中、`focus` も無ければグリニッジ。',
  'How the globe is laid flat: as a sheet (`equal-earth`, `mollweide`, `winkel-tripel`, `equirectangular`, `mercator`, `conic` for one country) or round (`orthographic`, the globe from outside; `azimuthal-equidistant`, distances from the middle). Left out, that of `map`, or `equal-earth`, which keeps the areas.':
    '地球を平らにする方法。平らな地図は `equal-earth`、`mollweide`、`winkel-tripel`、`equirectangular`、`mercator`、`conic`（1 つの国の地図向き）、丸い地図は `orthographic`（地球を外から見た形）と `azimuthal-equidistant`（真ん中からの距離が正しい）。省くと `map` の図法。それも無ければ、面積が変わらない `equal-earth`。',
  'The width of the map divided by its height. Left out, that of what is in the frame, at least 1.':
    '地図の幅を高さで割った数。省くと、枠に収めたものの比。ただし 1 より小さくはなりません。',
  'The outlines. Left out, the light map of the world; `detailed` of `@soroe/maps/detailed`, the parts of one country (`japan` of `@soroe/maps/japan`), or your own.':
    '輪郭のデータ。省くと軽い世界地図。`@soroe/maps/detailed` の `detailed`、1 つの国の州や県（`@soroe/maps/japan` の `japan` など）、自分のデータも渡せます。',
  'A dot on each country that is too small to see: on those with data, on `all`, or on `none`.':
    '小さくて見えない国に付ける点。データのある国に付けるか、すべてに付けるか（`all`）、付けないか（`none`）。',
  'Buttons, the wheel with Ctrl or ⌘, a drag and two fingers zoom and move the map.':
    'ボタン、Ctrl か ⌘ を押しながらのホイール、ドラッグ、2 本の指で、地図を拡大したり動かしたりできます。',
  'On a round map, a drag with the mouse or a finger turns the globe, and a click turns it to that place. Left out, it does so with `zoom`.':
    '丸い地図で、マウスや指のドラッグで地球儀を回し、クリックした場所を真ん中に向ける。省くと `zoom` と同じ。',
  'How many times closer the map can get. Left out, 8.': '何倍まで拡大できるか。省くと 8。',
  'A locale for the names and numbers, such as `de-DE`. Left out, that of `UiProvider`, then of the page.':
    '名前と数字のロケール（`de-DE` など）。省くと `UiProvider` のロケール、それも無ければページのロケール。',
  'What the rows have under the key of `category`.': '行の `category` のキーに入っている値。',
  'Its name, for the legend, the hover and the table.':
    '種類の名前。凡例、ポインターを重ねたときの表示、表に出ます。',
  'Left out, the kinds take the chart colors in order.':
    '省くと、種類はチャートの色を順に使います。',
  'What the steps are: `Shades of the accent color`.':
    '何の段かを表す名前。例: `Shades of the accent color`',
  'How many steps, with the color itself as one of them.': '段の数。元の色もそのうちの 1 段です。',
  'The name of the colors for screen readers, in place of the name of the kind.':
    '読み上げソフト用の、色の並びの名前。省くと、配色の種類の名前になります。',
  'Where on the wheel of hues the other colors lie: `complementary` is the one across.':
    'ほかの色を色相環のどこから取るか。`complementary` は向かい側の色です。',
  "More than one shows a list to choose the kind from: `['complementary', 'triadic']`.":
    "2 つ以上を渡すと、種類を選ぶ一覧が出ます。例: `['complementary', 'triadic']`",
  'Only for a part outside of a `ColorGroup`: the color of the text, as `#5b5bd6`.':
    '`ColorGroup` の外で単体で使うときだけ指定します。`#5b5bd6` の形の、文字の色。',
  'The color behind the text: `#ffffff`.': '文字の後ろの色。例: `#ffffff`',
  'The color is the one behind, and `against` is the color of the text.':
    'この色を後ろの色として扱い、`against` を文字の色にします。',
  'Its name for screen readers, in place of `Contrast`.':
    '読み上げソフト用の名前。省くと `Contrast` になります。',
  'The text of the sample.': '見本に出す文字。',
  'For the digits of the number: `ar-EG`.': '数字の書き方を決めるロケール。例: `ar-EG`',
  'Which mail of ./mails.ts.': './mails.ts のどのメールか。',
  '`en`, `ja` or `zh`: the language the mail is written in.':
    '`en`、`ja`、`zh` のどれか。メールを書く言語です。',
  'Starts with the colors of a mail program in its dark mode.':
    'ダークモードのメールソフトの色で始めます。',
  'What it does, in a word or two: `Archive`.': '何をするかを 1 語か 2 語で書きます（`Archive`）。',
  '`danger` for what takes something away.': '何かを消す操作には `danger` を付けます。',
  'The name of the button that shows the actions, with what they are for: `Actions for Buy milk`.':
    '操作を出すボタンの名前。何の操作かも入れます（`Actions for Buy milk`）。',
  'One to three, the most used one last: it is at the edge.':
    '1 つから 3 つ。いちばんよく使う操作を最後に書きます。最後の操作が端に来ます。',
  'The row itself.': '行そのもの。',
  'How loud the voice is now, from 0 to 1: the ring around it grows with it.':
    '今の声の大きさ。0 から 1 です。声が大きいほど、まわりの輪が大きくなります。',
  'What it shows, for screen readers. Without it, it is only decoration beside a text that says the same.':
    '何を見せているか。読み上げソフト用です。渡さないと、同じことを書いた文字の横の飾りとして扱われます。',
  "How loud the voice that is heard now is, from 0 to 1: the person's while listening, the answer's while speaking.":
    '今聞こえている声の大きさ。0 から 1 です。聞いている間は使う人の声、話している間は答えの声を渡します。',
  'Other words for the state: `Soroe is speaking`.': '状態を表す別の文。例: `Soroe is speaking`',
  'What is being said, as text: the words of the person, or of the answer.':
    '話している内容の文字。使う人の言葉か、答えの言葉を渡します。',
  'The microphone is muted. With `onMuteChange`, a button changes it.':
    'マイクがミュート中かどうか。`onMuteChange` を渡すと、切り替えるボタンが出ます。',
  'Starts the conversation: the button that shows while the state is `idle`.':
    '会話を始めます。状態が `idle` の間に出るボタンで呼ばれます。',
  'Ends the conversation: the button that shows while it goes on.':
    '会話を終えます。会話が続いている間に出るボタンで呼ばれます。',
  'The text of the button that starts: `Start talking`.':
    '会話を始めるボタンの文字。例: `Start talking`',
  'The text of the button that ends: `End`.': '会話を終えるボタンの文字。例: `End`',
  'What went wrong, and what to do about it.': 'うまくいかなかったことと、次にすること。',
  'More buttons beside mute and end.': 'ミュートと終了の横に足すボタン。',
  'What goes below: the conversation so far as `ChatMessages`.':
    '下に置くもの。ここまでの会話を `ChatMessages` で渡します。',
  'What `usePlayer` gives.': '`usePlayer` が返す値。',
  'The name of the bar for screen readers. Left out, `Player` in the language of the app.':
    '読み上げソフト用のバーの名前。省くと、アプリの言語の「プレイヤー」になります。',
  'With it, the cover and the title are a button: to open `NowPlaying`, or the page of the album.':
    '渡すと、ジャケットと曲名がボタンになります。`NowPlaying` やアルバムのページを開くのに使います。',
  'At its end, before the volume: a button for the queue, one to like the track.':
    '端の、音量の手前に置くもの。次に再生する曲の一覧を開くボタンや、曲をお気に入りにするボタンを置きます。',
  'Said in place of "This track cannot be played." when the file cannot be read.':
    'ファイルを読めないときに、「この曲は再生できません。」の代わりに出す文。',
  'Without the volume, as on a phone, which has its own buttons for it.':
    '音量を出しません。本体に音量のボタンがあるスマートフォン向けです。',
  'The name of the list for screen readers: the title of the album or the playlist.':
    '読み上げソフト用のリストの名前。アルバムやプレイリストの題名を渡します。',
  'The id of the track that is the one in the player.': 'プレイヤーにある曲の id。',
  'Whether that track is playing: its sign moves, and a screen reader hears "Now playing".':
    'その曲が再生中かどうか。再生中は印が動き、読み上げソフトには「再生中」と伝わります。',
  'Called when a track is pressed.': '曲が押されたときに呼ばれます。',
  'Small covers in place of the numbers: for a playlist of tracks from many albums.':
    '番号の代わりに小さなジャケットを出します。いろいろなアルバムの曲が並ぶプレイリスト向けです。',
  'At the end of each row: a menu, a button to like it.':
    '行ごとの端に置くもの。メニューや、お気に入りにするボタンを置きます。',
  'The tracks are being fetched: `true`, or the text to say. With tracks there, they stay.':
    '曲を取得している間に渡します。`true` か、伝える文を渡します。すでにある曲は残ります。',
  'They could not be fetched: the message for the user.':
    '取得できなかったときに、使う人へ出す文。',
  'With `error`, a button to try again.': '`error` と一緒に渡すと、やり直すボタンが出ます。',
  'Shown when there are no tracks.': '曲が 1 つも無いときに出すもの。',
  'The address of the picture. Without one, or when it cannot be read, a note is drawn.':
    '画像のアドレス。無いときや読めないときは音符を描きます。',
  'Its side, in any CSS length. Left out, as wide as its place.':
    '1 辺の長さ。CSS の長さで渡します。省くと、置いた場所の幅になります。',
  'Round, for an artist.': '丸くします。アーティスト向けです。',
  'Its name for screen readers. Left out, `Now playing` in the language of the app.':
    '読み上げソフト用の名前。省くと、アプリの言語の「再生中」になります。',
  'With it, a button at the top closes the view: the way back to the page.':
    '渡すと、上に画面を閉じるボタンが付きます。ページへ戻る道になります。',
  'The words of the track with their times. They follow the song, and a line can be pressed.':
    '時間の付いた歌詞。歌に合わせて進み、行を押せます。',
  'A dark color behind it, such as what `useCoverBackdrop` makes from the cover. With it the view wears the dark theme, in a light app too, so that the text stays readable.':
    '後ろに敷く暗い色。`useCoverBackdrop` がジャケットから作る色などを渡します。渡すと、文字が読めるように、明るいアプリの中でも画面がダークテーマになります。',
  'Beside the title: a button to like the track, a menu.':
    '曲名の横に置くもの。曲をお気に入りにするボタンやメニューを置きます。',
  'Without the list of what plays next.': '次に再生する曲のリストを出しません。',
  'Takes all of the screen: as tall as what holds it, with square corners. Left out, the corners are round.':
    '画面いっぱいに出します。置いた場所と同じ高さになり、角は四角です。省くと角は丸くなります。',
  'The lines with their times: what `parseLyrics` reads from an `.lrc` file.':
    '時間の付いた行。`parseLyrics` が `.lrc` ファイルから読んだものを渡します。',
  'Where the track is, in seconds.': '曲の今の位置。秒で渡します。',
  'With it, a line can be pressed to go to its time.': '渡すと、行を押してその時間へ移れます。',
  'Its name for screen readers. Left out, `Lyrics` in the language of the app.':
    '読み上げソフト用の名前。省くと、アプリの言語の「歌詞」になります。',
  'The name of the album, the playlist or the artist.':
    'アルバム、プレイリスト、アーティストの名前。',
  'Under the title: the artist, the year, how many tracks.':
    '題名の下に出すもの。アーティスト、年、曲の数などを渡します。',
  'The address of the cover.': 'ジャケットのアドレス。',
  'Where the title leads: the page of the album.': '題名のリンク先。アルバムのページを渡します。',
  'Called when the title is pressed, where there is no `href`.':
    '`href` が無いときに、題名が押されると呼ばれます。',
  'With it, a button on the cover plays the album, or pauses it while `playing`.':
    '渡すと、ジャケットの上にアルバムを再生するボタンが付きます。`playing` の間は一時停止のボタンになります。',
  'Whether this album is the one playing: the button stays and shows the sign for pausing.':
    'このアルバムが再生中かどうか。再生中はボタンが出たままになり、一時停止の印になります。',
  'A round cover, for an artist.': 'ジャケットを丸くします。アーティスト向けです。',
  'The id of the text field, for a `<label>`. A `FormField` gives it: `(control) => <MarkdownEditor {...control} />`.':
    '文字の欄の id。`<label>` が指します。`FormField` の中では `(control) => <MarkdownEditor {...control} />` と書けば渡されます。',
  'The name for screen readers, where no `<label>` or `FormField` names the field.':
    'スクリーンリーダーが読む名前。`<label>` や `FormField` で名前を付けないときに書きます。',
  'Marks a text that cannot be used, for the eye and for screen readers.':
    '使えない文章だと、見た目とスクリーンリーダーの両方に示します。',
  'The name the text is sent under in a `<form>`.': '`<form>` で文章を送るときの名前。',
  'The Markdown, kept by the app. Left out, the editor keeps it, beginning with `defaultValue`.':
    'アプリが持つ Markdown の文章。省くとエディターが持ち、`defaultValue` から始まります。',
  'Called with the whole text at every change: typing, a button, a shortcut.':
    '文章が変わるたびに、文章の全体を渡して呼ばれます。入力でも、ボタンでも、ショートカットでも呼ばれます。',
  'How many lines high the field is at first. The user can drag it higher.':
    '欄の最初の高さを行数で書きます。使う人は引っ張って高くできます。',
  'The text can be read, selected and previewed, and not changed.':
    '文章を読む、選ぶ、プレビューで見ることはできますが、変えられません。',
  '`false` leaves out the button that shows the text as it will be read.':
    '`false` にすると、文章が読まれるときの見た目を出すボタンがなくなります。',
  'How the preview reads the text: the props of `Markdown`, the same as where the text is shown later.':
    'プレビューが文章をどう読むか。`Markdown` の props を、あとで文章を表示する場所と同じに書きます。',
  'Other words for the buttons. Left out, they are English, Japanese or Chinese by the locale.':
    'ボタンの言葉を差し替えます。省くと、ロケールに合わせて英語、日本語、中国語のどれかになります。',
  'The widgets, in their order. Plain data: save it, and hand it back the next time.':
    'ウィジェットを並び順に。ただのデータなので、保存しておいて次に渡せます。',
  'What a widget shows.': 'ウィジェットに表示する中身。',
  'Whether the user can move, resize and remove the widgets now.':
    '使う人が今、ウィジェットを動かし、大きさを変え、外せるかどうか。',
  'Called with all widgets after one was moved, resized or removed.':
    '1 つを動かしたか、大きさを変えたか、外したあとに、全部のウィジェットを渡して呼びます。',
  'At the end of the line of its title, while it is not edited: a `Menu`, a `Link`.':
    '編集していないとき、題名の行の終わりに置くもの。`Menu` や `Link` など。',
  'The level of the titles.': '題名の見出しのレベル。',
  'Instead of the widgets when there are none: an `Empty` that says how to add one.':
    'ウィジェットが 1 つも無いときに代わりに出すもの。追加のしかたを伝える `Empty` など。',
  'Lines across the plot at a number that matters, such as a goal. The value axis reaches them, unless `min` or `max` leave them out.':
    '目標など、大事な数の位置に引く線。値の軸はこの線まで伸びます。`min` か `max` の外にある線は引きません。',
  'What is compared, in a few words: the name of the list for screen readers.':
    '何を比べるかを短い言葉で。読み上げソフトに伝わる、リストの名前です。',
  'In the order they are shown: sort them yourself, best with the largest first.':
    '表示する順に。並べ替えはアプリの側でします。大きいものから並べるのがおすすめです。',
  'How numbers are written: options of `Intl.NumberFormat`, or a function.':
    '数の書き方。`Intl.NumberFormat` のオプションか関数。',
  'The number that fills the whole line, such as 1 for shares. Left out, the largest.':
    '線の端まで届く数。割合なら 1。省くと、いちばん大きい数です。',
  'The color of all bars. Left out, the first chart color.':
    '全部の棒の色。省くと、チャートの色の 1 番目です。',
  'What the chart shows, in a few words: its name for screen readers.':
    'チャートが何を表すかを短い言葉で。読み上げソフトに伝わる名前です。',
  'The parts, best from the largest to the smallest. Up to about six; put the rest together.':
    '部分。大きいものから並べるのがおすすめです。6 つくらいまでにして、残りは 1 つにまとめます。',
  'In the middle of the ring. Left out, the sum of the parts.':
    '輪の真ん中に出すもの。省くと、部分の合計です。',
  'Small, under the number in the middle: what it counts, such as `Orders`.':
    '真ん中の数の下に小さく出す、何の数かを表す言葉。`Orders` など。',
  'The names of the columns, from start to end: the hours of a day.':
    '列の名前を始まりから順に。1 日の時刻など。',
  'From top to bottom: the days of a week.': '行を上から順に。曜日など。',
  'The number with the lightest color. Left out, the smallest there is.':
    'いちばん薄い色にする数。省くと、ある中でいちばん小さい数です。',
  'The number with the strongest color. Left out, the largest there is.':
    'いちばん濃い色にする数。省くと、ある中でいちばん大きい数です。',
  'The heading of the first column of the table: what the rows are, such as `Day`.':
    '表の最初の列の見出し。行が何かを表す言葉。`Day` など。',
  'What it shows. A heading, and the name of its handle.':
    '何を表示するか。見出しと、つまみの名前になります。',
  'How many of the four columns it takes, 1 to 4. Left out, 1.':
    '4 列のうち何列を使うか。1〜4。省くと 1 です。',
  'How many rows it takes, 1 to 4. Left out, 1. A row grows with what is in it.':
    '何行を使うか。1〜4。省くと 1 です。行は中身に合わせて高くなります。',
  'For what says its title itself, such as a `Stat`: the title shows only while `editing`.':
    '`Stat` のように自分で題名を出すもののため。題名は `editing` の間だけ見えます。',
  'Periods to choose with one press, beside the calendar: `Last 7 days`, `This month`.':
    'カレンダーの横に並ぶ、1 回押すだけで選べる期間。`Last 7 days` や `This month` など。',
  'In a line chart, a broken line: for what is not measured now, such as last month or a forecast.':
    '折れ線グラフで破線にします。先月の数や予測など、今測ったものではない数のため。',
  'What it is, written on the line: `Goal`.': '何の線か。線の上に書きます。`Goal` など。',
  'Left out, the color of the text.': '省くと、文字の色です。',
  'Its name.': '名前。',
  'Its name. A `Link` makes the way to its page.': '名前。`Link` を渡すと、そのページへ行けます。',
  'A color of its own, such as for the one that is meant.':
    'この行だけの色。目立たせたい 1 つに使います。',
  'One of the eight chart colors by its number, or any CSS color.':
    '8 色のチャートの色の番号か、CSS の色。',
  'Its name, at the start of the line: `Mon`.': '行の始まりに書く名前。`Mon` など。',
  'One number for each column, in their order. `null` is a gap: nothing was counted.':
    '列ごとに 1 つの数を、列の順に。`null` は、数えていないことを表す空きです。',
  'The id of the field. A `FormField` gives it, and names the field: `(control) => <RichTextEditor {...control} />`.':
    '欄の id。`FormField` の中では `(control) => <RichTextEditor {...control} />` と書けば渡され、欄に名前も付きます。',
  'The name for screen readers, where no `FormField` names the field.':
    'スクリーンリーダーが読む名前。`FormField` で名前を付けないときに書きます。',
  'Called with the whole text as Markdown at every change.':
    '文章が変わるたびに、文章の全体を Markdown で渡して呼ばれます。',
  'How many lines high the field is at least. It grows with the text.':
    '欄のいちばん低い高さを行数で書きます。文章が増えると欄も高くなります。',
  'The text can be read and selected, and not changed.':
    '文章を読むことと選ぶことはできますが、変えられません。',
  'What the slides are, for screen readers: `New products`.':
    '何のスライドか。読み上げソフト用です。例: `New products`',
  'One for each stop: a picture, a card. Each needs a `key`.':
    '止まる場所ごとに 1 つ。画像やカードを渡します。それぞれに `key` が要ります。',
  'How many show side by side. In a narrow place, give fewer.':
    '横に並べて見せる数。狭い場所では少なくします。',
  'Told the slide that shows, counted from 0, however it got there: a finger, the keys, a button.':
    '見えているスライドの番号が渡されます。0 から数えます。指、キー、ボタンのどれで動いたときも呼ばれます。',
  'Goes on by itself after this many seconds, and starts over after the last. A button stops it, and it waits while the pointer or the focus is in it. Not for people who asked for less motion.':
    'この秒数ごとに自動で次へ進み、最後の次は最初に戻ります。ボタンで止められ、ポインターかフォーカスが中にある間は待ちます。動きを減らす設定にしている人には始めません。',
  'No row of dots below.': '下の点の列を出しません。',
  'What the picture shows, in words. Every picture needs its own.':
    '画像に何が写っているかを言葉で書きます。どの画像にも、その画像のものが要ります。',
  'A line below the large picture.': '大きく表示した画像の下の 1 行。',
  'A smaller file for the grid. Left out, `src` is shown there too.':
    '格子用の小さいファイル。省くと、格子にも `src` が出ます。',
  'The large picture in other formats, the best first, as in `Image`.':
    '大きく表示する画像の別の形式。良いものから順に書きます。`Image` と同じです。',
  'What the pictures are, for screen readers: `Photos of the shop`.':
    '何の画像か。読み上げソフト用です。例: `Photos of the shop`',
  'The least width of a picture in the grid: as many columns as fit.':
    '格子の中の画像の最小の幅。入るだけの列ができます。',
  'Width by height of each picture in the grid. They are cut to it.':
    '格子の中の画像の横と縦の比。画像はこの形に切られます。',
  'The corner the small window starts in. The person can move it.':
    '小さいウィンドウを最初に置く隅。使う人が動かせます。',
  'The `name` of the content whose place this is.': 'ここを置き場所にする中身の `name`。',
  'The shape of the place, as `16 / 9`.': '置き場所の形。`16 / 9` のように書きます。',
  'What is here while that content is not shown: a button that starts it.':
    'その中身が出ていない間、ここに出すもの。再生を始めるボタンなどです。',
  'Its format, as `video/webm`. With it the browser skips a file it cannot play without loading it.':
    '形式。`video/webm` のように書きます。書いておくと、ブラウザーは再生できないファイルを読み込まずに飛ばします。',
  'A WebVTT file.': 'WebVTT のファイル。',
  'Its language, as `ja`.': '言語。`ja` のように書きます。',
  'What the menu calls it: `日本語`.': 'メニューに出る名前。例: `日本語`',
  'Shows from the start.': '最初から表示します。',
  'The file. For several formats give `sources` instead.':
    'ファイル。いくつかの形式で渡すときは、代わりに `sources` を使います。',
  'The same video in several formats, the best first. The browser plays the first it can.':
    '同じ動画のいくつかの形式。良いものから順に書きます。ブラウザーは再生できる最初のものを再生します。',
  'What the video is, for screen readers: `How to brew`.':
    '何の動画か。読み上げソフト用です。例: `How to brew`',
  'A picture that shows until it plays.': '再生するまで出しておく画像。',
  'Captions or subtitles. With them there is a menu that turns them on.':
    '字幕。渡すと、表示を切り替えるメニューが出ます。',
  'Width by height of the picture, as `16 / 9`.': '画面の横と縦の比。`16 / 9` のように書きます。',
  'Starts by itself. Browsers allow that only without sound: give `muted` too.':
    '自動で再生を始めます。ブラウザーは音なしのときだけ許すので、`muted` も付けます。',
  'Starts over at the end.': '終わったら最初から繰り返します。',
  'How much is loaded before it plays.': '再生の前にどこまで読み込むか。',
  'The speeds in the menu.': 'メニューに出す速度。',
  'How far the two buttons beside play go, in seconds.': '再生の横の 2 つのボタンで動く秒数。',
  'Whether the page shows it wide. The player only has the button: the page changes its layout.':
    'ページが広く表示しているかどうか。プレイヤーにあるのはボタンだけで、レイアウトはページが変えます。',
  'With it there is a theater button. Called with what it should become.':
    '渡すと、シアター表示のボタンが出ます。切り替えたあとの値が渡されます。',
  'Said in place of our message, with the same buttons. Also for what only the app knows, such as a failure of its library.':
    '用意された文の代わりに出す文。ボタンは同じものが出ます。ライブラリーの失敗のように、アプリだけが知っている失敗を伝えるときにも使います。',
  'Called when the button that tries again is pressed: take a given `error` away here.':
    'やり直すボタンが押されたときに呼ばれます。`error` を渡しているなら、ここで消します。',
  'What to show when it cannot be played, in place of the message and the download link.':
    '再生できないときに、メッセージとダウンロードのリンクの代わりに出すもの。',
  'Called when it cannot be played, with why.': '再生できないときに呼ばれます。理由が渡されます。',
  'For formats the browser cannot show, as HEIC or TIFF: asked only when the picture failed, it gives a file the browser can show.':
    'HEIC や TIFF のようにブラウザーが表示できない形式のための関数。画像の表示に失敗したときだけ呼ばれ、ブラウザーが表示できるファイルを返します。',
  "For streams the browser cannot play itself, as HLS or DASH: asked only then, it feeds the video with the app's own library.":
    'HLS や DASH のようにブラウザーだけでは再生できない配信のための関数。そのときだけ呼ばれ、アプリの側のライブラリーで動画を再生します。',
  'The content is on its way. `true` says `Loading`, a text says that instead: `Searching`. It shows after 0.3 seconds, so that a quick answer does not flicker. What is already there stays.':
    '中身を取ってきている間に付けます。`true` なら `Loading` と出て、文字列ならその文が出ます。例: `Searching`。すぐ届いたときにちらつかないよう、0.3 秒たってから見えます。すでに出ているものは残ります。',
  'The content could not be fetched: the sentence for the user. It shows in place of the content, or after what is already there.':
    '中身を取ってこられなかったときに、使う人に見せる文。中身の代わりに出るか、すでに出ているものの後ろに出ます。',
  'Shows `Try again` beside the `error`, and is called when it is pressed.':
    '`error` の横に `Try again` を出します。押されたときに呼ばれます。',
  'Shown when there are no rows, and nothing is loading or failed: an `Empty`.':
    '行が無く、読み込み中でもエラーでもないときに出すもの。`Empty` を入れます。',
  'What shows when there is no item, and nothing is loading or failed: `No members yet`.':
    '項目が無く、読み込み中でもエラーでもないときに出すもの。例: `No members yet`',
  'What is on its way, when `Loading` says too little: `Loading the members`.':
    '`Loading` だけでは足りないときに、何を取ってきているかを書きます。例: `Loading the members`',
  'Shows at once. Else it waits 0.3 seconds, so that a quick answer does not flicker.':
    'すぐに見せます。付けなければ、すぐ届いたときにちらつかないよう 0.3 秒待ちます。',
  'In the middle of the room it has, for a card or a panel that has nothing else yet.':
    '使える場所の真ん中に出します。まだほかに何も無いカードやパネルに使います。',
  'What could not be fetched, for the user: `The members could not be loaded.`':
    '何を取ってこられなかったかを、使う人に伝える文。例: `The members could not be loaded.`',
  'Shows the button that tries again, and is called when it is pressed.':
    'やり直すボタンを出します。押されたときに呼ばれます。',
  'The words of that button: `Try again`.': 'そのボタンの文字。例: `Try again`',
  'In the middle of the room it has.': '使える場所の真ん中に出します。',
  'Interrupts a screen reader. Only when it is the answer to what the user just did.':
    '読み上げに割り込みます。使う人が今した操作への答えのときにだけ使います。',
  'What the user did is under way: nothing in the area can be changed or pressed until it is over.':
    '使う人がした操作が続いている間に付けます。終わるまで、中のものは変えることも押すこともできません。',
  'What is under way, said to screen readers at once and shown after 0.3 seconds: `Saving`. Left out, the area only stops, for where a `Button` with `busy` beside it already says it.':
    '何をしているところかを書きます。例: `Saving`。読み上げソフトにはすぐ伝わり、画面には 0.3 秒たってから出ます。省くと止めるだけになります。横にある `busy` の `Button` がすでに伝えている所で使います。',
  'Shows a button that stops what is under way, and is called when it is pressed.':
    '続いている操作を止めるボタンを出します。押されたときに呼ばれます。',
  'The words of that button: `Cancel`.': 'そのボタンの文字。例: `Cancel`',
  'Stops the whole page, with nothing inside it. Only for what must not be interrupted, such as a payment: give it `onCancel` whenever stopping is possible. Escape presses that button.':
    'ページ全体を止めます。中には何も入れません。支払いのように、途中で触られると困る操作にだけ使います。止められる操作なら `onCancel` を渡します。Escape はそのボタンを押します。',
  'The form, or the part of the page, that waits. Not with `page`.':
    '待たせるフォームやページの一部。`page` と一緒には使いません。',
  'What shows when there is no item, and nothing is loading or failed: `No files yet`.':
    '項目が無く、読み込み中でもエラーでもないときに出すもの。例: `No files yet`',
  'The address that is open: `/files`, `/files/photos`, `/starred` or `/trash`.':
    '開いているアドレス。`/files`、`/files/photos`、`/starred`、`/trash` のどれか。',
  'The file that the preview shows at first.': '最初にプレビューで見せるファイル。',
  'What is in the storage at first.': '最初に入っているファイル。',
  'What the files are, for screen readers: the name of the folder.':
    '何のファイルか。読み上げソフト用に、フォルダの名前を書きます。',
  "What is in the folder that is open: files, and the folders in it (`kind: 'folder'`).":
    "開いているフォルダの中身。ファイルと、その中のフォルダ（`kind: 'folder'`）です。",
  'Rows with columns, or tiles with pictures.': '列のある行か、画像の付いたタイル。',
  'A file or a folder is opened: with a press on its name, a double click, Enter or a tap.':
    'ファイルかフォルダが開かれたとき。名前を押す、ダブルクリック、Enter、タップのどれでも呼ばれます。',
  'The ids of the chosen files. With `onSelect`, each one has a checkbox.':
    '選んだファイルの id。`onSelect` を渡すと、どのファイルにもチェックボックスが付きます。',
  'The columns of the list after the name.': 'リストで名前のあとに並べる列。',
  'Left out, the browser keeps the order the user asks for. `null`: none, `items` are in order.':
    '省くと、使う人が選んだ並び順を部品が覚えます。`null` なら並べ替えず、`items` の順に出ます。',
  'The order at first, while the browser keeps it: by name when it is left out.':
    '部品が並び順を覚えるときの、最初の順。省くと名前の順です。',
  'The actions for a file: `MenuItem`s. They open with the button at its end and with a right click. For a file that is one of several chosen ones, `items` are all of them.':
    'ファイルの操作。`MenuItem` を並べます。行の終わりのボタンと右クリックで開きます。選んだ複数のファイルのうちの 1 つで開いたときは、`items` に選んだもの全部が入ります。',
  'Files are dragged into a folder of the list. Offer the same in the `menu`: not everyone drags.':
    'リストの中のフォルダへファイルがドラッグされたとき。ドラッグできない人もいるので、同じことを `menu` にも入れます。',
  'Files were dropped from the computer, on the list or on a folder in it. Those of a dropped folder come one by one, with the path they had in it.':
    'パソコンのファイルがリストかその中のフォルダの上に落とされたとき。フォルダごと落とされたときは、中のファイルがフォルダの中でのパスと一緒に 1 つずつ入ります。',
  'A file got a new name. With it, F2 turns the name into a field.':
    'ファイルの名前が変えられたとき。渡すと、F2 で名前が入力欄になります。',
  'The id of the file whose name is a field now, to start it from the `menu`.':
    '名前がいま入力欄になっているファイルの id。`menu` から名前の変更を始めるときに使います。',
  'The field of a name is opened (its id) or is done with (`undefined`).':
    '名前の入力欄が開いたとき（そのファイルの id）と、終わったとき（`undefined`）に呼ばれます。',
  'The Delete key was pressed on a chosen file. Ask first, or offer a way back.':
    '選んだファイルで Delete キーが押されたとき。先に確認するか、元に戻せるようにします。',
  'Shown when there are no files: an `Empty`.':
    'ファイルが無いときに出すもの。`Empty` を渡します。',
  'The language of the dates, the sizes and the order: `ja`. Left out, it is that of the provider.':
    '日付、サイズ、並び順の言語。例: `ja`。省くと `UiProvider` の言語です。',
  'The files to go through, in the order of the list. Folders are passed over.':
    '順に見ていくファイル。リストと同じ順に並べます。フォルダは飛ばします。',
  'The id of the file that is shown. Left out, the preview is closed.':
    '見せるファイルの id。省くとプレビューは閉じています。',
  'Another file is asked for, or `undefined` when it is closed.':
    '別のファイルに移るときに、その id が渡されます。閉じるときは `undefined` です。',
  'What is in the file, by its kind: an `Image`, a `Video`, a `PdfViewer`. Return nothing for one that cannot be shown: its sign and a few words stand there then.':
    'ファイルの中身。種類に合わせて `Image`、`Video`、`PdfViewer` などを返します。見せられないファイルでは何も返しません。その種類の印と短い文が代わりに出ます。',
  'What opens the files that `children` returns nothing for, by the ends of their names. The first that fits is used.':
    '`children` が何も返さなかったファイルを開くもの。拡張子に合う最初の 1 つを使います。',
  'Where the `viewers` get a file from: its address, a function that fetches it, or a `Blob`.':
    '`viewers` に渡すファイルの取り込み元。URL、取り込む関数、`Blob` のどれかを返します。',
  'The file. Another `id` is read anew.': '見せるファイル。`id` が変わると読み直します。',
  'Its address, what fetches it, or the file itself.':
    'ファイルの URL、取り込む関数、またはファイルそのもの（`Blob`）。',
  'What shows it.': '中身を見せるビューアー。',
  'The buttons at the top, such as to download and to share.':
    '上に並べるボタン。ダウンロードや共有などです。',
  'Left out, it is told from the end of the name. A folder has to say `folder`.':
    '省くと、名前の終わりの拡張子から決まります。フォルダには `folder` と書きます。',
  'A small picture of what is in it.': '中身を表す小さい画像。',
  '`s` for a line of text, `m` for a row, `l` fills the width it has, as on a tile.':
    '`s` は文字の行に、`m` は表の行に合う大きさ。`l` はタイルのように、ある幅いっぱいに広がります。',
  'How many are chosen. With 0 the bar shows `idle`.': '選んだ数。0 のときは `idle` が出ます。',
  'Lets go of all of them.': '選択を全部解除するとき。',
  'What can be done with them: quiet `Button`s, or a `Menu` for what has no room.':
    '選んだものにできること。`quiet` の `Button` を並べ、入りきらないものは `Menu` に入れます。',
  'What stands in the same place while nothing is chosen, such as the filters.':
    '何も選んでいない間、同じ場所に出すもの。絞り込みなどです。',
  'What was confirmed is under way. Left out, the dialog closes when it is confirmed. Given, `false` too, it stays: while it is `true` nothing in it can be pressed, and once it is over the dialog closes by itself, or stays when there is an `error`.':
    '確認した操作の途中です。省くと、確認のボタンを押したときにダイアログが閉じます。`false` でも渡しておくと、押しても閉じません。`true` の間は中のものを何も押せず、終わると自分で閉じます。`error` があれば開いたままです。',
  'Why it did not work, for the user. It shows over the buttons, and is read at once.':
    'うまくいかなかった理由を、使う人に伝える文。ボタンの上に出て、すぐに読み上げられます。',
  'Files are on their way, and no more can be added until that is over. Where more can be, leave it out and show each file in an `UploadList`.':
    'ファイルを送っている途中です。終わるまで、ほかのファイルを足せません。足せるようにするときは省き、ファイルを `UploadList` で見せます。',
  'The new text is being saved: it shows already, and cannot be changed until that is over.':
    '新しい文字を保存している途中です。新しい文字がもう出ていて、終わるまで変えられません。',
  'Why it could not be saved, for the user. `value` shows again, and the field starts with the text that was not saved.':
    '保存できなかった理由を、使う人に伝える文。`value` の表示に戻り、欄は保存できなかった文字から始まります。',
  'The change is being saved: its knob turns, and a press does nothing until that is over. It keeps the focus, which a `disabled` one loses.':
    '変更を保存している途中です。つまみの上で輪が回り、終わるまでは押しても何も起きません。`disabled` と違って、フォーカスは残ります。',
  'What it does is going on: it turns, and another press does nothing. As in `Button`.':
    '押した操作の途中です。輪が回り、もう一度押しても何も起きません。`Button` と同じです。',
  'With it, a download that is on its way can be stopped.':
    '渡すと、ダウンロード中のものを止められます。',
  'With it, a download with an `error` gets a button that starts it again.':
    '渡すと、`error` のあるものにやり直すボタンが付きます。',
  'With it, a download that is not on its way can be taken away.':
    '渡すと、ダウンロード中でないものを外せます。',
  'What the list is, for screen readers: `Downloads`.':
    '何の一覧かを、読み上げソフトに伝える名前。例: `Downloads`',
  'The download to show. Without one it takes no room. Keep the part itself on the page: it says the end.':
    '見せるダウンロード。無いときは場所を取りません。終わりを読み上げソフトに伝えるので、部品そのものはページに置いたままにします。',
  'The next page is on its way.': '次のページを読み込んでいる途中です。',
  'What screen readers hear, when `Loading` says too little: `Loading the page`.':
    '`Loading` だけでは足りないときに、読み上げソフトに伝える文。例: `Loading the page`',
  'What the files are, for screen readers: `Attachments`.':
    '何のファイルかを、読み上げソフトに伝える名前。例: `Attachments`',
  'With it, a file that is on its way can be stopped.':
    '渡すと、送っている途中のファイルを止められます。',
  'With it, a file with an `error` gets a button that sends it again.':
    '渡すと、`error` のあるファイルに送り直すボタンが付きます。',
  'With it, a file that is not on its way can be taken off the list.':
    '渡すと、送っている途中でないファイルを一覧から外せます。',
  'The numbers are on their way: `true`, or the words to say it with. With no rows yet, the words are where the plot will be, as high as it. With some, they stay, and the words are below.':
    '数を取ってきている途中です。`true` か、伝える言葉を渡します。まだ行が無ければ、チャートが入る場所に同じ高さで言葉が出ます。行があれば残り、言葉はその下に出ます。',
  'What is in it is on its way: `true`, or the words to say it with. It shows inside while the item is open, after the `children` that are there. Give an item that was never opened `children: []`.':
    '中身を取ってきている途中です。`true` か、伝える言葉を渡します。項目が開いている間、中にある `children` の後に出ます。まだ開いたことのない項目には `children: []` を渡してください。',
  'What is in it could not be fetched: the sentence for the user. It counts before `loading`.':
    '中身を取ってこられなかったときに、使う人に見せる文。`loading` より先に出ます。',
  'Shows `Try again` beside the `error` of an item, and gets its id when it is pressed.':
    '項目の `error` の横に `Try again` を出します。押されると、その項目の id を受け取ります。',
  'Gets what is open then, and the item that was opened or closed: to fetch what is in it.':
    '開け閉めの後に開いている項目と、開け閉めした項目を受け取ります。開いたときに中身を取ってくるために使います。',
  'The numbers are on their way: `true`, or the words to say it with. What is already there stays, and the words are below.':
    '数を取ってきている途中です。`true` か、伝える言葉を渡します。すでに出ている数は残り、言葉はその下に出ます。',
  'What shows when there are no numbers, and nothing is loading or failed.':
    '数が無く、読み込み中でもエラーでもないときに出すもの。',
  'The numbers could not be fetched: the sentence for the user. It counts before `loading`.':
    '数を取ってこられなかったときに、使う人に見せる文。`loading` より先に出ます。',
  'What shows in place of the plot when there is no row, and nothing is loading or failed.':
    '行が無く、読み込み中でもエラーでもないときに、チャートの代わりに出すもの。',
  'More about it, such as the size.': '大きさなど、ファイルについての補足。',
  'A small picture of it. Without one, the sign of a file shows.':
    'ファイルの小さな画像。無ければ、ファイルの印が出ます。',
  'It is on its way.': '送っている途中です。',
  'How much of it has arrived, from 0 to 1. Left out, a ring turns in place of the bar.':
    'どこまで届いたか。0 から 1 までの数で渡します。省くと、バーの代わりに輪が回ります。',
  'It has arrived: a check says so. Left out, nothing is said of a file that has not started.':
    '届いた印。チェックが付きます。まだ始めていないファイルでは省きます。省くと何も出ません。',
  'Why it did not arrive, for the user: `The connection was lost.`':
    '届かなかった理由を、使う人に伝える文。例: `The connection was lost.`',
  'It is on its way to the server.': 'サーバーへ送っている途中です。',
  'How much of it has arrived, from 0 to 1. Left out, a ring turns.':
    'どこまで届いたか。0 から 1 までの数で渡します。省くと、輪が回ります。',
  'Why it did not arrive, for the user. It shows in place of the `detail`.':
    '届かなかった理由を、使う人に伝える文。`detail` の代わりに出ます。',
  'With an `error`, a button that sends it again.':
    '`error` と一緒に渡すと、送り直すボタンが出ます。',
  // DiagramEditor
  'What the drawing is, in a few words: the name of the editor for screen readers.':
    '何の図かを短く書きます。スクリーンリーダーが読むエディターの名前になります。',
  'The drawing, as `readDiagram` or `newDiagram` gives it. Another one than the editor passed to `onChange` last is opened anew, without a way back to the one before.':
    '`readDiagram` か `newDiagram` で作った図。エディターが最後に `onChange` へ渡したものと違う図を渡すと、新しく開きます。前の図には元に戻せません。',
  'The drawing to begin with, when the editor keeps it itself.':
    '最初の図。図をエディター自身が持つときに使います。',
  'An edit was made: once for each step that can be undone, not while something is dragged.':
    '編集したときに呼ばれます。元に戻せる操作 1 つにつき 1 回で、ドラッグしている途中には呼ばれません。',
  "Ctrl+S or ⌘S on the drawing, and “Save” in the menu. Left out, there is no such item, and the key is the browser's.":
    '図の上での Ctrl+S か ⌘S と、メニューの「保存」で呼ばれます。省くとメニューに「保存」は出ず、キーはブラウザーの動作のままです。',
  '“Open” in the menu, when the app has a way of its own to choose a file. Left out, a file from the device is opened.':
    'メニューの「開く」で呼ばれます。アプリの方法でファイルを選ぶときに使います。省くと端末のファイルを開きます。',
  "The shapes of the reader's own below the list of shapes, when the app keeps them.":
    '図形の一覧の下に出す、利用者が自分で登録した図形。アプリが保存するときに使います。',
  "The reader's own shapes to begin with, when the editor keeps them itself.":
    '利用者が自分で登録した図形の初期値。エディター自身が持つときに使います。',
  'A shape was kept, or taken out of them.': '図形が登録されたか、削除されたときに呼ばれます。',
  'Templates of the app, before ours in the window that the File menu opens. `drawing` is the text of a `.drawio` file.':
    'アプリのひな形。「ファイル」メニューから開くウィンドウで、用意してあるひな形より先に並びます。`drawing` は `.drawio` ファイルのテキストです。',
  'What draws the formulas in the texts: `mathjax` from `@soroe/diagram/math`. It is loaded with the first page that has formulas. Left out, they stay as they are written.':
    '文字の中の数式を描くもの。`@soroe/diagram/math` の `mathjax` を渡します。数式のあるページを最初に開いたときに読み込みます。省くと、数式は書いたままの文字で出ます。',
  'The name of the files that are downloaded, without the end such as `.drawio`.':
    'ダウンロードするファイルの名前。`.drawio` のような拡張子は付けません。',
  'What the drawing is on in the dark theme: `theme` for dark paper and colors that suit it, `white` for white paper and the colors of the file.':
    'ダークテーマで図を描く紙。`theme` は暗い紙に合う色で、`white` は白い紙にファイルの色のまま描きます。',
  'To look at: it can be moved, zoomed and downloaded, not changed.':
    '表示だけにします。図を動かす、拡大・縮小する、ダウンロードすることはでき、変更はできません。',
  'A locale for the words, such as `ja`. Left out, that of `UiProvider`, then of the page.':
    '言葉のロケール（`ja` など）。省くと `UiProvider` のロケール、それも無ければページのロケール。',
  "Words of your own in place of ours: `{ save: 'Publish' }`.":
    "用意された言葉の代わりに使う言葉。`{ save: 'Publish' }` のように書きます。",
  "The keys: `numberKeys`, `decimalKeys`, `latinKeys`, `kanaKeys`, or a layout of the app's own.":
    'キーの配列。`numberKeys`、`decimalKeys`、`latinKeys`、`kanaKeys` か、アプリが自分で書いた配列を渡します。',
  'The id of the field it types into. The keyboard of the device then stays away from that field. Without one it types into the field that has the focus, or had it last.':
    '入力先の欄の id。その欄には端末のキーボードが出なくなります。渡さないときは、フォーカスのある欄か、最後にフォーカスのあった欄に入力します。',
  'What it is, for screen readers.': '何のキーボードか。読み上げソフト用です。',
  'The typing keys stand at other places each time, so that nobody reads a PIN from where the fingers go. Each key still says what it types.':
    '文字を打つキーの場所が毎回変わります。指の動きから暗証番号を読み取られないようにするためです。どのキーも何を打つキーかを読み上げソフトに伝えます。',
  'Lets the keyboard of the device come up too for the field named by `for`.':
    '`for` で指した欄に、端末のキーボードも出るようにします。',
  'Hears every key, also where there is no field: a game, a pad of its own.':
    'すべてのキーで呼ばれます。入力欄がなくても呼ばれるので、ゲームや、アプリが自分で処理するキーに使えます。',
  'What the enter key does in a one-line field. Without it the form of the field is sent.':
    '1 行の欄で確定のキーがすること。渡さないときは欄のフォームを送ります。',
  'Its name for screen readers. Left out, `Calculator` in the language of the app.':
    '読み上げソフト用の名前。省くと、アプリの言語の「電卓」になります。',
  'The number it starts with, such as what stands in the field it was opened from.':
    '最初に出す数。開いた元の入力欄に入っている数などを渡します。',
  'Called at each `=` with the result, as a number and as text with all its digits (`"0.3"`).':
    '`=` のたびに呼ばれます。結果を数値と、すべての桁が入った文字列（`"0.3"`）で受け取ります。',
  'Adds a button that gives the app the number and its text. A sum that waits for `=` is done first.':
    '数値とその文字列をアプリに渡すボタンを足します。`=` を待っている計算は先に済ませます。',
  'The text of that button. Left out, `Use this number` in the language of the app.':
    'そのボタンの文字。省くと、アプリの言語の「この数を使う」になります。',
  'The language of the digits, the point and the grouping. Left out, the language of the app.':
    '数字、小数点、桁区切りの言語。省くと、アプリの言語になります。',
  'The label. Left out only where something else names it, as the title of a `SettingRow`.':
    'ラベル。省くのは、`SettingRow` の題名のように、ほかのものが名前を付けるときだけです。',
  'What the setting is, in a few words.': '何の設定かを短い言葉で書きます。',
  'What it changes, and for whom, below the title.':
    '何が、だれにとって変わるか。題名の下に出ます。',
  'At the end of the row: a `Button`, a `Badge`. A control that needs a label is drawn by a function, and the title becomes its label: `(control) => <Switch {...control} />`.':
    '行の終わりに置くもの。`Button` や `Badge` など。ラベルの要る操作は関数で描き、題名がそのラベルになります。例: `(control) => <Switch {...control} />`',
  'The control goes below the text and takes the whole width: a text field, a list of choices.':
    '操作を文の下に置き、幅いっぱいに広げます。入力欄や選択肢の一覧に使います。',
  'Whether something is changed and not saved. The bar is on the page only then.':
    '保存していない変更があるかどうか。帯がページに出るのはそのときだけです。',
  'What the bar says: `You have unsaved changes`.':
    '帯に出す文。省くと `You have unsaved changes` です。',
  'Called by the button that saves. Left out, the button sends the form the bar is in, or `form`.':
    '保存のボタンが呼びます。省くと、ボタンは帯が入っているフォームか `form` のフォームを送ります。',
  'Called by the button that puts the saved values back.': '保存してある値に戻すボタンが呼びます。',
  'The id of the form the button sends, where the bar is not inside it.':
    '帯がフォームの外にあるときに、ボタンが送るフォームの id。',
  'While it is saved: the button that saves waits, and the other one cannot be pressed.':
    '保存している間に付けます。保存のボタンは待っている表示になり、もう 1 つのボタンは押せません。',
  'Why it could not be saved, in place of the text. It is read at once.':
    '保存できなかった理由。帯の文の代わりに出て、すぐに読み上げられます。',
  'The name of the button that saves: `Save`.': '保存のボタンの名前。省くと `Save` です。',
  'The name of the button that puts the saved values back: `Reset`.':
    '保存してある値に戻すボタンの名前。省くと `Reset` です。',
  'Whose picture it is. Its first letters show while there is none.':
    '誰の画像かを表す名前。画像がない間は、名前の頭文字が出ます。',
  'The picture as it is kept now.': '今保存されている画像。',
  'Gets the picture that was cut, to send it where the app keeps pictures. While its promise is not settled the button turns; when it rejects, the person is told and can press again.':
    '切り抜いた画像を受け取ります。アプリが画像を置く場所へ、ここから送ります。返した Promise が終わるまでボタンは待っている印になり、reject されたときは失敗が伝えられて、もう一度押せます。',
  'With it there is a button that takes the picture away. It waits and fails as `onSave` does.':
    '渡すと、画像を削除するボタンが出ます。待ち方と失敗の伝え方は `onSave` と同じです。',
  'The sides of the saved picture, in pixels.': '保存する画像の 1 辺の長さ。単位はピクセルです。',
  'Its format, or several, the best first: a browser that cannot write one takes the next.':
    '保存する形式。いくつか渡すときは、使いたい順に並べます。ブラウザーが書き出せない形式は飛ばして、次の形式を使います。',
  'From 0 to 1, for WebP and JPEG.': 'WebP と JPEG の画質。0 から 1 までの数です。',
  'The files that can be chosen, as in HTML: `image/png,image/jpeg`.':
    '選べるファイル。HTML と同じ書き方です。例: `image/png,image/jpeg`',
  'The largest file that is taken, in bytes. Photos are made smaller in the browser, so few apps need it.':
    '受け取るファイルの大きさの上限。単位はバイトです。写真はブラウザーの中で小さくするので、要るアプリは多くありません。',
  'For a file the browser cannot show, such as HEIC: gets its address and gives the address or the bytes of a picture the browser can. It is asked only after the browser failed.':
    'HEIC のようにブラウザーが表示できないファイルを変換する関数です。ファイルの場所を受け取り、ブラウザーが表示できる画像の場所か中身を返します。ブラウザーが表示に失敗したあとにだけ呼びます。',
  'A button that takes a photo with the camera of the device, where it has one.':
    '端末のカメラで写真を撮るボタンを出します。カメラのある端末でだけ出ます。',
  'A line below the buttons: `PNG, JPEG or WebP`.':
    'ボタンの下に出す 1 行。例: `PNG, JPEG or WebP`',
  'What `useImageCrop` gave for the picture.': 'その画像について `useImageCrop` が返したもの。',
  'What is being cut, for screen readers: `Profile picture`.':
    '切り抜いているものの名前。読み上げソフトに伝わります。例: `Profile picture`',
  'The frame is a circle, as an `Avatar` is shown. The file that is written is still a square.':
    '枠を丸にします。`Avatar` に出るときの形です。書き出すファイルは四角のままです。',
  "Shapes of the frame to choose from: `[{ title: 'Square', ratio: 1 }, { title: '16:9', ratio: 16 / 9 }]`.":
    "選べる枠の形。例: `[{ title: 'Square', ratio: 1 }, { title: '16:9', ratio: 16 / 9 }]`",
  '`bottom` is a sheet that comes up from the bottom, as on phones: as high as what is in it, and pulling its handle down closes it, as the close button does.':
    '`bottom` は、スマホのように下から出るシートです。高さは中身に合わせます。つまみを下に引くと閉じます。閉じるボタンでも閉じます。',
  'What it does, in words: `Search the web`.':
    '何をするかを言葉で書きます。例は `Search the web`。',
  'What it is called with, in short, beside the name: the words of a search, the name of a file.':
    '何を渡して呼んだかを短く書きます。名前の横に出ます。検索の言葉やファイルの名前など。',
  'Says the state in place of `Running`, `Done`, `Failed`, `Waiting for your answer`, `Not run`.':
    '`Running`、`Done`、`Failed`、`Waiting for your answer`、`Not run` の代わりに出す状態の言葉。',
  'An icon in place of the check mark that it shows once it is `done`.':
    '`done` のときに出るチェックマークの代わりに出すアイコン。',
  'While it is `waiting`, what is asked, above the buttons: `Send this email to Mio?`':
    '`waiting` の間、ボタンの上に出す質問。例は `Send this email to Mio?`。',
  'With these, a `waiting` tool shows the buttons. The app then sets the next `state`.':
    'これを渡すと `waiting` のツールにボタンが出ます。押されたあとの `state` はアプリが決めます。',
  'Whether what went in and what came out starts open.':
    '渡したものと返ってきたものを始めから開いておくか。',
  'What went in and what came out, folded away: a `CodeBlock`, a `Table`, a picture.':
    '渡したものと返ってきたもの。折りたたんであります。`CodeBlock`、`Table`、画像など。',
  'What the assistant thought. Text, or what the app draws from Markdown.':
    'アシスタントが考えたこと。文字か、アプリが Markdown から描いたもの。',
  'The line that opens it: `Thought for 8 seconds`. Without it, `Thinking` while it comes in and `Thought process` after.':
    '押すと開く行の文字。例は `Thought for 8 seconds`。渡さなければ、届いている間は `Thinking`、そのあとは `Thought process`。',
  'It is still coming in: it is open, and closes when this is over, unless the person chose.':
    'まだ届いている途中。開いていて、届き終わると閉じます。使う人が自分で開け閉めしたあとは、そのままにします。',
  'Whether it starts open.': '始めから開いておくか。',
  'How far a tool is. `waiting`: it runs only after the person allows it.':
    'ツールがどこまで進んだか。`waiting` は使う人が許可してから動きます。',
  'The pages, in the order of the numbers that the answer uses for them.':
    '答えのもとになったページ。答えの中で使う番号の順に並べます。',
  'The line that opens them, in place of `3 sources`.':
    '押すと開く行に、`3 sources` の代わりに出す文字。',
  'Links open in a new tab, so that the conversation stays.':
    'リンクを新しいタブで開き、会話を残します。',
  'Which version shows, from 0.': '見せる版の番号。0 から数えます。',
  'How many there are. With one, nothing is drawn.': '版の数。1 つなら何も描きません。',
  'Told the version to show.': '次に見せる版の番号を受け取ります。',
  'What they are, for screen readers, in place of `Versions of this reply`.':
    '何の版かを読み上げソフトに伝える名前。`Versions of this reply` の代わりに使います。',
  'Told the choice. Pressing the chosen one again takes it back: `undefined`.':
    '選んだほうを受け取ります。選んだボタンをもう一度押すと取り消しになり、`undefined` を受け取ります。',
  'What the person chose, if anything.': '使う人が選んだほう。まだ選んでいなければ渡しません。',
  'What the field is, for screen readers: `Edit message`.':
    '入力欄が何かを読み上げソフトに伝える名前。例は `Edit message`。',
  'The text as it was sent.': '送ったときの文字。',
  'Told the new text, without the space around it. Not told for an empty one.':
    '前後の空白を除いた新しい文字を受け取ります。空のときは呼ばれません。',
  'The code.': 'コードの文字。',
  'The name of the file, shown over it. It tells the language, and what the code is to a screen reader.':
    '上に出すファイル名。言語もこれで決まり、読み上げソフトはこの名前で読みます。',
  'The language, when no `name` tells it: `tsx`, `python`. Without either the text has one color.':
    '`name` から分からないときの言語。`tsx`、`python` など。どちらも無いと 1 色で表示します。',
  'What the code is, for screen readers, when `name` does not say it.':
    '読み上げソフトに伝える、何のコードかの説明。`name` で分からないときに渡します。',
  '`false` leaves the numbers out, as for a few lines in a chat.':
    '`false` にすると行番号を出しません。チャットの数行のコードなどに。',
  'The number of the first line, for a piece from the middle of a file.':
    '最初の行の番号。ファイルの途中だけを出すときに使います。',
  'Lines to point out: `[3, [8, 12]]`.': '印を付ける行。`[3, [8, 12]]` のように書きます。',
  'Scrolls to this line, and to another one when it changes.':
    'この行までスクロールします。値を変えると、変えた先の行へ動きます。',
  'Breaks long lines at the edge from the start. The user can change it with the button.':
    '最初から長い行を端で折り返します。使う人はボタンで切り替えられます。',
  '`false` leaves out the bar with the name and the buttons.':
    '`false` にすると、名前とボタンのバーを出しません。',
  'More buttons for the bar.': 'バーに足すボタン。',
  'Comments on lines, which the app keeps: the threads, and what to do with a new one, a reply and the rest.':
    '行に付けるコメント。保存するのはアプリです。スレッドと、新しいコメントや返信などを受け取る関数を渡します。',
  'Something of yours before the number of a line, such as a mark or a small button.':
    '行番号の前に置くもの。印や小さいボタンなど。',
  'As high as the box it is in, and scrolls inside. Else it is as high as the code.':
    '入れた箱と同じ高さになり、中でスクロールします。付けないと、コードと同じ高さです。',
  'The text before the change.': '変更前の文章。',
  'The text after it.': '変更後の文章。',
  'In place of the two texts: what `git diff` or `diff -u` wrote, of one file or of several.':
    '2 つの文章の代わりに渡す、`git diff` か `diff -u` の出力。複数のファイルが入っていてもかまいません。',
  'The name of the file, shown over the changes. It tells the language. A patch says the names itself.':
    '変更点の上に出すファイル名。言語もこれで決まります。パッチには名前が入っています。',
  'The language, when no name tells it: `tsx`, `python`.':
    '名前から分からないときの言語。`tsx`、`python` など。',
  'What the changes are, for screen readers, when `name` does not say it.':
    '読み上げソフトに伝える、何の変更かの説明。`name` で分からないときに渡します。',
  'One column (`unified`), or before and after side by side (`split`). The user can change it. In a narrow place it is always one column.':
    '1 列（`unified`）か、変更前と変更後を左右に並べる（`split`）か。使う人が切り替えられます。狭い場所ではいつも 1 列です。',
  'So many lines that did not change stay around each change. The others wait behind a button. `Infinity` shows all.':
    '変更の前後に残す、変わっていない行の数。ほかの行はボタンで開きます。`Infinity` で全部出ます。',
  'Breaks long lines at the edge from the start, in one column. Side by side they always break.':
    '1 列のとき、最初から長い行を端で折り返します。左右に並べるときはいつも折り返します。',
  '`false` leaves out the bar with the name, the counts and the buttons.':
    '`false` にすると、名前、行数、ボタンのバーを出しません。',
  'Something of yours before the numbers of a line, such as a mark or a small button.':
    '行の番号の前に置くもの。印や小さいボタンなど。',
  'As high as the box it is in, and scrolls inside. Else it is as high as the changes.':
    '入れた箱と同じ高さになり、中でスクロールします。付けないと、変更点と同じ高さです。',
  'Draws a block of code, such as with the `CodeViewer` of `@soroe/code`. Left out, or when it returns nothing, the block has one color. Keep it outside of your component, so that the text is not drawn anew each time.':
    'コードのブロックを描く関数。`@soroe/code` の `CodeViewer` などを使います。省いたときと何も返さないときは 1 色です。毎回描き直さないように、部品の外に置きます。',
  'Told on the button and on Escape.': 'ボタンか Escape を押すと呼ばれます。',
  'The names of the buttons, in place of `Send` and `Cancel`.':
    '`Send` と `Cancel` の代わりに使うボタンの名前。',
  // FontViewer
  'The font: its address, or the bytes of the file. TrueType, OpenType, WOFF or WOFF2.':
    'フォントのアドレスか、ファイルのバイト列。TrueType、OpenType、WOFF、WOFF2 を渡せます。',
  'The name of the viewer for screen readers. Left out, the name in the font.':
    '読み上げソフトに伝えるビューアーの名前。省くと、フォントに入っている名前になります。',
  'The text to begin with. Left out, a sentence in the language of the app, or what the font has.':
    '最初に出す文。省くと、アプリの言語の文か、フォントに入っている文字になります。',
  'Unpacks a WOFF2 (Brotli) in browsers that do not do it for a page, such as Chrome: from a package like `brotli-dec-wasm`. Without it, those show the sample only.':
    'Chrome のように、WOFF2（Brotli）の展開をページに提供していないブラウザーで使う関数。`brotli-dec-wasm` のようなパッケージで作ります。省くと、そのブラウザーでは見本だけが出ます。',
  'Comments on the font and on its characters: the app keeps them, and the viewer shows them.':
    'フォント全体と 1 つずつの文字へのコメント。アプリが保存し、ビューアーが表示します。',
  'The font is there: what is in it.': 'フォントを読み込めたときに、その中身を渡して呼ばれます。',
  'The font could not be shown: `missing`, `network` or `invalid`.':
    'フォントを表示できなかったときに呼ばれます。理由は `missing`、`network`、`invalid` のどれかです。',
  'The language of the names and numbers. Left out, the language of the app.':
    '名前と数の言語。省くと、アプリの言語になります。',
  'For its place on the page, such as the height: what does not fit scrolls.':
    '高さなど、ページの中での置き方。入りきらない部分はスクロールします。',
  'The model: its address, or its bytes (`Uint8Array`, `ArrayBuffer`, `Blob`). Keep the same object while the file is the same.':
    'モデルのアドレスか、バイト列（`Uint8Array`、`ArrayBuffer`、`Blob`）。ファイルが同じあいだは同じオブジェクトを渡してください。',
  'What the model shows, in a few words: a screen reader says it in place of the picture.':
    '何のモデルかを短く書いたもの。読み上げソフトが絵の代わりに読みます。',
  'Where the model is seen from: a name, or a camera of your own. When it changes, the viewer goes there. Left out, `corner`, and `front` for the person in a VRM.':
    'モデルを見る向き。向きの名前か、自分で決めたカメラを渡します。変わると、ビューアーはそこへ移ります。省くと `corner` で、VRM の人物なら `front`。',
  "Brings the person in a VRM to life: `() => import('@pixiv/three-vrm')`, which the app installs. It is called when a VRM is opened. Left out, the person is shown standing as in the file.":
    "VRM の人物を動かすもの。アプリがインストールした `@pixiv/three-vrm` を `() => import('@pixiv/three-vrm')` で渡します。VRM を開くときに呼ばれます。省くと、人物はファイルにある姿勢のまま立ちます。",
  'Which way is up in the file, for a model that lies on its side. Left out, `z` for STL and 3MF and `y` for the others.':
    'ファイルの中でどちらが上か。モデルが横倒しになるときに使います。省くと STL と 3MF は `z`、ほかは `y`。',
  "The address of a folder with a copy of three.js's `draco/`, for a glTF that is compressed with Draco.":
    'three.js の `draco/` のコピーを置いたフォルダのアドレス。Draco で圧縮した glTF に使います。',
  'The model is there: its size, how many triangles it has, its animations.':
    'モデルを読み込めたときに、大きさ、三角形の数、アニメーションを渡して呼ばれます。',
  'The model could not be shown. `error.kind` says why: `missing`, `network`, `invalid`, `parts`…':
    'モデルを表示できなかったときに呼ばれます。理由は `error.kind` に入ります（`missing`、`network`、`invalid`、`parts` など）。',
  'What reads and draws the model. Left out, three.js (`three`, which the app installs).':
    'モデルを読んで描くもの。省くと three.js（アプリがインストールする `three`）。',
  "Words of your own in place of ours: `{ details: 'About it' }`.":
    "用意された言葉の代わりに使う言葉。例: `{ details: 'About it' }`",
  'The text that is copied, or a function that makes it once the button is pressed.':
    'コピーする文字。ボタンを押したときに文字を作る関数も渡せます。',
  'The picture that is copied: a file, an address, or a function that makes the file. It is copied as a PNG. With `text` too, the place it is pasted into takes the one it can show.':
    'コピーする画像。ファイル、アドレス、ファイルを作る関数のどれかを渡します。PNG にしてコピーします。`text` も渡すと、貼り付ける先が表示できるほうを使います。',
  'Told when it is on the clipboard.': 'クリップボードに入ったときに呼ばれます。',
  'Told what the browser said when nothing was copied, and what that means: `denied`, `unsupported` or `failed`. The words are shown here already.':
    'コピーできなかったときに、ブラウザーが返したエラーと、その理由（`denied`、`unsupported`、`failed` のどれか）を受け取ります。理由の文はこの部品がもう出しています。',
  "Other words for the reasons: `{ unsupported: 'Select the address and copy it.' }`.":
    "理由ごとの文を変えます。例: `{ unsupported: 'Select the address and copy it.' }`",
  'Asks for the best the device can do, such as GPS. It takes longer and uses more of the battery.':
    'GPS など、端末でいちばん正確な方法で調べます。時間がかかり、電池も多く使います。',
  'How many seconds it may take after the person allowed it: 15.':
    '使う人が許可してから、何秒まで待つか。省くと 15 です。',
  'Takes a location that is at most so many seconds old, without measuring again: 0.':
    'この秒数より新しい位置があれば、調べ直さずに使います。省くと 0 です。',
  'Another way to find it, in place of the browser: for a test, or for an app in a shell of its own.':
    'ブラウザーの代わりに現在地を調べる方法。テストや、独自の枠の中で動くアプリに使います。',
  'Told where the device is. Nothing is sent: the app decides what to do with it.':
    '現在地を受け取ります。どこにも送らないので、何に使うかはアプリが決めます。',
  'Told why there is no location. The words are shown here already.':
    '現在地が分からなかった理由を受け取ります。理由の文はこの部品がもう出しています。',
  "Other words for the reasons: `{ denied: 'Type your address below.' }`.":
    "理由ごとの文を変えます。例: `{ denied: 'Type your address below.' }`",
  'Else `Use current location`.': '省くと `Use current location` です。',
  'Said to screen readers once it is found: `Location found`.':
    '見つかったときに読み上げソフトが読む言葉。例: `Location found`',
  'As in `Button`.': '`Button` と同じです。',
  'What is in the file: its text, not its address.':
    'ファイルの中身のテキスト。アドレスではありません。',
  'What the file is, in a few words: the name of the table for screen readers.':
    '何のファイルかを短く表す言葉。読み上げソフトに伝わる表の名前になります。',
  'What is between the cells. Left out, it is told from the first rows: `,`, a tab, `;` or `|`.':
    'セルを区切る文字。渡さなければ最初の数行から判断します。`,`、タブ、`;`、`|` に対応しています。',
  '`false` when the first row is data too. The columns are then called A, B, C.':
    '1 行目もデータのときは `false`。列の名前は A、B、C になります。',
  '`false` takes away the field that searches the rows.':
    '`false` にすると、行を検索する欄がなくなります。',
  'What is in the file: its text, not its address. Several values on a line each (JSON Lines) are fine too. For a value of your program give `JSON.stringify(value)`.':
    'ファイルの中身のテキスト。アドレスではありません。1 行に 1 つずつ値を書いたもの（JSON Lines）でもかまいません。プログラムの中の値は `JSON.stringify(value)` で渡します。',
  'What the file is, in a few words: the name of the tree for screen readers.':
    '何のファイルかを短く表す言葉。読み上げソフトに伝わるツリーの名前になります。',
  'How many levels are open at first, else 1.': '最初に開いておく段の数。渡さなければ 1。',
  '`false` takes away the field that searches keys and values.':
    '`false` にすると、キーと値を検索する欄がなくなります。',
  'The texts of the cells, row by row; or how many rows there are and a function that gives a text.':
    'セルの文字を行ごとに並べた配列。または、行の数と、セルの文字を返す関数。',
  'What stands in front of a row, else its number from 1.':
    '行の先頭に出す文字。渡さなければ 1 から数えた番号。',
  'The height of the rows in pixels, or of each one. With 0 a row is hidden. Else 28.':
    '行の高さ（ピクセル）。関数を渡すと行ごとに決められます。0 の行は隠れます。渡さなければ 28。',
  'Draws what is in a cell, in place of its text.': '文字の代わりに、セルの中身を描きます。',
  'The look of a cell: its color, its lines, how its text is aligned.':
    'セルの見た目。色、罫線、文字のそろえ方を決めます。',
  'Cells that are one. Rows and columns count from 0.': '結合したセル。行と列は 0 から数えます。',
  'The first rows and columns that stay in sight. Not where they would take more than half of it.':
    'スクロールしても残す、最初の行と列の数。見えている範囲の半分より大きくなるときは固定しません。',
  'Light in the dark theme too, for cells that bring their own colors.':
    'ダークテーマでも表を明るいままにします。自分の色を持つセルに使います。',
  'Words to mark in the cells.': 'セルの中で印を付ける言葉。',
  'Comments on the cells: the app keeps them, and the viewer shows them.':
    'セルへのコメント。保存するのはアプリで、ビューアーはそれを見せる。',
  'Comments on the values: the app keeps them, and the viewer shows them.':
    '値へのコメント。保存するのはアプリで、ビューアーはそれを見せる。',
  'Something at the end of a cell, such as the pin of a comment. The titles are in row -1.':
    'コメントの印など、セルの端に置くもの。見出しは -1 行目。',
  'Another cell was chosen, with a press or the keys. The titles are in row -1.':
    'クリックかキーで、別のセルが選ばれた。見出しは -1 行目。',
  'While somebody is asked to point at a cell: the next press or Enter is for this.':
    'セルを指すように頼んでいるあいだに渡す。次のクリックか Enter で選んだセルを受け取る。',
  'Chooses a cell and brings it into sight, each time it is another object.':
    '渡したセルを選び、見える所に出す。別のオブジェクトを渡すたびに動く。',
  'Buttons for what is chosen, beside `Copy`.':
    '選んでいるものに使うボタン。「コピー」の横に出る。',
  'Which column the rows are sorted by, for the arrow in its head.':
    '行を並べ替えている列。見出しの矢印に使います。',
  'The head of a column was pressed. Without it the heads only name the columns.':
    '列の見出しを押すと呼ばれます。渡さなければ、見出しは列の名前を示すだけです。',
  'Whose steps: `ios` for any browser on an iPhone or iPad, `mac` for Safari on a Mac. `browser` is for a page that opened inside another app, such as a messenger: how to open it in the browser first.':
    'どの手順を出すか。iPhone と iPad ではどのブラウザーでも `ios`、Mac の Safari では `mac`。メッセージアプリなど、ほかのアプリの中でページが開いたときは `browser` にすると、先にブラウザーで開き直す手順が出ます。',
  'What it is so far: `[]` for a new one. All of it can be kept as JSON, and given to a `Guide`.':
    'いまの手順。新しく作るときは `[]`。すべて JSON で保存でき、そのまま `Guide` に渡せる。',
  'Called with every change, also while somebody types. Keeping it is up to the app.':
    '文字の入力中も含めて、変えるたびに呼ばれる。保存はアプリが行う。',
  'One after the other. All but `text` with markup and `target` functions can be kept as JSON.':
    '案内する手順。並べた順に進みます。マークアップの入った `text` と関数の `target` を使わなければ、JSON で書けます。',
  'It is over: `done` after the last step, `closed` when the person had enough. With the step they were at.':
    'ガイドが終わったときに呼ばれます。最後の手順まで進めば `done`、途中で閉じれば `closed` と、そのときの手順の番号が渡ります。',
  'The step to show, from 0, for an app that keeps it, such as over a new page. Else the guide keeps it.':
    '表示する手順の番号（0 から）。ページを読み込み直しても続けるときなど、アプリが覚えておく場合に渡します。省くとガイドが覚えます。',
  'What a step is about is not on the screen: the page has changed, and the guide has not.':
    '手順の指す場所が画面に無いときに呼ばれます。画面が変わったのに、ガイドが古いままになっています。',
  'Whether all but what the step is about gets darker. It can be used all the same.':
    '説明している場所の外を暗くするか。暗くなった所も、そのまま使えます。',
  'The address. It becomes a link only when it is a web address or a path of your own site.':
    'アドレス。Web のアドレスか、自分のサイトのパスのときだけリンクになります。',
  'What the page calls itself. Left out, its address.':
    'ページが名乗っている題名。省くとアドレスを出します。',
  'What the page says is on it. A long one is cut off.':
    'ページに書いてある説明。長いときは途中で省略します。',
  'The address of its picture. One that cannot be loaded is left out.':
    'ページの画像のアドレス。読み込めない画像は出しません。',
  'What the picture shows, if the page says so.':
    '画像に写っているもの。ページが伝えているときに渡します。',
  'The name of the site. The host of the address always stands beside it.':
    'サイトの名前。横にアドレスのホスト名がいつも出ます。',
  'The address of the small sign of the site.': 'サイトの小さいアイコンのアドレス。',
  '`large` puts the picture above the words, `small` a square beside them.':
    '`large` は画像を文字の上に、`small` は正方形の画像を文字の横に置きます。',
  'While the app is asking for the page: the address can be followed already.':
    'アプリがページの情報を取りに行っている間に付けます。アドレスはもう開けます。',
  'At the end of the card: an `IconButton` that takes it away.':
    'カードの端に置くもの。カードを外す `IconButton` など。',
  '`_blank` opens the page in a new tab.': '`_blank` でページを新しいタブに開きます。',
  'What the link is to your page, as in `<a rel>`: `nofollow ugc` for one that a visitor wrote.':
    '`<a rel>` と同じ、リンク先との関係。利用者が書いたリンクなら `nofollow ugc`。',
  'What the page is called. A long one is written smaller, and cut when it is still too long.':
    'ページの題名。長いと小さく書き、それでも入らない分は省略します。',
  'A sentence below it, for up to three lines.': '題名の下の説明。3 行まで入ります。',
  'The name of the site or the app, at the bottom.': 'いちばん下に出す、サイトかアプリの名前。',
  'Its sign before the name, about 44 pixels high: an `<img>` with a width and a height. React and Preact take an `<svg>` too.':
    '名前の前に置くロゴ。高さは 44 ピクセルくらいで、幅と高さを書いた `<img>` にします。React と Preact では `<svg>` も使えます。',
  'A picture on the right: a whole address, or the file itself as a `data:` address.':
    '右側の画像。`https://` から始まるアドレスか、ファイルの中身を入れた `data:` のアドレス。',
  '`cover` fills the box and cuts the edges, `contain` shows all of the picture.':
    '`cover` は枠いっぱいに広げて端を切り、`contain` は画像の全部を見せます。',
  'Your own color for the line above the title: `#0a7d55`.': '題名の上の線の色。例: `#0a7d55`。',
  'The typeface, where the page or the program that draws has one of yours: `Inter`.':
    '書体の名前。描くページやプログラムに自分の書体を読み込んであるときに書きます。例: `Inter`。',
  'What the page is called, without the name of the site.':
    'ページの題名。サイトの名前は入れません。',
  'The whole address of the page with its `https://`, without what only tracks or signs in the visitor.':
    '`https://` から始まるページのアドレス。追跡やログインのためのパラメーターは除きます。',
  'What is on the page, in one or two sentences.': 'ページの内容を 1、2 文で書いた説明。',
  'The picture of the card. 1200 by 630 fits most sites.':
    'カードの画像。1200 × 630 ならほとんどのサイトに合います。',
  'The name of the site or the app.': 'サイトかアプリの名前。',
  'The language of the page: `ja`, `en-US`.': 'ページの言語。例: `ja`、`en-US`。',
  '`article` for a post or a piece of news.': '投稿やニュースなら `article`。',
  'On X: a `large` picture above the words, or a `small` square beside them. Left out, `large` with a picture.':
    'X での出方。`large` は文字の上に大きな画像、`small` は文字の横に正方形の画像。省くと、画像があれば `large`。',
  "The address of the page's oEmbed answer, for places that show the page itself.":
    'ページの oEmbed の応答のアドレス。ページそのものを埋め込んで見せる場所のためのもの。',
  'What is in it: any elements, marked with `dragList`, `dragItem` and `dropPlace`, and a `DragHandle` in the items that have a button to drag them by.':
    '中に入れるもの。`dragList`、`dragItem`、`dropPlace` で印を付けた要素なら何でも入ります。ボタンをつかんで動かす項目には `DragHandle` を入れます。',
  'Called when items come to another place in their list, or to another list. `moveItems`, `moveBetween` and `moveInTree` make the new data of it.':
    '項目が一覧の中の別の位置か、別の一覧に動いたときに呼ばれます。`moveItems`、`moveBetween`、`moveInTree` で新しいデータを作れます。',
  'Called when items come onto a `dropPlace`, with where in it: a folder, a bin, a canvas.':
    'フォルダ、ゴミ箱、キャンバスなどの `dropPlace` に項目が落とされたときに呼ばれます。その中のどこに落ちたかも受け取ります。',
  'The ids of the selected items: who drags one of them takes all along.':
    '選んである項目の id。そのうちの 1 つをドラッグすると、全部が一緒に動きます。',
  'Whether these items may go to the list or the place with this id. Left out, all may.':
    'この id の一覧や置き場所に、これらの項目を動かしてよいか。省くと、どこへでも動かせます。',
  'How it shows where an item goes. `room`: the item follows the pointer, and the others make way. `line`: nothing moves until it is let go, for long texts. A table always has the line.':
    '項目が入る場所の見せ方。`room` では項目がポインターに付いて動き、ほかの項目が場所を空けます。`line` では離すまで何も動きません。長い文章が並ぶときに使います。表ではいつも線になります。',
  'What it moves: `Buy milk`. The button is called `Move Buy milk`.':
    '何を動かすか。例は `Buy milk`。ボタンの名前は `Move Buy milk` になります。',
  'The whole name of the button instead.': '代わりに使う、ボタンの名前の全体。',
  'What is drawn on: a photo, a page of a PDF, a plan, a card.':
    '書き込む相手。写真、PDF のページ、図面、カードなど。',
  'What is under the drawing, for screen readers: `Photo of the kitchen`.':
    '書き込みの下にあるものの名前。読み上げソフトが読みます。例は `Photo of the kitchen`。',
  'The drawing, if the app keeps it: what `onChange` told last, or what was saved. Plain data, for JSON, whose places are in thousandths of the width of what is drawn on.':
    'アプリが持つ書き込み。`onChange` で最後に受け取ったものか、保存してあったものを渡します。JSON にできるデータで、位置は書き込む相手の幅の 1000 分の 1 を単位にします。',
  'The drawing at the start, when the app only listens.':
    '最初に表示する書き込み。アプリが `onChange` で受け取るだけのときに使います。',
  'Told the whole drawing after each stroke, text, erasing, undo and redo.':
    '線や文字を書いたとき、消したとき、元に戻したとき、やり直したときに、書き込みの全体を受け取ります。',
  'The tools in the bar, in this order. `laser` leaves nothing in the drawing: it is for showing others.':
    'バーに並べる道具。この順に並びます。`laser` は人に見せながら指すためのもので、書き込みには残りません。',
  'The tool in hand at the start. With `none` a finger still scrolls the page over it.':
    '最初に選ばれている道具。`none` のあいだは、この上でも指 1 本でページをスクロールできます。',
  'The colors to draw with, each with a name, in place of the six. The first is in hand at the start.':
    '用意してある 6 色の代わりに使う色と、その名前。最初の色が選ばれた状態で始まります。',
  'Only shows the drawing: no bar, and what is under it can be used.':
    '書き込みを表示するだけにします。バーは出ず、下にあるものを操作できます。',
  'The tools in the bar, in this order.': 'バーに並べる道具。この順に並びます。',
  'Told the color that was picked, and the element it was read from where the browser has no eyedropper.':
    '取った色を受け取ります。ブラウザーにスポイトがないときは、色を読んだ要素も渡されます。',
  'Pixels of the picture for one of the page. A very large element gets fewer. Default: 2.':
    'ページの 1 ピクセルを画像の何ピクセルにするか。とても大きな要素では減らします。省くと 2 です。',
  'Space around the element, in pixels of the page, so that its shadow is in the picture. Default: 0.':
    '要素の周りに取る余白。影まで画像に入れるときに使います。単位はページのピクセルで、省くと 0 です。',
  'A CSS color behind it. Without one, it is see-through where the element paints nothing.':
    '背景に塗る CSS の色。省くと、要素が何も塗っていない所は透明になります。',
  'The element that the picture is of: a CSS selector, or a function that finds it. This button is never in the picture.':
    '画像にする要素。CSS セレクターか、要素を探す関数を渡します。このボタン自体は画像に入りません。',
  'The name of the file, without its ending.': 'ファイルの名前。拡張子は付けません。',
  'What it offers, in this order: formats to save, and `copy`. With one, the button does it at once; with more, it opens a menu.':
    '選べる操作。保存する形式と `copy` を、並べたい順に渡します。1 つならボタンを押すとすぐに実行し、2 つ以上ならメニューを開きます。',
  'Else `Save as a picture`.': '省くと `Save as a picture` です。',
  'Told when the file is saved, or the picture is on the clipboard.':
    'ファイルを保存したとき、または画像をクリップボードに入れたときに呼びます。',
  'Told why there is no picture. The words are shown here already.':
    '画像を作れなかった理由を受け取ります。利用者向けの文は、部品が表示します。',
  'The color of the card, for both themes or one for each. The text on it is black or white by itself.':
    'カードの色。ライトとダークで同じ色にも、別々の色にもできます。上の文字は自動で黒か白になります。',
  'A picture over the whole front. Choose `color` close to it: the text is black or white after that.':
    '表の全体に敷く画像。文字の黒か白は `color` で決まるので、画像に近い色を選んでください。',
  'What it is made of: how it shines when it is turned.':
    'カードの素材。向きを変えたときの光り方が変わります。',
  'Which side is seen, where the app decides: the back while the security code is typed.':
    '見せる面をアプリが決めるときに渡します。セキュリティコードの入力中は裏にする、などです。',
  'The side it starts with, where the card itself keeps it.':
    'どちらの面かをカード自身が覚えるときの、最初の面。',
  'Told when the person turns it over.': '使う人が裏返したときに呼ばれます。',
  'It comes in with a turn when it is first seen: for one card that was just added or opened.':
    '初めて画面に入ったときに、回りながら現れます。追加した直後や開いた直後の 1 枚に使います。',
  'It only shows: nothing turns it, and it has no button. For cards in a list.':
    '見せるだけにします。回せず、ボタンも出ません。一覧に並べるカードに使います。',
  'Without the button below that turns it over. Then give another way: not everybody can drag.':
    '下にある裏返すボタンを出しません。ドラッグできない人もいるので、代わりの方法を用意してください。',
  'What the card is, for screen readers. Else `Member card`.':
    '読み上げソフトに伝えるカードの名前。省くと「会員証」になります。',
  'Whose members they are: the name of a shop, a gym, a library.':
    'どこの会員か。店、ジム、図書館などの名前です。',
  'Its sign, before the name.': '名前の前に置くロゴ。',
  'The name of the member.': '会員の名前。',
  'A picture of the member.': '会員の写真。',
  'The number of the member.': '会員番号。',
  'What kind of member: `Gold`.': '会員の種類。例は `Gold`。',
  'What else is on it: since when, until when.':
    'ほかに載せること。いつからの会員か、いつまで使えるかなど。',
  'What is held to a scanner, on the back: a `QrCode`, a `Barcode` or a picture of one. It lies on white, and no light moves over it.':
    '裏に載せる、読み取り機にかざすもの。`QrCode` か `Barcode`、またはその画像を渡します。白地に置かれ、光は重なりません。',
  'Small print on the back.': '裏に小さく載せる文章。',
  'What the card is, for screen readers. Else `Payment card`.':
    '読み上げソフトに伝えるカードの名前。省くと「支払いカード」になります。',
  'Who gave it out: a name, or a picture of it.':
    'カードを発行した会社。名前か、その画像を渡します。',
  'The sign of the network, such as Visa. None comes along: they belong to the networks.':
    'Visa などのブランドのマーク。各社の商標なので、同梱していません。',
  'What is typed so far, in a form. The digits that are missing are dots.':
    'フォームで、いままでに入力された番号。足りない桁は点になります。',
  'The last four digits of a card that is kept: all an app should know of it.':
    '保存してあるカードの番号の末尾 4 桁。アプリが知っておくのは、この 4 桁だけにしてください。',
  'The name on the card.': 'カードの名義。',
  'Until when it can be used, as it is written on the card: `09/29`.':
    '有効期限。カードに書いてあるとおりに渡します。例は `09/29`。',
  'The security code, on the back.': '裏にあるセキュリティコード。',
  'With the sign that it pays without being put in.':
    'タッチ決済ができることを示すマークを付けます。',
  'What it lets in to: the name of the event, or `Tokyo → Kyoto`.':
    '何のチケットか。催しの名前や `Tokyo → Kyoto` など。',
  'Above the title: `Admit one`, the name of the airline.':
    '題名の上に載せる言葉。`Admit one` や航空会社の名前など。',
  'A picture at the top of the ticket.': 'チケットの上部に載せる画像。',
  'Date, gate, seat.': '日付、ゲート、座席など。',
  'What is held to a scanner, on the stub: a `QrCode`, a `Barcode` or a picture of one. It lies on white, and no light moves over it.':
    '半券に載せる、読み取り機にかざすもの。`QrCode` か `Barcode`、またはその画像を渡します。白地に置かれ、光は重なりません。',
  'Below the code: the number of the ticket.': 'コードの下に載せるもの。チケットの番号など。',
  'It was let in: the stub is torn off, and it has a stamp.':
    '入場済みにします。半券が切り離され、スタンプが付きます。',
  'What is on the back: the way there, the rules. Without it the ticket only leans.':
    '裏に載せるもの。会場への行き方や注意書きなど。省くと裏返せず、傾くだけになります。',
  'What the card is, for screen readers: `Library card`.':
    '読み上げソフトに伝えるカードの名前。例は `Library card`。',
  'What is on its front.': '表に載せるもの。',
  'What is on its back. Without one it cannot be turned over, and only leans.':
    '裏に載せるもの。省くと裏返せず、傾くだけになります。',
  'The id of a device in the list, such as `iphone18pro`, `pixel11` or `macbookair13`; or the size of its screen, for one that is not in it. `devices` has them all with their names.':
    '一覧にある機種の id。`iphone18pro`、`pixel11`、`macbookair13` など。一覧にない機種では、画面の大きさを渡します。`devices` に全機種が名前付きで入っています。',
  'What is on the screen. A picture, a video or an `<iframe>` fills it; anything else has the size of the real screen to lay itself out in, and gets smaller with the device.':
    '画面に映すもの。写真、動画、`<iframe>` は画面いっぱいに広がります。ほかのものは本物と同じ大きさの画面に並び、端末と一緒に縮みます。',
  'A phone or a tablet on its side.': 'スマートフォンやタブレットを横にします。',
  'How wide the whole device is drawn, in pixels. Left out, it is as large as its screen says. It is never wider than its place on the page.':
    '端末全体を描く幅（px）。省くと、画面の大きさから決まる実寸になります。置いた場所の幅は超えません。',
  'The color of the screen where nothing is on it, and of the strip beside the camera of a phone.':
    '画面の何もない所と、スマートフォンのカメラの横の帯の色。',
  'The side it is seen from: `left`, `right`, `above`, `below` or `corner`, or degrees up to 75. `x` tips it, more than 0 faces up; `y` turns it, more than 0 faces right.':
    'どこから見るか。`left`、`right`、`above`、`below`、`corner` か、75 までの角度。`x` は上下の傾きで、0 より大きいと上を向きます。`y` は左右の向きで、0 より大きいと右を向きます。',
  'Lets the user turn it, by dragging or with the arrow keys: called with the new `angle`. While it is given, a press on the device turns it, and does not reach what is on the screen.':
    '使う人がドラッグか矢印キーで向きを変えられるようにします。新しい `angle` を渡して呼ばれます。渡している間は、端末を押すと向きが変わり、画面の中のものは押せません。',
  'The camera to begin with: `back`.': '最初に使うカメラ。省くと `back` です。',
  'Another place the picture comes from, in place of the camera: for a test, or for an app in a shell of its own.':
    'カメラの代わりに使う映像。テストや、独自の枠の中で動くアプリに使います。',
  'The kinds to look for. Fewer are read faster, and with fewer mistakes. Else QR codes and the barcodes on goods and parcels.':
    '探すコードの種類。少ないほど速く読め、読み違いも減ります。省くと、QR コードと、商品や荷物のバーコードを探します。',
  'Makes a reader for the browsers that have none, such as every one on an iPhone. It is called only there.':
    'iPhone のすべてのブラウザーのように、自分でコードを読み取れないブラウザーのために、読み取るものを作る関数。そうしたブラウザーでだけ呼ばれます。',
  'What is scanned, for screen readers: `Ticket`.':
    '何を読み取るか。読み上げソフトが読みます。例: `Ticket`',
  'Gets what was read. Anyone can print a code: check it before you open an address or add a product.':
    '読み取った内容を受け取ります。コードは誰でも印刷できるので、アドレスを開いたり商品を足したりする前に確かめてください。',
  'Told why nothing can be read. The words are shown here already.':
    '読み取れない理由を受け取ります。理由の文はこの部品がもう出しています。',
  'Stays on for the next code: for a list of products. The same code counts again once it was out of sight for 2 seconds.':
    '読み取ったあともカメラを映したままにします。商品を続けて読むときに使います。同じコードは、2 秒間映らなければまた数えます。',
  'Starts by itself when it comes on the page: for a dialog that a press on `Scan` opened.':
    'ページに置かれたときに自動で始めます。`Scan` のボタンで開いたダイアログの中で使います。',
  "Other words for the reasons: `{ noReader: 'Type the number of the ticket.' }`.":
    "理由ごとの文を変えます。例: `{ noReader: 'Type the number of the ticket.' }`",
  'The text of the button that starts: `Scan a code`.':
    '始めるボタンの文字。省くと `Scan a code` です。',
  'The line below the picture: `Hold the code inside the frame`.':
    '映像の下に出る文。省くと `Hold the code inside the frame` です。',
  'The size of the picture to ask for, in pixels: 1,920 by 1,080. The browser gives the nearest it has.':
    'カメラに求める映像の大きさ。単位はピクセルで、省くと 1,920 × 1,080 です。ブラウザーはいちばん近い大きさを使います。',
  'Told why there is no camera.': 'カメラを使えない理由を受け取ります。',
  'The format: `image/jpeg`. A browser that cannot write it gives a PNG, and the `type` of the blob says so.':
    '写真の形式。省くと `image/jpeg` です。その形式で書き出せないブラウザーでは PNG になり、`blob` の `type` で分かります。',
  'From 0 to 1, for WebP and JPEG: 0.92.':
    'WebP と JPEG の画質。0 から 1 までで、省くと 0.92 です。',
  'What is photographed, for screen readers: `Receipt`.':
    '何を撮るか。読み上げソフトが読みます。例: `Receipt`',
  'Gets the photo. Nothing is sent anywhere: the app uploads the `blob`, or shows it.':
    '写真を受け取ります。部品はどこにも送らないので、`blob` を送るか表示するかはアプリが決めます。',
  'Hands over each photo at once, and stays on for the next. Else the person looks at it first, and can take it again.':
    '撮るたびに写真を渡し、カメラを映したままにします。付けなければ、使う人が先に写真を見て、撮り直すこともできます。',
  'Starts by itself when it comes on the page: for a dialog that a press on `Take a photo` opened.':
    'ページに置かれたときに自動で始めます。`Take a photo` のボタンで開いたダイアログの中で使います。',
  "Other words for the reasons: `{ denied: 'Choose a file below.' }`.":
    "理由ごとの文を変えます。例: `{ denied: 'Choose a file below.' }`",
  'The text of the button that starts: `Use the camera`.':
    '始めるボタンの文字。省くと `Use the camera` です。',
  "Other words for the reasons why there is no code: `{ tooLong: 'Use a shorter address.' }`.":
    "コードを作れない理由ごとの文を変えます。例: `{ tooLong: 'Use a shorter address.' }`",
  'What it is for decides it: `ean_13` (JAN) and `upc_a` for products, `itf` for boxes, `codabar` (NW-7) for parcels and libraries, `code_128` for any ASCII text.':
    '使い道で選びます。商品は `ean_13`（JAN）と `upc_a`、段ボール箱は `itf`、宅配便の伝票と図書館は `codabar`（NW-7）、ASCII の文字なら何でも入れるときは `code_128` です。',
  'How wide the narrowest bar is, in pixels.': 'いちばん細いバーの幅。単位はピクセルです。',
  'How high the bars are, in pixels.': 'バーの高さ。単位はピクセルです。',
  'Whether the value stands below in letters, for people, and for when the code cannot be read.':
    '値を文字でも下に出すか。人が読むときと、コードを読み取れないときのためです。',
  'What it holds. The last digit of a product code may be left out: it is worked out from the others.':
    'コードに入れる値。商品のコードの最後の数字は省けます。省くとほかの数字から計算します。',
  'What it is for, said to screen readers. Else `Barcode` and the value.':
    '何のコードか。読み上げソフトが読みます。省くと `Barcode` と値です。',
  'How much of it may be dirty or covered: about 7, 15, 25 or 30 percent. It becomes stronger by itself where that costs no space.':
    'どこまで汚れたり隠れたりしても読めるか。`L`、`M`、`Q`、`H` の順に、およそ 7、15、25、30 パーセントです。コードが大きくならない範囲で、自動で強くなります。',
  'The light edge, in cells. Readers need the 4 it has: less only where the page around it is white too.':
    'まわりの白い余白。単位はマスです。読み取りには、省いたときの 4 マスが要ります。減らすのは、コードのまわりのページも白いときだけにします。',
  'In pixels, with the edge.': '余白も含めた幅。単位はピクセルです。',
  'What it holds: an address, or any other text. Up to 2,331 bytes, but a short one is easier to read.':
    'コードに入れるアドレスや文字。2,331 バイトまで入りますが、短いほうが読み取りやすくなります。',
  'What it is for, said to screen readers: `Code for the menu`. Else `QR code`.':
    '何のコードか。読み上げソフトが読みます。例: `Code for the menu`。省くと `QR code` です。',
  'A small picture in the middle, for the eye only. It covers a part of the code, so the level becomes `H`.':
    '真ん中に置く小さな画像。目で見るためだけのものです。コードの一部を隠すので、`level` は `H` になります。',
  'What is rolled, as players write it: `d20`, `2d6 + 3`, `1d8 + 1d4`. Dice have 4, 6, 8, 10, 12, 20 or 100 sides; up to 20 dice.':
    '振るダイス。`d20`、`2d6 + 3`、`1d8 + 1d4` のように、ゲームで使う書き方で書きます。面の数は 4、6、8、10、12、20、100 で、20 個までです。',
  'Called when the dice have come to rest, with each value and the total.':
    'ダイスが止まったときに呼ばれ、1 個ずつの目と合計を受け取ります。',
  'A roll made elsewhere, such as on your server; `null` before the first one. A new object is thrown onto the tray. There is no button then: your app decides when to roll.':
    'サーバーなど、ほかの所で振った結果。まだ振っていないときは `null` です。新しいオブジェクトを渡すと、ダイスがトレイに投げられます。このときボタンは出ず、いつ振るかはアプリが決めます。',
  'Its name for screen readers. Left out, `Dice` in the language of the app.':
    '読み上げソフトが読む名前。省くと、アプリの言語の `Dice` です。',
  'What it measures, written at the axis: `Lines changed`.':
    '何の数か。軸のそばに書きます。`Lines changed` など。',
  'Logarithmic: each step is ten times the one before. For numbers from very small to very large, such as sizes and durations. Numbers that are not above zero have no place on it.':
    '対数の軸にします。1 目盛りごとに 10 倍になります。大きさや時間のように、とても小さい数からとても大きい数まであるときのため。0 以下の数は置けません。',
  'Where the axis starts. Left out, at a round number below the smallest value.':
    '軸の始まり。省くと、いちばん小さい値より下のきりのよい数です。',
  'Where the axis ends. Left out, at a round number above the largest value.':
    '軸の終わり。省くと、いちばん大きい値より上のきりのよい数です。',
  'How its numbers are written: options of `Intl.NumberFormat`, or a function.':
    'この軸の数の書き方。`Intl.NumberFormat` のオプションか関数。',
  'What is under `group` in the rows of this series.':
    'この系列の行で、`group` のキーに入っている値。',
  'Its name, for the legend, the points and the table.': '系列の名前。凡例と点と表に出ます。',
  'A filled dot or a ring. Left out, the series take turns, so that the color is not the only sign.':
    '塗った点か輪。省くと系列ごとに交互になり、色のほかにも見分ける手がかりができます。',
  'What is special about these points, for the legend, the points and the table: `Took over a day`.':
    'この点が何なのか。凡例と点と表に出ます。`Took over a day` など。',
  'Says whether the point of a row is one of them.': '行の点がそれに当たるかを返します。',
  'One row for each point.': '1 つの点につき 1 行。',
  'The key of the name of a point.': '点の名前が入るキー。',
  'What is measured from left to right.': '左から右へ測るもの。',
  'What is measured from bottom to top.': '下から上へ測るもの。',
  'The key of the kind of a point: each kind is a series, with its color and its shape.':
    '点の種類が入るキー。種類ごとに系列になり、色と形が付きます。',
  'The kinds of points, with their names. Rows of any other kind are left out. Left out, every kind there is.':
    '点の種類とその名前。ここに無い種類の行は出ません。省くと、データにある種類が全部出ます。',
  'Points that stand out: they are larger, and on top of the others.':
    '目立たせる点。ほかより大きく、手前に描きます。',
  'Lines across the plot at a number of `y` that matters, such as a goal. The axis reaches them, unless its `min` or `max` leave them out.':
    '目標など、意味のある `y` の数に引く横線。軸はその数まで伸びます。軸の `min` か `max` で外れるときは引きません。',
  'The key of what tells the rows apart. Left out, `id`; rows without one go by their place in `data`.':
    '行を見分ける値が入るキー。省くと `id`。値の無い行は `data` の中の順番で見分けます。',
  'The id of the point that is chosen, or `null` for none. Left out, the chart keeps it itself.':
    '選ばれている点の id。無ければ `null`。省くと、チャートが自分で覚えます。',
  'Called with the id and the row of a point that is clicked, tapped or reached with the arrow keys, and with `null` when none is chosen any more.':
    '点をクリックやタップ、矢印キーで選ぶと、その id と行を渡して呼ばれます。選択を外したときは `null` を渡します。',
  'The height of the plot in pixels, without the legend and the names of the axes. Left out, 240.':
    '描く領域の高さ（ピクセル）。凡例と軸の名前は含みません。省くと 240 です。',
  'The names of the series and of the highlight above the plot. Left out, they are there when there are two series or a highlight.':
    '描く領域の上に出す、系列と目立たせた点の名前。省くと、系列が 2 つ以上あるか `highlight` があるときに出ます。',
  'The heading of the first column of the table: what a point is, such as `Pull request`.':
    '表の最初の列の見出し。点が何かを表す言葉。`Pull request` など。',
  'The heading of the column with the series. Left out: "Group", in English, Japanese or Chinese.':
    '系列の列の見出し。省くと「種類」です（英語・日本語・中国語）。',
};

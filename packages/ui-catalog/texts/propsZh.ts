// oxlint-disable max-lines -- 訳の表。分けても読みやすくならない
/** Soroe UI の props の説明の簡体字中国語訳。キーは部品のソース（packages/ui/jsx）のコメントで、1 行に直したもの。無いものは英語のまま出る */
export const PROPS_ZH: Readonly<Record<string, string>> = {
  'What the color says. `neutral` says nothing: a count, a tag.':
    '颜色表达的意思。`neutral` 不表达任何意思，例如数量、标签。',
  'What a color says. `neutral` says nothing: a count, a tag.':
    '颜色表达的意思。`neutral` 不表达任何意思，例如数量、标签。',
  '`primary`: the one thing to do here, at most once in a view. `danger`: it cannot be undone.':
    '`primary`：这里最重要的那件事，每个界面最多一个。`danger`：无法撤销。',
  'The id of a `Dialog` to open. The browser does it, so it works without client JavaScript.':
    '要打开的 `Dialog` 的 id。由浏览器完成，所以不需要客户端 JavaScript。',
  'The id of a `Dialog` to close, in the same way.': '要关闭的 `Dialog` 的 id，方式相同。',
  'An icon of `@soroe/icons` or of any other set: `<SearchIcon />`.':
    '`@soroe/icons` 或其他图标集的图标，例如 `<SearchIcon />`。',
  'The accessible name and the tooltip.': '无障碍名称和工具提示。',
  'What the `opens` and `closes` of a `Button` name.':
    '`Button` 的 `opens` 和 `closes` 所写的名称。',
  'The whole message, line breaks included.': '完整的消息，包括换行。',
  'For the result of what the user did: a screen reader reads it when it appears.':
    '用于用户操作的结果：出现时屏幕阅读器会朗读。',
  'The label.': '标签。',
  "The language of the label, when it is not the UI's.": '标签的语言，当它与界面语言不同时。',
  '`radiogroup` for radio buttons, `group` for checkboxes.':
    '单选按钮用 `radiogroup`，复选框用 `group`。',
  'The question, for screen readers.': '问题，供屏幕阅读器使用。',
  'Next to each other instead of below.': '横向排列，而不是纵向。',
  'Marks a value that cannot be used, for the eye and for screen readers.':
    '标记不能使用的值，眼睛和屏幕阅读器都能识别。',
  'For JSON and the like: a fixed-width font.': '用于 JSON 等：等宽字体。',
  'Makes it a toggle, with a check mark while it is on.': '让它成为开关，打开时显示对勾。',
  'The shortcut, already formatted for the platform.': '快捷键，已按所在平台的写法。',
  'The `id` of the `Tabs`.': '`Tabs` 的 `id`。',
  'The selected tab, which names the view.': '选中的标签页，它是视图的名称。',
  'What the tabs switch, for screen readers.': '标签页切换的是什么，供屏幕阅读器使用。',
  'Ties the tabs to their `TabPanel`: the same `id` there as `tabs`.':
    '把标签页与 `TabPanel` 关联起来：与那里的 `tabs` 使用同一个 `id`。',
  'Highlights a tool that has no `aria-pressed`: one that opens a menu, while something in it is on.':
    '突出显示没有 `aria-pressed` 的工具：例如打开菜单的工具，当其中有项目开启时。',
  'The accessible name and the tooltip, with the shortcut: `Zoom in [⌥ +]`.':
    '无障碍名称和工具提示，包括快捷键：`Zoom in [⌥ +]`。',
  'On or off, for a tool that stays pressed. Leave it out for one that only does something.':
    '保持按下状态的工具是开还是关。只执行操作的工具请省略。',
  'Below the checkboxes.': '显示在复选框下方。',
  "An item with the value '' resets the choice.": "值为 '' 的项目会重置选择。",
  "Matched against the items' values.": '与各项目的值进行比较。',
  'An icon before the value.': '值前面的图标。',
  'Tooltip, when it says more than the label.': '工具提示，当它比标签说得更多时。',
  'Shows the label before the value, for a tool without an icon.':
    '在值前面显示标签，用于没有图标的工具。',
  'The language and the country: `ja-JP`. They decide the dates, the digits and the direction.':
    '语言和地区：`ja-JP`。它决定日期、数字和书写方向。',
  'Which way it is written. Else as the locale is.': '书写方向。省略时由 `locale` 决定。',
  '`system` follows the setting of the device. Left out it is light, or that of the provider around.':
    '`system` 跟随设备的设置。省略时为浅色，或与外层的 provider 相同。',
  'What the components say themselves, by language: `{ ja }`. Else it is English.':
    '组件自带的文字，按语言传入：`{ ja }`。没有时为英文。',
  'Called when the app changed one with `useUi`, to keep it for the next visit.':
    '用 `useUi` 更改时调用，可以保存下来供下次访问使用。',
  'For a page with a strict Content-Security-Policy: the nonce of its `style-src`.':
    '用于 Content-Security-Policy 较严格的页面：`style-src` 的 nonce。',
  '`false` leaves the styles out, for a page that links `@soroe/ui/styles.css`.':
    '设为 `false` 时不写入样式，用于链接了 `@soroe/ui/styles.css` 的页面。',
  'Draws the control: `(control) => <TextField {...control} name="title" />`.':
    '绘制控件：`(control) => <TextField {...control} name="title" />`。',
  'The id of the control. Left out, it gets one of its own.': '控件的 id。省略时会自动生成。',
  'The word that says it has to be filled in, after the label: `Required`. Not only a `*`.':
    '说明必须填写的文字，显示在标签之后：`Required`。不要只写 `*`。',
  'What to write, before the user gets it wrong.': '在用户出错之前，说明该怎么填写。',
  'Why the value cannot be used, and what to do. It marks the control as invalid.':
    '这个值为什么不能用，以及该怎么办。控件会被标记为无效。',
  'Where it is in the outline: one `1` a page, and none skipped. The size follows from it.':
    '在页面标题结构中的级别。每页一个 `1`，不要跳级。大小由它决定。',
  'The text of the button.': '按钮的文字。',
  '`MenuItem`s and `MenuSeparator`s.': '`MenuItem` 和 `MenuSeparator`。',
  'Shown in place of the label, which becomes the accessible name and the tooltip.':
    '代替标签显示的内容，标签则成为无障碍名称和工具提示。',
  'The side of the button that the list lines up with.': '列表与按钮的哪一侧对齐。',
  'After the text: a `Button` that does something about it, or closes it.':
    '文字之后的内容：用于处理或关闭消息的 `Button`。',
  'Interrupts a screen reader when it appears. Only for what cannot wait.':
    '出现时会打断屏幕阅读器。只用于不能等待的内容。',
  'What is going on, for screen readers.': '正在进行什么，供屏幕阅读器使用。',
  'What is going on, for screen readers. With `text`, it is also shown over the bar.':
    '正在进行什么，供屏幕阅读器使用。有 `text` 时也会显示在进度条上方。',
  'The value in words, shown over the bar beside the label: `12 of 30`, `40%`.':
    '用文字表示的数值，显示在进度条上方、标签旁边：`12 of 30`、`40%`。',
  'Side by side, on to the next line when there is no room.': '横向排列，空间不足时换行。',
  'The space between: tokens.': '间距，取自令牌。',
  'In a row: where what is in it goes. `between` pushes the first and the last to the edges.':
    '横向排列时内容的对齐方式。`between` 会把第一个和最后一个推到两端。',
  'What the rows are, for screen readers.': '这些行是什么，供屏幕阅读器使用。',
  '`<thead>` and `<tbody>`. The first cell of a row is a `<th scope="row">` when it names the row.':
    '`<thead>` 和 `<tbody>`。当一行的第一个单元格是该行的名称时，使用 `<th scope="row">`。',
  'Makes the title a heading, so that screen readers can go from one to the next.':
    '让标题成为真正的标题元素，屏幕阅读器可以逐个跳转。',
  'Of those with the same name, the browser keeps one open.':
    '同名的几个中，浏览器只保持一个打开。',
  'Whether it starts open. The browser opens and closes it.':
    '初始时是否打开。打开和关闭由浏览器完成。',
  'What the fields have in common, or the question that the choices answer.':
    '这些字段的共同点，或选项所回答的问题。',
  'What is wrong with them together. For one field, use the `error` of its `FormField`.':
    '整组的问题。单个字段的问题请用它的 `FormField` 的 `error`。',
  'Turns all of them off.': '禁用其中所有控件。',
  'What the range is of, for screen readers.': '这是什么的范围，供屏幕阅读器使用。',
  "The value in words, with its unit: `(value) => value + ' px'`. Shown, and read.":
    "带单位的文字值：`(value) => value + ' px'`。会显示，也会被朗读。",
  "The names of its two ends: `['From', 'To']`.": "两端的名称：`['From', 'To']`。",
  'How many digits there are.': '数字的位数。',
  'The names of the buttons: `Decrease` and `Increase`.': '按钮的名称：`Decrease` 和 `Increase`。',
  'The name of the button that shows what was typed: `Show password`.':
    '显示已输入内容的按钮的名称：`Show password`。',
  'The name of the button that empties the field: `Clear`.': '清空输入框的按钮的名称：`Clear`。',
  'What is chosen, for screen readers.': '选择的是什么，供屏幕阅读器使用。',
  'The name in the form that is sent.': '在发送的表单中的名称。',
  'What is measured, for screen readers.': '度量的是什么，供屏幕阅读器使用。',
  'The value in words: `3 of 5 GB`. Say there, too, what the color says.':
    '用文字表示的值：`3 of 5 GB`。颜色表达的意思也请写在这里。',
  'Whether it is getting too much, or too little.': '是否过多或过少。',
  'The name of this part of the page: `Breadcrumbs`.': '页面这一部分的名称：`Breadcrumbs`。',
  'From the top to the page itself, which needs no `href`.':
    '从最上层到当前页面。当前页面不需要 `href`。',
  'With more levels than this, those in the middle fold into a button that lists them. At least 2.':
    '层级多于这个数时，中间的层级会折叠成一个列出它们的按钮。最少为 2。',
  'The name of that button: `(count) => count + " more levels"`.':
    '该按钮的名称：`(count) => count + " more levels"`。',
  'Said after the title of a step that is behind: `Done`.':
    '在已完成步骤的标题之后朗读的文字：`Done`。',
  'The page that is shown.': '当前显示的页面。',
  'Pages below it.': '它下面的页面。',
  'The name of this part of the page: `Pages`.': '页面这一部分的名称：`Pages`。',
  'The page that is open, from 1.': '当前打开的页，从 1 开始。',
  'How many there are.': '总页数。',
  'The address of a page. Links work before any client JavaScript, and in a new tab.':
    '某一页的地址。链接在客户端 JavaScript 加载之前就能使用，也能在新标签页中打开。',
  'For the digits of the pages: `ar-EG`. Left out, those of the provider.':
    '用于页码的数字：`ar-EG`。省略时与 provider 相同。',
  'To change the page without loading: it takes the place of following the link.':
    '用于不重新加载就切换页面：它会代替跟随链接。',
  'How many lines of text will be here.': '这里将有几行文字。',
  'Take it out of the `NoticeArea`: its time is over, or the user closed it.':
    '把它从 `NoticeArea` 中移除：时间已到，或用户关闭了它。',
  'The name of the button that closes it: `Close`.': '关闭按钮的名称：`Close`。',
  'How long it stays, in seconds. The time stops while the pointer or the focus is on it.':
    '显示的时间，以秒为单位。指针或焦点在上面时会停止计时。',
  'What the `opens` of a `Button` names.': '`Button` 的 `opens` 所写的名称。',
  'The question, with what it is about: `Delete “Report”?`.':
    '说明针对什么的问题：`Delete “Report”?`。',
  'What happens, and whether it can be undone.': '会发生什么，以及能否撤销。',
  'What the button does, not `OK` or `Yes`: `Delete`.':
    '按钮的作用，不要写 `OK` 或 `Yes`，而是 `Delete`。',
  'The name of the panel.': '面板的名称。',
  'A few words more. Nothing that the user has to know: touch screens may not show it.':
    '补充的几个字。触摸屏可能不显示，所以不要写用户必须知道的内容。',
  'Draws the control: `(control) => <Button {...control}>Save</Button>`.':
    '绘制控件：`(control) => <Button {...control}>Save</Button>`。',
  'The name is written beside it: screen readers do not have to say it twice.':
    '名字就写在旁边：屏幕阅读器不必读两遍。',
  'What it is, for screen readers: a long one is scrolled with the keyboard.':
    '这是什么，供屏幕阅读器使用。较长的内容可用键盘滚动。',
  'Else `Copy`.': '省略时为 `Copy`。',
  'Shown, and said, once it is done: `Copied`.': '完成后显示并朗读的文字：`Copied`。',
  'The least width of a column. As many as fit stand next to each other.':
    '列的最小宽度。能放下几列就并排几列。',
  'What changes in it is read at once. Keep it on the page while it is empty.':
    '内容变化时会立即朗读。为空时也请保留在页面上。',
  'What they are, for screen readers.': '这些是什么，供屏幕阅读器使用。',
  '`tone` colors one of them, as a `Badge`: a label that says a state.':
    '带 `tone` 的项会用和 `Badge` 一样的颜色，用于表示状态的标签。',
  'Before the words, in their color: `<CheckIcon />`.':
    '放在文字前的图标，颜色与文字相同：`<CheckIcon />`。',
  'In the field, before the text: an icon, or a few characters such as `$` or `https://`.':
    '输入框内、文字之前的内容：图标，或 `$`、`https://` 这样的几个字符。',
  'In the field, after the text: a unit such as `kg`, an icon, or a small button.':
    '输入框内、文字之后的内容：`kg` 这样的单位、图标或小按钮。',
  'Makes each of them removable.': '让每一项都可以移除。',
  'The name of the button that removes one: `(title) => "Remove " + title`.':
    '移除按钮的名称：`(title) => "Remove " + title`。',
  'What there is to choose. With `onSearch`, what was found for the words so far.':
    '可选的内容。使用 `onSearch` 时，为按当前文字找到的内容。',
  '`undefined` when the field is emptied.': '输入框被清空时为 `undefined`。',
  'Given by a `FormField`.': '由 `FormField` 提供。',
  'Finds the items elsewhere, such as on a server. Called for each change of the words.':
    '在别处查找，例如服务器。文字每次变化时调用。',
  '`Searching`, while the items are on their way.': '等待项目到达时的文字：`Searching`。',
  "What is said, and shown when there is none: `(count) => count === 0 ? 'No results' : ...`.":
    "朗读的文字，没有结果时也会显示：`(count) => count === 0 ? 'No results' : ...`。",
  'The name of the button that opens the list: `Show the list`.':
    '打开列表的按钮的名称：`Show the list`。',
  'The name of the list of what is chosen: `Chosen`.': '已选内容列表的名称：`Chosen`。',
  'What the `opens` of a `Button` names. For a shortcut of the app, call `showModal()` on it.':
    '`Button` 的 `opens` 所写的名称。要用应用的快捷键打开，请对它调用 `showModal()`。',
  'The name of the field, also shown in it: `Find a command`.':
    '输入框的名称，也显示在其中：`Find a command`。',
  'What is said, and shown when there is none.': '朗读的文字，没有结果时也会显示。',
  'A second line, smaller.': '较小的第二行。',
  'Other words that find it.': '也能用来找到它的其他词。',
  'Its shortcut, written for the platform.': '快捷键，按所在平台的写法。',
  'The ids of what is chosen.': '已选项的 id。',
  'Any number of them. Else choosing one lets the other go.':
    '可以选任意多个。否则选中一个会取消另一个。',
  'The id of what is chosen.': '已选项的 id。',
  'Shown while nothing is chosen: `Choose one`.': '尚未选择时显示的文字：`Choose one`。',
  'Its name in a form that is sent.': '在发送的表单中的名称。',
  'The day that is chosen: `2026-12-22`.': '选中的日期：`2026-12-22`。',
  'The language and the country: `ja-JP`. They say the words, the digits, the day a week begins with, the days off and the calendar. Left out, it is that of the provider, or of the page. Another calendar is asked for as `ja-JP-u-ca-japanese`.':
    '语言和地区：`ja-JP`。它决定文字、数字、一周的第一天、休息日和历法。省略时与 provider 或页面相同。其他历法写作 `ja-JP-u-ca-japanese`。',
  'The first and the last day that can be chosen: `2026-12-22`.':
    '可以选择的第一天和最后一天：`2026-12-22`。',
  'Whether a day cannot be chosen, such as one that is taken.':
    '某一天是否不能选择，例如已被占用。',
  'The day a week begins with, 0 for Sunday. Else as usual in the country.':
    '一周从哪天开始，0 为星期日。省略时按当地的习惯。',
  'For a page that is drawn on a server, which may be a day ahead of the user: see `todayIn`.':
    '用于在服务器上绘制的页面，服务器可能比用户早一天：请看 `todayIn`。',
  'What is special about a day, such as the name of a holiday. It gets a dot, and is written below.':
    '这一天的特别之处，例如节假日的名称。会显示圆点，并写在下方。',
  'While it is typed, one end or both may be missing.': '输入过程中，一端或两端可能没有值。',
  'Called with both ends, in their order.': '以先后顺序传入两端。',
  "What to do, for the first and for the second day: `['Choose the first day', 'Choose the last day']`.":
    "选择第一天和第二天时的说明：`['Choose the first day', 'Choose the last day']`。",
  'Given by a `FormField`, whose label then names every part.':
    '由 `FormField` 提供，它的标签会成为每个部分的名称。',
  'Its name in a form that is sent, with the value as in `value`.':
    '在发送的表单中的名称，值的形式与 `value` 相同。',
  "The names of the parts for screen readers. Else the browser's words in that language.":
    '各部分的名称，供屏幕阅读器使用。省略时使用浏览器在该语言中的说法。',
  "The language and the country that say how the date is typed: `de-DE`. With `-u-ca-` also in which calendar: `ja-JP-u-ca-japanese`. Left out, it is that of the provider. Without either it is the browser's own field.":
    '决定日期输入方式的语言和地区：`de-DE`。加上 `-u-ca-` 还可以指定历法：`ja-JP-u-ca-japanese`。省略时与 provider 相同，两者都没有时为浏览器自带的输入框。',
  "The browser's own field, in the order the user has set, with the picker a phone has for it.":
    '使用浏览器自带的输入框，顺序按用户的设置，在手机上显示系统的选择器。',
  '`bday` lets the browser fill in the birthday.': '使用 `bday` 时，浏览器可以填入生日。',
  'The language and the country that say whether there are 12 or 24 hours. As in `DateField`.':
    '决定使用 12 还是 24 小时制的语言和地区，与 `DateField` 相同。',
  "The browser's own field, as in `DateField`.": '使用浏览器自带的输入框，与 `DateField` 相同。',
  'How far apart the times are, in seconds. Under 60, there are seconds in the field too.':
    '时间的间隔，以秒为单位。小于 60 时，输入框中也会有秒。',
  'As `2026-12-22`. `undefined` while there is no whole date.':
    '形如 `2026-12-22`。没有完整日期时为 `undefined`。',
  'The name of the button that opens the calendar: `Open the calendar`.':
    '打开日历的按钮的名称：`Open the calendar`。',
  "The names of the parts that are typed. Else the browser's words in that language.":
    '各输入部分的名称。省略时使用浏览器在该语言中的说法。',
  "The names of the two fields: `['From', 'To']`.": "两个输入框的名称：`['From', 'To']`。",
  'The first one names the row.': '第一列是行的名称。',
  'The table sorts and filters them by the `value` of a column. For a column without one they are shown as given: sorting and filtering it is up to you, or to your server.':
    '表格按列的 `value` 对它们排序和筛选。没有 `value` 的列按给出的样子显示：排序和筛选由你的应用或服务器完成。',
  'Left out, the table keeps the order the user asks for. `null`: none, and you keep it.':
    '省略时，表格会记住用户要求的顺序。`null`：没有顺序，并由你来保存。',
  'The order at first, while the table keeps it.': '由表格保存顺序时的初始顺序。',
  'Left out, the table keeps what the user filters by.': '省略时，表格会记住用户的筛选。',
  'The filters at first, while the table keeps them.': '由表格保存筛选时的初始筛选。',
  'The language whose order the text is sorted in: `ja`. Left out, it is that of the provider.':
    '文本排序所用的语言：`ja`。省略时用 provider 的语言。',
  'What the column is sorted and filtered by: a text, a number, or a day as `2026-12-22`. With it the table sorts and filters the rows itself. Leave it out when your server does it.':
    '该列排序和筛选所依据的值：文本、数字，或形如 `2026-12-22` 的日期。有了它，表格会自己对行排序和筛选。由服务器完成时请省略。',
  "Puts a filter in its head: for text, for a range of numbers or of days, or a few to tick. `'select'` offers the values that the rows have; `[{ id, title }]` names them yourself.":
    "在列头放一个筛选：文本、数字范围、日期范围，或几个可勾选的选项。`'select'` 列出行中已有的值；`[{ id, title }]` 由你自己命名。",
  'The ids of the chosen rows. With `onSelect`, each row has a checkbox.':
    '已选行的 id。有 `onSelect` 时，每行都有一个复选框。',
  'What went wrong. It picks the drawing, and the words when you give none: `notFound` (404), `forbidden` (403), `signedOut` (401), `serverError` (500), `maintenance` (503), `offline`, `busy` (429) or `loadFailed`.':
    '出了什么问题。它决定插图，以及没有给出文字时显示的文字：`notFound`（404）、`forbidden`（403）、`signedOut`（401）、`serverError`（500）、`maintenance`（503）、`offline`、`busy`（429）或 `loadFailed`。',
  'A code above the title, for those who report it: `404`.':
    '标题上方的代码，给报告问题的人看：`404`。',
  'What happened, in a few words. Left out, the words of the `kind`.':
    '用几个词说明发生了什么。省略时显示 `kind` 的文字。',
  'What to do next. Left out, the words of the `kind`.':
    '接下来该做什么。省略时显示 `kind` 的文字。',
  'The way out: a `Button` that tries again, a link back. Always give at least one.':
    '出口：重试的 `Button`、返回的链接。至少要给一个。',
  'The technical message, for whoever looks into it. It stays folded until asked for.':
    '给排查问题的人看的技术信息。展开之前保持折叠。',
  'The line that opens `details`: `Details`.': '展开 `details` 的那一行文字：`Details`。',
  'In place of the drawing of the `kind`. `null` shows none.':
    '代替 `kind` 的插图。`null` 表示不显示插图。',
  'Where the title is in the outline. `1` for a page of its own, `2` or `3` inside a page.':
    '标题在大纲中的层级。独立的页面用 `1`，页面内部用 `2` 或 `3`。',
  'Smaller, for a part of a page that failed: a card, a panel.':
    '更小的样式，用于页面中失败的一部分，例如卡片、面板。',
  'As high as the window, with the message in the middle: for a page that shows nothing else.':
    '和窗口一样高，文字位于正中：用于不显示其他内容的页面。',
  'The drawing of a kind of error. Only for the eye: the words beside it say what happened.':
    '每种错误的插图。只给眼睛看：发生了什么由旁边的文字说明。',
  'What went wrong, as far as the drawing and the words go.': '出了什么问题。插图和文字由它决定。',
  'Shown when there are no rows: an `Empty`.': '没有行时显示的内容：一个 `Empty`。',
  'There is more: called when the end comes into sight, or when the button is pressed. Add the items that come to the ones that are there. Leave it out once there is no more.':
    '还有更多时传入：末尾进入视野或按下按钮时会被调用。请把到达的项目加到已有的项目后面。没有更多时请省略。',
  'How more is asked for: by itself at the end (`scroll`), or with a button. Take `button` when something follows that has to stay in reach, such as the footer of the page.':
    '如何请求更多：在末尾自动请求（`scroll`），或用按钮。后面有必须够得着的内容（例如页脚）时请用 `button`。',
  'Items are on their way: `true`, or the words to say it with. The ones that are there stay.':
    '项目正在加载：`true`，或用来说明的文字。已有的项目会保留。',
  'Why the items did not come, for the user. The ones that are there stay.':
    '项目没有加载成功的原因，写给用户看。已有的项目会保留。',
  'With `error`: shows a button to try again.': '有 `error` 时，显示重试按钮。',
  'Shown at the end once there is no more: `No more orders`.':
    '没有更多时在末尾显示的内容：`No more orders`。',
  'Draws an item: a line of text, or a row of your own.': '绘制一个项目：一行文字，或你自己的行。',
  'Shown when there are no items: an `Empty`.': '没有项目时显示的内容：一个 `Empty`。',
  'Its title becomes a button that sorts by it.': '它的标题会成为按该列排序的按钮。',
  'For numbers: at the end, so that the digits stand under each other.':
    '用于数字：靠末端对齐，让各位数字上下对齐。',
  'What is in it, for screen readers.': '里面是什么，供屏幕阅读器使用。',
  'The ids of the items that are open.': '已展开项目的 id。',
  'No line around it until it is pointed at: for a bar, a row, or beside a more important one.':
    '指向它之前不显示边框。用在工具条、行里，或更重要的按钮旁边。',
  '`s` for rows and narrow bars.': '在行里或窄的工具条里用 `s`。',
  'Gets what is open then, and the item that was opened or closed. Without it, all stays as it is.':
    '接收操作后展开的项目，以及被展开或关闭的项目。省略时无法展开或关闭。',
  'Whether a letter leads to the next item that starts with it. Not where letters are shortcuts.':
    '输入字母时，是否跳到下一个以它开头的项目。字母用作快捷键的地方请设为 `false`。',
  'Draws the content of a row, in place of the arrow, the icon and the title. A link or a button in it does its own work: Enter on the row presses the first one. Keep the function the same while nothing changes, and the rows are not drawn again.':
    '代替箭头、图标和标题来绘制行的内容。其中的链接和按钮各自工作，在行上按 Enter 会按下第一个。内容没有变化时传入同一个函数，就不会重新绘制各行。',
  'The id of what names a row, when `children` puts more in it than its name.':
    '给行命名的元素的 id。用 `children` 在行里放入名称以外的内容时使用。',
  'An item was pressed, or Enter or Space on it.': '点击了某个项目，或在上面按了 Enter 或空格。',
  'The id of the chosen item.': '已选项目的 id。',
  'What is in it. An empty list is a folder with nothing in it.':
    '里面的内容。空列表表示一个空文件夹。',
  'The height of each item, in pixels. All of them have the same.':
    '每一项的高度，以像素为单位。所有项目相同。',
  'The height of the part that shows, in pixels.': '可见部分的高度，以像素为单位。',
  'What the color is for, for screen readers.': '颜色的用途，供屏幕阅读器使用。',
  'As `#5b5bd6`.': '形如 `#5b5bd6`。',
  "The names of the parts: `{ h: 'Hue', s: 'Saturation', v: 'Brightness', hex: 'Hex' }`.":
    "各部分的名称：`{ h: 'Hue', s: 'Saturation', v: 'Brightness', hex: 'Hex' }`。",
  'For the digits that screen readers hear: `ar-EG`.': '用于屏幕阅读器朗读的数字：`ar-EG`。',
  'Colors to take at once, such as those of the brand.': '可以直接选用的颜色，例如品牌色。',
  'What to put in it: `Drop pictures here, or choose them`.':
    '要放入什么：`Drop pictures here, or choose them`。',
  'More about it, such as the kinds and the size.': '更多说明，例如类型和大小。',
  'As in HTML: `image/*,.pdf`.': '与 HTML 相同：`image/*,.pdf`。',
  'Files that were dropped and that `accept` does not take. Say so, with a `Notice`.':
    '放入的文件中 `accept` 不接受的那些。请用 `Notice` 告知用户。',
  'Called with all of them, in the new order.': '以新的顺序传入所有项目。',
  'The name of the handle: `(title) => "Move " + title`.':
    '手柄的名称：`(title) => "Move " + title`。',
  'Said after a move: `(title, place, count) => title + ", " + place + " of " + count`.':
    '移动后朗读的文字：`(title, place, count) => title + ", " + place + " of " + count`。',
  'At the end of each row, where they stay while the text wraps: a button, a menu.':
    '放在每一行末端的内容：按钮、菜单。文字换行时，它们仍留在末端。',
  'As wide as the place it is in, such as a phone. Else as wide as its days.':
    '占满所在位置的宽度，例如在手机上。省略时，宽度与日期的排列一致。',
  'What shows of an item. Else its title.': '项目的显示内容。省略时显示标题。',
  '`s` for rows and narrow bars, `l` for the main thing on a page and for fingers.':
    '`s` 用于行和窄栏，`l` 用于页面上最重要的内容和手指操作。',
  "Another color than the app's accent. The text on it is black or white by itself. With it, `style` has to be an object.":
    '不同于应用主色的颜色。上面的文字会自动变为黑色或白色。一起使用的 `style` 必须是对象。',
  'For its place on the page, such as the width.': '用于在页面中的位置，例如宽度。',
  "The app's own colors, corners and fonts: `{ accent: { light: '#0f7b4d', dark: '#5fd39f' } }`. The text on a color and the pale one behind text come with it. A provider inside keeps them.":
    "应用自己的颜色、圆角和字体：`{ accent: { light: '#0f7b4d', dark: '#5fd39f' } }`。颜色上的文字和文字背后的浅色会随之得出。内部的 provider 会继承它们。",
  "A button in it, such as `{ label: 'Undo', onPress: undo }`. The toast then stays until it is closed.":
    "其中的按钮，例如 `{ label: 'Undo', onPress: undo }`。有按钮时，会一直显示到被关闭。",
  'At the end of the bar: a theme switch, a menu of the account.':
    '顶部栏末尾的内容，例如主题切换或账户菜单。',
  'Goes to another page of the app without loading it: `navigate={router.push}`. It gets the `href` of the links in it. Those to other sites, to a new tab or with `rel="external"` stay with the browser.':
    '不重新加载就前往应用的另一个页面：`navigate={router.push}`。它会收到内部链接的 `href`。指向其他网站、在新标签页中打开或带有 `rel="external"` 的链接仍由浏览器处理。',
  'How long it stays, in seconds.': '显示多久，单位为秒。',
  'How wide the content gets: 400px for a sign-in, 720px for a form or a text, 1100px, or all there is.':
    '内容的最大宽度：登录页 400px，表单或文章 720px，此外还有 1100px 和占满全部宽度。',
  'In the middle of the window, for a page with one small thing on it.':
    '放在窗口中央，用于只有一个小东西的页面。',
  'Its name in a form that is sent, with the `id` of what is chosen.':
    '发送表单时的名称，值是所选项的 `id`。',
  'Keeps it on one line. For short values, which a narrow window would break, Japanese ones most of all.':
    '保持在一行。用于在窄窗口中会被折断的短值，中文和日文尤其如此。',
  'Left out, the browser keeps it: read it from the form, and start it with `defaultChecked`.':
    '不写时由浏览器保存状态：从表单中读取，初始状态用 `defaultChecked` 设置。',
  'Sends a form instead: the address it is posted to, which works without client JavaScript, or in React a server action.':
    '改为发送表单：写提交的地址时，没有客户端 JavaScript 也能使用；在 React 中也可以是服务器操作。',
  "The address of a page: `(page) => '/orders?page=' + page`, or `/orders?page={page}`, which a server component can give too. Links work before any client JavaScript, and in a new tab.":
    "每一页的地址：`(page) => '/orders?page=' + page`，或服务器组件也能传递的 `/orders?page={page}`。链接在客户端 JavaScript 加载之前就能使用，也能在新标签页中打开。",
  'The id of a `Dialog` or a `Drawer` to open, as in `Button`.':
    '要打开的 `Dialog` 或 `Drawer` 的 id，与 `Button` 相同。',
  'The id of a `Dialog` to open, as in `Button`.': '要打开的 `Dialog` 的 id，与 `Button` 相同。',
  'The id of one to close.': '要关闭的那个的 id。',
  'The name of the app, at the start of the bar on top.': '应用的名称，显示在顶部栏的开头。',
  "The names of the two fields in a form that is sent: `['from', 'to']`.":
    "发送表单时两个字段的名称：`['from', 'to']`。",
  'The page itself.': '页面的内容。',
  'Beside the content, at the end: the details of what is chosen, settings, the headings of the page, a chat. A button in the bar closes and opens it. On a small screen it is in a `Drawer`.':
    '显示在内容旁边的末端一侧：所选项的详情、设置、页面的标题列表、聊天等。栏里的按钮可以关闭和打开它。在小屏幕上它放进 `Drawer`。',
  'What `aside` is, for its button, for screen readers and for the drawer: `Details`.':
    '`aside` 的名称，供它的按钮、屏幕阅读器和 `Drawer` 的标题使用。例如 `Details`。',
  'Whether `aside` is open, where the app keeps that: with `onAsideOpenChange`.':
    '`aside` 是否打开。由应用自己保存时，与 `onAsideOpenChange` 一起使用。',
  'Whether it is open at first, where the app does not keep that. Open unless this is `false`.':
    '应用不自己保存时，最初是否打开。不是 `false` 就是打开的。',
  'The edge of `aside` can be dragged, and moved with the arrow keys: from 240px to 640px.':
    '可以拖动 `aside` 的边缘，或用方向键移动它，在 240px 到 640px 之间改变宽度。',
  'How wide `aside` is, in px, where the app keeps that: with `onAsideWidthChange`.':
    '`aside` 的宽度（px）。由应用自己保存时，与 `onAsideWidthChange` 一起使用。',
  'How wide it is at first: 320px.': '最初的宽度。不写时为 320px。',
  'The button of the menu is in a wide window too, and hides the pages and shows them again. With `rail` they are not hidden but become a narrow row of icons: give every item of the `NavList` an `icon`.':
    '菜单按钮在宽窗口中也会出现，按下它可以隐藏页面列表，再按一次则恢复。用 `rail` 时不隐藏，而是收成一列只有图标的窄栏：请给 `NavList` 的每一项加上 `icon`。',
  'The edge of the pages can be dragged, and moved with the arrow keys: from 180px to 480px.':
    '可以拖动页面列表的边缘，或用方向键移动它，在 180px 到 480px 之间改变宽度。',
  'How wide the pages are, in px, where the app keeps that: with `onNavWidthChange`.':
    '页面列表的宽度（px）。由应用自己保存时，与 `onNavWidthChange` 一起使用。',
  'How wide they are at first: 220px.': '最初的宽度。不写时为 220px。',
  'The name of the list, for screen readers: `Pages`.':
    '列表的名称，供屏幕阅读器使用。例如 `Pages`。',
  'Only the icons, with the titles as their names and tooltips, and without the pages below others. An item without an icon shows its first letter. Inside an `AppLayout` that folds its pages (`navCollapsible="rail"`) this happens by itself.':
    '只显示图标。标题成为图标的名称和提示，下一级的页面不显示。没有图标的项显示标题的第一个字。在会收起页面列表的 `AppLayout`（`navCollapsible="rail"`）中，会自动变成这种形式。',
  'The few main pages, as a `BottomNav`: a bar at the bottom of a narrow window, as phone apps have it. A wide window does not show it, so the same pages belong in `nav` too.':
    '几个主要页面（`BottomNav`）：像手机应用那样，在窄窗口的底部显示为一条栏。宽窗口不显示它，所以同样的页面也要放进 `nav`。',
  "A link at the start of the bar that goes one level up: `{ href: '/orders', label: 'Orders' }`.":
    "放在栏开头、回到上一级的链接：`{ href: '/orders', label: 'Orders' }`。",
  'One or two words: it is always shown below the icon.': '一两个词：始终显示在图标下面。',
  'The name of this part of the page: `Main pages`.': '页面这一部分的名称：`Main pages`。',
  'Two to five places: more do not fit a phone.': '两到五个：再多手机上就放不下了。',
  'The pages, as a `NavList`: at the side, and on a small screen in a `Drawer` behind a button.':
    '页面列表（`NavList`）：显示在侧边，在小屏幕上则收进由按钮打开的 `Drawer`。',
  'What it does is going on: it turns, and another press does nothing. It keeps the focus, which a `disabled` one loses.':
    '正在执行：显示转动的标记，再次按下不会有任何作用。与 `disabled` 不同，它会保留焦点。',
  'What the form sends along, as hidden fields.': '随表单一起发送的内容，写成隐藏字段。',
  'A few words in bold above the text, when the text is longer than a sentence.':
    '文字上方加粗的几个词。内容超过一句话时使用。',
  'Shows a button to close it, and is called when it is pressed. The app takes the notice away: leave it out for what has to stay until it is solved.':
    '传入后会显示关闭按钮，按下时被调用。通知由应用移除；必须留到问题解决为止的通知不要传。',
  'Shows a button to close it, and is called when it is pressed. The app takes the notice away: leave it out for what has to stay until it is solved. Take it out of the `NoticeArea`: its time is over, or the user closed it.':
    '会显示关闭按钮，按下时被调用。在这里把它从 `NoticeArea` 中移除；时间已到时也会调用。',
  'A drawing above the words: `<SearchIcon />`. It says nothing by itself.':
    '文字上方的图标，例如 `<SearchIcon />`。它本身不表达任何意思。',
  'What is missing, in a few words: `No results`.': '用几个词说明缺少什么，例如 `No results`。',
  'Why, or how to get something here. Alone, it is the whole message.':
    '原因，或者怎样才能有内容。只传它时，它就是全部信息。',
  'Below the words: the `Button` that brings the first thing here.':
    '放在文字下方：用来添加第一项内容的 `Button`。',
  'What the box holds, in bold at its top. With `level` it is a heading.':
    '盒子里是什么，以粗体显示在顶部。加上 `level` 后成为标题。',
  'Makes the title a heading, so that screen readers can go from one card to the next.':
    '把标题变成标题元素，屏幕阅读器可以从一张卡片跳到下一张。',
  'Beside the title, at the end of its line: a `Button`, a `Badge`.':
    '放在标题行的末尾：`Button`、`Badge` 等。',
  'Below a line at the bottom: what goes on from here, or when it was changed.':
    '放在底部分隔线下方：后续的操作，或修改的时间。',
  'The picture. Without one, or when it cannot be loaded, the first letters of the name show.':
    '图片。没有或无法加载时，显示名字的首字母。',
  '`s` for a row of a table or a line of text, `xl` for the page of a person.':
    '`s` 用于表格的行或文字行内，`xl` 用于个人的页面。',
  'With corners: a team, a project or a company, where a circle is a person.':
    '带角的形状：用于团队、项目或公司，圆形则表示人。',
  'Who they are, for screen readers: `Members`.': '这些人是谁，供屏幕阅读器使用，例如 `Members`。',
  'The people, the most important first.': '人员列表，最重要的排在前面。',
  'How many are shown. The rest is a number: `+3`.': '显示多少人。其余的显示为数字，例如 `+3`。',
  'What the buttons have in common, for screen readers: `Text style`.':
    '这些按钮的共同用途，供屏幕阅读器使用，例如 `Text style`。',
  '`Button`s, `ButtonLink`s, `ToggleButton`s or a `MenuButton`.':
    '放入 `Button`、`ButtonLink`、`ToggleButton` 或 `MenuButton`。',
  'For its place on the page.': '用于它在页面中的位置。',
  'Width by height: `16 / 9`, `1`.': '宽除以高，例如 `16 / 9`、`1`。',
  'One picture, video, map or frame. It fills the box, and is cut where it does not fit.':
    '一张图片、一个视频、地图或框架。它会填满盒子，放不下的部分被裁掉。',
  'The text, as plain text.': '文字内容，纯文本。',
  'What was looked for: one word or several. Upper and lower case are the same.':
    '搜索的词，一个或多个。不区分大小写。',
  'What is rated, for screen readers: `Your rating`.':
    '评的是什么，供屏幕阅读器使用，例如 `Your rating`。',
  'How many stars are chosen. In a view that only shows it, halves and the like are drawn too.':
    '选中了几颗星。仅供显示时，半颗星之类的值也会画出。',
  'The stars it starts with, where the browser keeps the value: a form without client JavaScript.':
    '初始的星数，用于由浏览器保存值的场合：没有客户端 JavaScript 的表单。',
  'How many stars there are.': '一共有几颗星。',
  'The name it is sent under in a form. Without one it is not sent.':
    '在表单中提交时使用的名称。没有则不会提交。',
  'Only shows a rating, as one picture with its value in words.':
    '只显示评分：作为一张图，并用文字给出数值。',
  'The moment: a `Date`, a time in milliseconds, or text that `Date` reads (ISO 8601).':
    '时刻：`Date`、毫秒数，或 `Date` 能读取的文字（ISO 8601）。',
  "The moment to count from. With it the words never change by themselves, and a server writes the same as the browser. Without it, the browser's clock is used and the words keep up with it.":
    '起算的时刻。传入后文字不会自行变化，服务器与浏览器写出的内容相同。不传则使用浏览器的时钟，文字随时间更新。',
  'Left out, the language of the provider or of the page.': '省略时使用 provider 或页面的语言。',
  'What the number is: `Orders today`.': '这个数字是什么，例如 `Orders today`。',
  "The number, already in the form of the reader's country: `1,204`, `¥3,400`.":
    '数字，已按读者所在国家的格式写好，例如 `1,204`、`¥3,400`。',
  'The number it was before, smaller and in front of `value`: from `3.6 hours` to `11.5 hours`.':
    '之前的数字，以较小的字显示在 `value` 前面：从 `3.6 hours` 到 `11.5 hours`。',
  '`l` is for the one number that a page is about.': '`l` 用于整个页面最重要的那一个数字。',
  'How it changed, in words that say the direction themselves: `12% more than last week`.':
    '变化情况，文字本身要说明方向，例如 `12% more than last week`。',
  'An arrow in front of `change`. It is not read: the words say it.':
    '`change` 前面的箭头。不会被读出：方向由文字说明。',
  'Whether the change is good or bad. Up is not always good, so it is yours to say.':
    '变化是好是坏。上升不一定是好事，所以由你来决定。',
  'Small, below everything: where the number comes from, or when.':
    '显示在最下方的小字：数字的来源或时间。',
  'What the list is of, for screen readers: `History of the order`.':
    '这是什么的列表，供屏幕阅读器使用，例如 `History of the order`。',
  '`TimelineItem`s, in the order they happened or will happen.':
    '按发生或将要发生的顺序放入 `TimelineItem`。',
  'Tells the events apart.': '用来区分各个事件。',
  'When it happened, as a clock on the wall shows it: `2026-12-22T09:30`. A day alone has no time.':
    '发生的时间，按墙上时钟显示的写法：`2026-12-22T09:30`。只写日期则不显示时间。',
  'The `key` of one of `kinds`: it gives the dot its color and shape.':
    '`kinds` 中某一项的 `key`，决定圆点的颜色和形状。',
  'How large the dot is. Say in `title` what makes it large: the size is for the eye.':
    '圆点的大小。大小是给眼睛看的，请在 `title` 中写明为什么大。',
  'What is under `kind` in the events of this kind.': '这一类事件的 `kind` 中的值。',
  'Its name, above the rows and at each event.': '名称，显示在各行上方以及每个事件旁。',
  'The color of its dots.': '圆点的颜色。',
  'A filled dot or a ring, so that the color is not the only sign.':
    '实心圆点或圆环，这样颜色就不是唯一的标志。',
  'Tells the periods apart.': '用来区分各个时段。',
  'What went on: `Outage`.': '持续的情况：`Outage`。',
  'When it began: `2026-12-22T09:40`, or a whole day, `2026-12-22`.':
    '开始时间：`2026-12-22T09:40`，或整天 `2026-12-22`。',
  'When it ended. A whole day is the last one it was on. Left out, it still goes on.':
    '结束时间。写日期时，表示持续到那一天结束。省略则表示仍在继续。',
  'The color of the band. Left out, `danger`.': '色带的颜色。省略时为 `danger`。',
  'What the list is of, for screen readers: `Events of the server`.':
    '列表的内容，供屏幕阅读器使用：`Events of the server`。',
  'What happened, in any order.': '发生的事件，顺序不限。',
  'What a row stands for.': '一行代表的时间单位。',
  'The kinds of events, with their names, colors and shapes.': '事件的种类，包括名称、颜色和形状。',
  'What went on for a while: a band beside the rows.': '持续一段时间的情况，显示为行旁边的色带。',
  'The first time to show, even if nothing happened: `2026-12-22T00:00`. Left out, the first event or period.':
    '开始显示的时间，即使没有事件也会显示：`2026-12-22T00:00`。省略时从第一个事件或时段开始。',
  'The last time to show. The hour or day it is in is still there. Left out, the last event or end of a period.':
    '显示到的时间，包含该时间所在的小时或日期。省略时到最后一个事件或时段结束为止。',
  'Instead of the rows when there are none.': '没有任何行时显示的内容。',
  'What happened, in a few words.': '用几个词说明发生了什么。',
  'When, as text: a `RelativeTime`, a date.': '时间，以文字表示：`RelativeTime` 或日期。',
  'In the dot on the line: `<CheckIcon />`. It says nothing by itself.':
    '线上圆点中的图标，例如 `<CheckIcon />`。它本身不表达任何意思。',
  'The color of the dot. Never the only sign: the title says the same.':
    '圆点的颜色。不能是唯一的标志：标题要表达同样的意思。',
  'More about it, below the title.': '标题下方的详细说明。',
  '`l` has room for a few characters in its middle.': '`l` 的中间可以写几个字符。',
  'In the middle of an `l` one, for the eye: `70%`. Screen readers get the value itself.':
    '显示在 `l` 中间、给眼睛看的文字，例如 `70%`。屏幕阅读器得到的是数值本身。',
  'A preview of what the link leads to: a person, a page. Nothing that is only here, and nothing to press: a touch screen does not show it, and a screen reader goes on to the link.':
    '链接所指内容的预览：一个人、一个页面。不要放只在这里才有的内容，也不要放可点击的东西：触摸屏不会显示它，屏幕阅读器会直接进入链接。',
  'The side of the link that the card lines up with.': '卡片与链接的哪一侧对齐。',
  'The link, or the name that the card says more about.': '链接，或者卡片要进一步说明的名称。',
  'What the actions are for, for screen readers: `Actions for the file`.':
    '这些操作针对什么，供屏幕阅读器使用：`Actions for the file`。',
  'What the menu belongs to: a row, a card, a picture.':
    '菜单所属的对象：一行、一张卡片、一张图片。',
  'The choice, in a few words.': '用几个词说明选项。',
  'What choosing it means: a price, what comes with it.': '选择它意味着什么：价格、附带的内容。',
  'Before the words: an icon, a picture.': '放在文字前面：图标、图片。',
  '`circle` for a face or an icon, `box` for a picture or a card. Left out, lines of text.':
    '`circle` 用于头像或图标，`box` 用于图片或卡片。省略时为文字行。',
  'Of a `circle` or a `box`, in any CSS length: `40px`, `100%`. A circle is as high as it is wide.':
    '`circle` 或 `box` 的宽度，可用任何 CSS 长度：`40px`、`100%`。圆形的高度与宽度相同。',
  'Of a `box`.': '`box` 的高度。',
  'A tab with `disabled` is in the row, and can be neither chosen nor reached with the keys.':
    '带 `disabled` 的标签页仍在这一行中，但不能选择，也不能用按键到达。',
  'What the text is, for screen readers: `Title`.': '这段文字是什么，供屏幕阅读器使用：`Title`。',
  'Told the new text on Enter and when the focus leaves the field. Not on Escape, nor when nothing changed.':
    '按 Enter 或焦点离开输入框时，会收到新的文字。按 Escape 或没有改动时不会调用。',
  'Shown while there is no text: `Add a title`.': '没有文字时显示的内容：`Add a title`。',
  'The name of the button that starts it: `(label) => "Edit " + label`.':
    '开始编辑的按钮的名称：`(label) => "Edit " + label`。',
  'What the handle resizes, for screen readers: `Sidebar`.':
    '这条线调整的那部分的名称，供屏幕阅读器使用：`Sidebar`。',
  'How much of the room the first part takes, in percent.': '第一部分所占的空间，用百分比表示。',
  'The least and the most the first part takes, in percent.':
    '第一部分所占空间的下限和上限，用百分比表示。',
  'One part above the other.': '两个部分上下排列。',
  'The first part: at the start, or at the top.': '第一部分：在起始一侧，或在上方。',
  'The second part, which takes the rest.': '第二部分，占据其余空间。',
  'The chosen time, as `09:30` in every language. Left out, the list keeps it itself.':
    '选中的时间，在任何语言中都是 `09:30` 的形式。不传时由列表自己保存。',
  'The time that is chosen at first, where the app does not keep it.':
    '一开始选中的时间，用于应用不保存值的情况。',
  'The first and the last time of the list: `09:00`, `18:00`.':
    '列表中的第一个和最后一个时间：`09:00`、`18:00`。',
  'How far apart the times are, in minutes.': '时间之间的间隔，以分钟为单位。',
  'Shown while no time is chosen: `Choose a time`. Without it, the first time is chosen.':
    '未选择时间时显示的文字：`Choose a time`。不传时会选中第一个时间。',
  'The language and the country that say whether there are 12 or 24 hours.':
    '决定使用 12 小时制还是 24 小时制的语言和国家。',
  'Given by a `FormField`, whose label then names both lists.':
    '由 `FormField` 传入，它的标签会成为两个列表的名称。',
  'The chosen month, as `2026-03` in every language. Undefined while one of the two is not chosen.':
    '选中的月份，在任何语言中都是 `2026-03` 的形式。月份和年份有一个未选时为 undefined。',
  'The first and the last month to choose: `2020-01`, `2030-12`. Their years are the list of years.':
    '可选的第一个和最后一个月份：`2020-01`、`2030-12`。年份列表就是这两个年份之间的年份。',
  'The language that says the names of the months, and whether the year comes first.':
    '决定月份名称以及年份是否在前的语言。',
  'Only an item that holds no others can be chosen. One that does opens and closes.':
    '只能选择不包含其他项的项。包含其他项的项只会展开和收起。',
  'Shown while nothing is chosen: `Choose a folder`.': '未选择时显示的文字：`Choose a folder`。',
  'The tree to choose from. An item with `children` holds others.':
    '可供选择的树。带有 `children` 的项包含其他项。',
  'What is on it, for screen readers.': '上面放的是什么，供屏幕阅读器朗读。',
  'From the first step to the last.': '从第一步到最后一步的各列。',
  'The cards of all columns. Those of one column are in their order.':
    '所有列的卡片。同一列的卡片按此顺序排列。',
  'Called with all cards, the moved one in its new column and place, and with where that is.':
    '调用时传入全部卡片（被移动的那张已在新的列和位置），以及这个位置。',
  'The buttons that take a card to another column: `(column) => "Move to " + column`.':
    '把卡片移到另一列的按钮的名称：`(column) => "Move to " + column`。',
  'Said after a move: `(title, column, place, count) => title + ", " + column + ", " + place + " of " + count`.':
    '移动后朗读的文字：`(title, column, place, count) => title + ", " + column + ", " + place + " of " + count`。',
  'What shows of a card. Else its title.': '卡片上显示的内容。没有时显示标题。',
  'A cell was changed: put the text into the row, or refuse it by leaving the row as it is.':
    '单元格被修改时调用：把文字放进行里；让行保持原样即可拒绝修改。',
  'The text of the cell: what is edited, and what is handed back changed.':
    '单元格的文字：被编辑的和修改后传回的都是它。',
  'What shows of it while it is not edited, such as a `Badge`. Else the text.':
    '未编辑时显示的内容，例如 `Badge`。没有时显示文字。',
  'How it is edited: as text, as a number, or as one of a few (`[{ id, title }]`, where `value` gives the id). Without it the cells are only read.':
    '编辑方式：文字、数字，或几个选项之一（`[{ id, title }]`，此时 `value` 返回 id）。没有时单元格只读。',
  'Whose schedule it is, for screen readers.': '这是谁的日程表，供屏幕阅读器朗读。',
  'A day that is shown, `2026-12-22`: with its month, with its week, or alone.':
    '要显示的日期，如 `2026-12-22`：显示它所在的月、所在的周，或只显示这一天。',
  'With it, there is a switch between the views, and the number of a day leads to that day.':
    '有它时会出现视图切换，按日期的数字会进入那一天。',
  'A press on an event: open it, in a `Dialog` for one.':
    '按下日程时调用：打开它，例如用 `Dialog`。',
  'A press on the button of a day, or on a free hour: add an event at these times, or ask for the rest first.':
    '按下某一天的按钮或空闲的时间时调用：在这些时间添加日程，或先询问其余内容。',
  'The language and the country: the words, the day a week begins with, 12 or 24 hours.':
    '语言和国家：决定文字、一周从星期几开始、12 小时制还是 24 小时制。',
  'The time it is, `2026-12-22T09:30`: a line marks it in the hours. Without it there is no line.':
    '现在的时刻，如 `2026-12-22T09:30`：在时间中用一条线标出。没有时不画线。',
  'The first and the last hour of a day that always show. Events outside them add their hours.':
    '一天中始终显示的第一个和最后一个小时。这之外有日程时，也会显示那些小时。',
  'How many events of a day the month shows before it counts the rest.':
    '月视图中一天显示多少个日程，其余的只显示数量。',
  '`Previous month`, or week, or day.': '`Previous month`，或上一周、前一天。',
  '`Next month`, or week, or day.': '`Next month`，或下一周、后一天。',
  'The name of the switch between the views: `View`.': '视图切换的名称：`View`。',
  'The button of a day that adds an event: `(day) => "Add on " + day`.':
    '在某一天添加日程的按钮的名称：`(day) => "Add on " + day`。',
  'The events of a day that the month does not show: `(count) => count + " more"`.':
    '月视图中未显示的日程的说法：`(count) => count + " more"`。',
  '`2026-12-22T09:30`, as the clock on the wall shows it, or `2026-12-22` for whole days. Both ends are written the same way.':
    '`2026-12-22T09:30`，按墙上时钟显示的样子写；全天的日程写成 `2026-12-22`。开始和结束用同一种写法。',
  'When it is over. For whole days the last of them.': '结束的时间。全天的日程则是最后一天。',
  'What the chart shows, in a few words: its name for screen readers, and the caption of its table.':
    '用几个词说明图表展示什么：它是读屏软件读出的名称，也是表格的标题。',
  'One row for each place along the horizontal axis, in order.':
    '横轴上的每个位置一行，按顺序排列。',
  "The key of the name of a row: `day` for `{ day: 'Mon', orders: 12 }`.":
    "存放行名称的键：对 `{ day: 'Mon', orders: 12 }` 来说是 `day`。",
  'What is drawn: for each series the key of its numbers, and its name.':
    '要画的内容：每个系列写出存放其数值的键和它的名称。',
  "How numbers are written: options of `Intl.NumberFormat` such as `{ style: 'percent' }`, or a function.":
    "数值的写法：`Intl.NumberFormat` 的选项（如 `{ style: 'percent' }`），或一个函数。",
  'Where the value axis starts. Left out, at zero, or below it when there are negative numbers.':
    '数值轴的起点。省略时从零开始；有负数时从零以下开始。',
  'Where the value axis ends. Left out, at a round number above the largest value.':
    '数值轴的终点。省略时取大于最大值的一个整齐的数。',
  'The height of the plot in pixels, without the legend and the names. Left out, 200.':
    '绘图区的高度（像素），不含图例和名称。省略时为 200。',
  'The names of the series above the plot. Left out, they are there when there are two or more.':
    '绘图区上方的系列名称。省略时，有两个或更多系列才显示。',
  '`false` takes away the link that opens the numbers as a table. Screen readers get the table either way.':
    '`false` 会去掉以表格打开数值的链接。无论哪种情况，读屏软件都能得到表格。',
  'The heading of the first column of the table: what `x` is, such as `Day`.':
    '表格第一列的表头：说明 `x` 是什么，例如 `Day`。',
  'The words of the link to the table. Left out: "Data table", in English, Japanese or Chinese.':
    '打开表格的链接文字。省略时为“Data table”，以英语、日语或中文显示。',
  'A locale for the numbers, such as `de-DE`. Left out, that of `UiProvider`, then of the page.':
    '数值使用的区域设置，例如 `de-DE`。省略时用 `UiProvider` 的，其次用页面的。',
  'The series of a row on top of each other, as parts of one bar, instead of side by side.':
    '一行中的各系列不并排，而是作为一根柱子的各部分叠在一起。',
  'A light fill from each line down to zero. Best with one series: fills of several hide each other.':
    '从每条线向下到零的浅色填充。最适合单个系列：多个系列的填充会互相遮挡。',
  'What the line says, in words, for screen readers: `Orders, last 12 weeks: up from 120 to 176`. Nothing else of it is read.':
    '用文字写出这条线表达的内容，供读屏软件使用：`Orders, last 12 weeks: up from 120 to 176`。除此之外什么都不会被读出。',
  'The numbers in order, the newest last. `null` leaves a gap.':
    '按顺序排列的数值，最新的在最后。`null` 处留出空缺。',
  'One of the eight chart colors by its number, or any CSS color. Left out, the first.':
    '用编号指定 8 种图表颜色之一，或任意 CSS 颜色。省略时为第 1 种。',
  'A light fill under the line.': '线下方的浅色填充。',
  'The Markdown: CommonMark with the tables, task lists, ~~strikethrough~~ and bare links of GitHub.':
    'Markdown 文本：CommonMark，加上 GitHub 的表格、任务列表、~~删除线~~和不加标记的链接。',
  'The level a `#` gets in a page that has its own `<h1>`: with `2`, `#` is an `<h2>`. None goes past `<h6>`.':
    '在已有自己的 `<h1>` 的页面中，`#` 得到的级别：为 `2` 时，`#` 是 `<h2>`。不会超过 `<h6>`。',
  'Every line end in a paragraph is a line break, as in a comment on GitHub or a chat.':
    '段落中的每个换行都是换行，就像 GitHub 的评论或聊天中那样。',
  '`false` loads no pictures: each is a link with its description. For a text from a stranger, who would learn who opened it.':
    '`false` 不加载任何图片：每张图片都是带有其描述的链接。用于陌生人写的文本，否则对方会知道谁打开了它。',
  'Links open in a new tab.': '链接在新标签页中打开。',
  'With it, events are moved: dragged with a mouse, or with Shift and an arrow key. Called with the event and its new times, as long as before: put them into the event, or leave it to refuse.':
    '有它时日程可以移动：用鼠标拖动，或按 Shift 和方向键。调用时传入日程和它的新时间（长度不变）：把新时间放进日程；让日程保持原样即可拒绝。',
  'With it, events are made longer or shorter: at their lower edge with a pointer, or with Alt, Shift and an arrow key. Called with the event and its new times, which begin as before.':
    '有它时日程可以变长或变短：用指针拖动下边缘，或按 Alt、Shift 和方向键。调用时传入日程和它的新时间，开始时间不变。',
  'Said after an event was moved or changed its length: `(title, when) => title + ", " + when`.':
    '移动日程或改变长度后朗读的文字：`(title, when) => title + ", " + when`。',
  'Said after a move: `(title, when) => title + ", " + when`.':
    '移动后朗读的文字：`(title, when) => title + ", " + when`。',
  'What the code is, for screen readers: `The example with a loop`.':
    '代码的说明，供屏幕阅读器使用：`The example with a loop`。',
  'The JavaScript to run. `await` works at the top, `return` gives a value back, and so does a single expression such as `1 + 1`. TypeScript is not JavaScript: it does not run.':
    '要运行的 JavaScript。最外层可以使用 `await`，用 `return` 返回值；只有一个表达式（如 `1 + 1`）时返回它的值。TypeScript 不是 JavaScript，不能运行。',
  'Variables for the code, by name. They are copied (`structuredClone`): no functions, no elements.':
    '交给代码的变量，按名称书写。它们会被复制（`structuredClone`）：不能传函数和元素。',
  "The HTML of the page the code runs in, `''` for an empty one. The page is shown. Without it the code runs in a worker: there is no `document`, and an endless loop can always be ended. Scripts and `onclick` in the HTML do not run, only `code` does.":
    "代码所在页面的 HTML，空页面写 `''`。这个页面会显示出来。没有它时代码在 Worker 中运行：没有 `document`，无限循环随时可以结束。HTML 中的脚本和 `onclick` 不会运行，只有 `code` 会。",
  'The height of that page, in pixels or as any CSS length.':
    '该页面的高度，像素数或任意 CSS 长度。',
  'Gives that page the theme of where it is: light or dark, and the colors and sizes as `--soroe-*` properties, for its CSS to use.':
    '把所在位置的主题交给该页面：浅色或深色，以及供其 CSS 使用的 `--soroe-*` 属性（颜色和大小）。',
  "What the code may do: `network` (`true`, or a list of origins), `dialogs`, `popups`, `downloads`. It may do none of these unless you say so. The app's page, its cookies and its storage are out of its reach whatever you say.":
    '代码可以做的事：`network`（`true` 或源的列表）、`dialogs`、`popups`、`downloads`。除非写明，否则都不能做。无论怎样写，它都接触不到应用的页面、Cookie 和存储。',
  'After this many milliseconds the code is ended. `0` never ends it.':
    '超过这么多毫秒就结束代码。`0` 表示从不结束。',
  'The console takes this many lines in one run. The rest is dropped.':
    '一次运行中控制台接收的行数。其余的会被丢弃。',
  'Runs the code as soon as it is there, and again after it has changed. Else it waits for the button.':
    '代码一显示就运行，改变后再次运行。否则等待按钮。',
  'The code has come to its end, or has been ended: what it gave, or the error.':
    '代码已经结束，或被结束：它返回的值，或错误。',
  'What is in the frame, for screen readers: `Map of the office`.':
    '内嵌框架里是什么，供屏幕阅读器使用：`Map of the office`。',
  'The address of the page to show.': '要显示的页面的地址。',
  'HTML to show instead of an address, as a page of its own: a mail, a preview. Its scripts do not run and it cannot reach the page around it, unless `sandbox` says so.':
    '代替地址显示的 HTML，作为独立的页面：邮件、预览。除非 `sandbox` 允许，否则其中的脚本不会运行，也接触不到外面的页面。',
  'The height in pixels, or any CSS length. With `fit`: the height until the page inside has said its own.':
    '高度，像素数或任意 CSS 长度。有 `fit` 时：里面的页面报告自己高度之前的高度。',
  'Width by height, instead of a height: `16 / 9`.': '代替高度的宽高比：`16 / 9`。',
  'As tall as the page inside, also when that changes. Works by itself for `html` and for a page of the same origin; a page of another origin has to call `connectParent` (`@soroe/ui/frame`).':
    '和里面的页面一样高，高度变化时也会跟随。对 `html` 和同源的页面自己就能工作；其他来源的页面需要调用 `connectParent`（`@soroe/ui/frame`）。',
  'With `fit`: never lower than this, in pixels.': '有 `fit` 时：不会低于这个像素数。',
  'With `fit`: never taller than this, in pixels. The page inside then scrolls.':
    '有 `fit` 时：不会高于这个像素数。这时里面的页面会滚动。',
  'The width the page inside is laid out at, in pixels: `1280`. Where the frame is narrower, the page is shown smaller instead of being squeezed.':
    '里面的页面排版时使用的宽度，以像素为单位：`1280`。内嵌框架更窄时，页面会缩小显示，而不是被挤压。',
  "What the page inside may do. Without it, a page of another origin runs its scripts and forms as itself, and cannot take the page around it elsewhere, open windows or start downloads; a page of the app's own origin runs them, but not as itself; `html` may do nothing. `false` takes the sandbox away. A page of the app's own origin can take off a sandbox that has both `allow-scripts` and `allow-same-origin`: say `false` for one that the app trusts.":
    '里面的页面可以做什么。不写时，其他来源的页面以它自己的身份运行脚本和表单，但不能把外面的页面带到别处、打开窗口或开始下载；与应用同源的页面可以运行脚本和表单，但不是以它自己的身份；`html` 什么都不能做。`false` 去掉 sandbox。与应用同源的页面可以去掉同时有 `allow-scripts` 和 `allow-same-origin` 的 sandbox：对应用信任的页面请写 `false`。',
  'The device features the page inside may use, as the `allow` attribute: `fullscreen; clipboard-write`.':
    '里面的页面可以使用的设备功能，写法与 `allow` 属性相同：`fullscreen; clipboard-write`。',
  '`eager` loads it with the page. Otherwise it loads when it comes near the screen.':
    '`eager` 会和页面一起加载。否则在接近屏幕时加载。',
  'Shown until the user asks for the frame: nothing is loaded before, so the other site learns nothing about the visit. A picture, or `true` for the button alone.':
    '在用户要求显示内嵌框架之前显示的内容：在那之前什么都不加载，所以对方网站对这次访问一无所知。传一张图片，或传 `true` 只显示按钮。',
  'After this many milliseconds without the page, the frame says so and offers to try again. `0` waits for ever. It cannot see a site that refuses to be framed: use `awaitLink` for that.':
    '经过这么多毫秒页面仍未出现时，内嵌框架会说明情况并提供重试。`0` 表示一直等待。它看不出拒绝被嵌入的网站：那种情况请用 `awaitLink`。',
  'The link to the page inside, from `useFrameLink`.': '与里面的页面的连接，来自 `useFrameLink`。',
  'The page counts as there only once it has connected (`connectParent` inside). This is the one way to notice a page that the browser did not show.':
    '只有在页面连接之后（里面调用了 `connectParent`）才算页面已经出现。这是发现浏览器没有显示的页面的唯一办法。',
  "The words when the page did not come, instead of the frame's own.":
    '页面没有加载出来时显示的话，代替内嵌框架自己的话。',
  'The page did not come in time.': '页面没有按时加载出来时调用。',
  'The user asked to try again. The frame loads the page again by itself.':
    '用户要求重试时调用。内嵌框架会自己重新加载页面。',
  "CSS for the page inside. It gets into `html`, into a page the app can read, and into a page that takes it (`connectParent({ takes: ['css'] })`). No other page can be given any.":
    "给里面的页面的 CSS。它会进入 `html`、应用能读取的页面，以及接受它的页面（`connectParent({ takes: ['css'] })`）。其他页面无法放入。",
  "Gives the page inside the theme of where the frame is: light or dark, and the colors and sizes as `--soroe-*` properties, for its CSS to use. For the same pages as `css` (`takes: ['theme']`).":
    "把内嵌框架所在位置的主题交给里面的页面：浅色或深色，以及作为 `--soroe-*` 属性的颜色和尺寸，供它的 CSS 使用。适用的页面与 `css` 相同（`takes: ['theme']`）。",
  "Functions to run in the page inside when it has come, each made by `frameScript(fn, ...args)`. In `html` they run only where `sandbox` has `allow-scripts`; a page of another origin has to take them (`takes: ['scripts']`).":
    "里面的页面到来后在其中运行的函数，每个都由 `frameScript(fn, ...args)` 生成。在 `html` 中，只有 `sandbox` 含有 `allow-scripts` 时才会运行；其他来源的页面必须接受它们（`takes: ['scripts']`）。",
  'As `#5b5bd6`. With `alpha` also `#5b5bd680`, where the last two digits say how much shows.':
    '形如 `#5b5bd6`。加上 `alpha` 后也可以是 `#5b5bd680`，最后两位表示颜色的不透明程度。',
  'The parts, in any order and with any layout between them.':
    '放在里面的部件，顺序和它们之间的布局都可以自由安排。',
  'Lets the color be see-through. Put a `ColorSlider channel="alpha"` in for it.':
    '允许选择半透明的颜色。为此在里面放一个 `ColorSlider channel="alpha"`。',
  'Only for a part outside of a `ColorGroup`: the color, as `#5b5bd6`.':
    '仅在 `ColorGroup` 之外单独使用时指定：颜色，形如 `#5b5bd6`。',
  'Only for a part outside of a `ColorGroup`.': '仅在 `ColorGroup` 之外单独使用时指定。',
  'Its name for screen readers, in place of the names of what it changes: `Hue`, `Saturation`.':
    '供屏幕阅读器使用的名称。省略时为它所改变的值的名称（`Hue`、`Saturation` 等）。',
  'What goes into the middle: a `ColorPlane`, a `ColorTriangle`, a `ColorSample`.':
    '放在圆环中间的内容：`ColorPlane`、`ColorTriangle`、`ColorSample` 等。',
  'What it changes.': '它改变的值。',
  'Its name for screen readers, in place of the name of the channel.':
    '供屏幕阅读器使用的名称。省略时为该值的名称。',
  'Says what the sample shows, in place of the code of the color: `New color`.':
    '说明样本显示的是什么颜色，例如 `New color`。省略时朗读颜色代码。',
  'A color to show beside it, to compare with: the one from before.':
    '并排显示、用来比较的颜色，例如修改前的颜色。',
  'What the colors are for, or what they are: `Label color`, `Brand colors`.':
    '这些颜色的用途，或它们是什么：`Label color`、`Brand colors`。',
  "The colors, each with a name that is said and shown on hover: `{ value: '#0f7b4d', title: 'Green' }`.":
    "要排列的颜色，每种都有名称，名称会被朗读，悬停时也会显示：`{ value: '#0f7b4d', title: 'Green' }`。",
  'Its name for screen readers, in place of `Color code`.':
    '供屏幕阅读器使用的名称。省略时为 `Color code`。',
  'How the color is written: `#5b5bd6`, `rgb(91 91 214)`, `hsl(240 60% 59.8%)`, `oklch(…)`.':
    '颜色的写法：`#5b5bd6`、`rgb(91 91 214)`、`hsl(240 60% 59.8%)`、`oklch(…)`。',
  "More than one shows a list to choose the format from: `['hex', 'rgb', 'hsl', 'oklch']`.":
    "多于一种时会显示选择写法的列表：`['hex', 'rgb', 'hsl', 'oklch']`。",
  'Its name, in place of `Pick a color from the screen`.':
    '按钮的名称。省略时为 `Pick a color from the screen`。',
  'Shows the label on the button, before the color. Else it is only said.':
    '在按钮上、颜色之前显示标签。否则只会被朗读。',
  'The side of the button that the panel lines up with.': '面板与按钮的哪一侧对齐。',
  "What the picture shows, in words: `Two cups on a table`. `''` only where it adds nothing to the text beside it.":
    "用文字说明图片里有什么：`Two cups on a table`。只有当它对旁边的文字没有任何补充时才写 `''`。",
  'Width by height of the box: `16 / 9`, `1`. The room is kept while the picture loads.':
    '方框的宽高比：`16 / 9`、`1`。图片加载时会保留这块空间。',
  'In a box with a `ratio`: `cover` fills it and cuts the edges, `contain` shows all of the picture.':
    '在带 `ratio` 的方框中：`cover` 填满并裁掉边缘，`contain` 显示整张图片。',
  'The size of the file in pixels. With both, the room is kept without a `ratio`, and nothing is cut.':
    '文件的像素尺寸。两者都有时，没有 `ratio` 也会保留空间，并且不会裁剪。',
  'The same picture in other sizes, as in `<img srcset>`.':
    '同一张图片的其他尺寸，写法与 `<img srcset>` 相同。',
  'How wide it is shown, as in `<img sizes>`.': '显示的宽度，写法与 `<img sizes>` 相同。',
  'Loads at once: for the main picture at the top of a page. The others load when they come near the window.':
    '立即加载：用于页面顶部的主要图片。其他图片在接近窗口时才加载。',
  'A line below the picture: where it is from, what to notice.':
    '图片下方的一行文字：图片的来源、值得注意的地方。',
  'A press shows the picture as large as the window allows. Escape, the button or a press beside it closes.':
    '点击后，图片放大到窗口允许的大小。按 Escape、点击按钮或图片旁边即可关闭。',
  'A larger file for that. It loads only when asked for.':
    '放大时使用的更大的文件。只在需要时加载。',
  'Shown in the box when the picture cannot be loaded. Left out, an icon and the `alt`.':
    '图片无法加载时显示在方框中的内容。省略时显示图标和 `alt`。',
  'The name of the button that shows it large: `Enlarge`.': '放大显示的按钮的名称：`Enlarge`。',
  'The name of the button that closes the large picture: `Close`.':
    '关闭大图的按钮的名称：`Close`。',
  'With it, a button under the `alt` tries the same file again, and tells the app.':
    '传入后，`alt` 下方会出现一个按钮，重新加载同一个文件，并通知应用。',
  'The name of that button: `Try again`.': '该按钮的名称：`Try again`。',
  "The same picture in other formats, the best first: `[{ src: 'hills.avif', type: 'image/avif' }]`. The browser takes the first it can show, and `src` when it knows none of them.":
    "同一张图片的其他格式，最好的排在前面：`[{ src: 'hills.avif', type: 'image/avif' }]`。浏览器使用它能显示的第一个；都不能显示时使用 `src`。",
  'One file, or several sizes as in `<source srcset>`.':
    '一个文件，或按 `<source srcset>` 的写法给出的多个尺寸。',
  'The format, which lets the browser skip a file it cannot show: `image/avif`, `image/webp`.':
    '格式。写上后，浏览器会跳过它不能显示的文件：`image/avif`、`image/webp`。',
  'Only for windows that match, as in `<source media>`: `(min-width: 600px)`.':
    '只用于符合条件的窗口，写法与 `<source media>` 相同：`(min-width: 600px)`。',
  'Where it is, in seconds.': '当前位置，以秒为单位。',
  'How long it is, in seconds. Until that is known (0), or with no end, the line cannot be moved.':
    '总长度，以秒为单位。长度未知（0）或没有结尾时，滑轨不能移动。',
  'Up to which second it is loaded. Drawn on the line.': '已加载到第几秒，会画在滑轨上。',
  'Called with the time to go to: once when a drag is let go, and for each press of a key. While it is dragged, only the line and the time beside it move.':
    '调用时传入要跳到的时间：拖动时在松开时调用一次，按键时每按一次调用一次。拖动途中只有滑轨和旁边的时间在动。',
  'Its name for screen readers. Left out, `Seek` in the language of the app.':
    '供屏幕阅读器使用的名称。省略时为应用语言中的“播放位置”。',
  'How many seconds an arrow key moves it.': '方向键每次移动的秒数。',
  'What is written at its right end: how long it is, how much is left (`-1:20`), or no times at all.':
    '右端显示的内容：总长度、剩余时间（`-1:20`），或者不显示时间。',
  'From 0 to 1.': '0 到 1 的值。',
  'With it there is a button that turns the sound off and on again.':
    '传入后会出现一个关闭并重新打开声音的按钮。',
  '`ChatMessages`, and a `ChatInput` below.': '`ChatMessages`，以及它下方的 `ChatInput`。',
  'What the conversation is, for screen readers: `Conversation with Soroe`.':
    '这是什么对话，供屏幕阅读器使用：`Conversation with Soroe`。',
  '`ChatMessage`s, the oldest first. Anything else can go between: a date, a button for older ones.':
    '按从旧到新排列的 `ChatMessage`。中间也可以放别的内容，例如日期、加载更早消息的按钮。',
  'The name of the button that goes back to the end: `Go to the latest`.':
    '回到末尾的按钮的名称：`Go to the latest`。',
  'Who wrote it: `You`, `Soroe`. Screen readers say it before the message.':
    '谁写的：`You`、`Soroe`。屏幕阅读器会在消息之前读出。',
  'Written by the person at the screen: at the other side, in the accent color.':
    '由屏幕前的人写的消息：显示在另一侧，使用强调色。',
  'Shows the name above the message: where more than two people write.':
    '在消息上方显示名字，用于两人以上的对话。',
  'An `Avatar` or an icon beside the message.': '消息旁边的 `Avatar` 或图标。',
  'When it was written, as the app writes times: `10:42`, a `RelativeTime`.':
    '写下的时间，按应用自己的写法：`10:42`、`RelativeTime`。',
  'The message is still coming in. Three dots show after what is there, and screen readers get the whole message once this is over, not every piece.':
    '消息还在陆续到达。已到达的内容后面会显示三个点；屏幕阅读器不会逐段朗读，而是在结束时一次读出整条消息。',
  'No bubble around it: a long answer with headings, lists and code.':
    '不带气泡，用于包含标题、列表和代码的长回答。',
  "The person's own message is on its way. Said below it, once it takes more than a moment.":
    '自己的消息正在发送。只有耗时稍长时，才会在消息下方显示。',
  'What went wrong with it, below the message, and what to do: `Not sent. Check the connection.`':
    '出了什么问题，以及该怎么做，显示在消息下方：`Not sent. Check the connection.`',
  'With an `error`, a button to try again shows beside it.': '有 `error` 时，旁边会显示重试按钮。',
  '`ChatAttachment`s that came with it.': '随消息一起的 `ChatAttachment`。',
  'Buttons below the message: copy, try again, a rating.': '消息下方的按钮：复制、重试、评价。',
  'The message. Text, or what the app draws from Markdown.':
    '消息内容。可以是文字，也可以是应用根据 Markdown 绘制的内容。',
  'The person, or the name of the group.': '人名或群组的名称。',
  'The picture. Without one, the first letters of the name show.': '图片。没有时显示名字的首字母。',
  'A group: a picture with corners, where a circle is a person.':
    '群组：图片带边角，而个人是圆形。',
  'The last message, on one line.': '最后一条消息，显示为一行。',
  'When it came, as the app writes times: `10:42`, `Yesterday`.':
    '收到的时间，按应用的写法传入。例如：`10:42`、`Yesterday`',
  'How many messages have not been read.': '未读消息的数量。',
  'One of them mentions the person at the screen.': '未读消息中有一条提及了屏幕前的人。',
  'No notifications: the number of unread ones is not in the accent color.':
    '不发通知：未读数量不使用强调色。',
  'Kept at the top. The app puts it there.': '固定在顶部的对话。排列顺序由应用决定。',
  'The other person is writing. Said in place of the last message.':
    '对方正在输入。代替最后一条消息显示。',
  'What was written and not sent. Shown in place of the last message.':
    '已写但未发送的内容。代替最后一条消息显示。',
  'A page of its own: the row is a link.': '对话自己的页面：这一行成为链接。',
  'What is in it, for screen readers: `Conversations`.':
    '列表的内容，供读屏软件使用。例如：`Conversations`',
  'In the order they show, the newest first.': '按显示的顺序排列，新的在前。',
  'The `id` of the one that is open.': '当前打开的对话的 `id`。',
  'Told the `id` of the one that is pressed.': '传入被按下的对话的 `id`。',
  'At the end of a row: a `Menu` to pin it, mute it or leave.':
    '放在行末的内容：用于置顶、静音或退出的 `Menu`。',
  'Shown when there are none, and nothing is loading or failed: an `Empty`.':
    '没有对话，并且既不在加载也没有失败时显示的内容：`Empty`。',
  'The day, or that what follows is new: `Today`, `New messages`.':
    '日期，或说明之后是新消息的文字。例如：`Today`、`New messages`',
  'What follows has not been read yet: the line is in the accent color.':
    '之后的内容还没有读过：线条使用强调色。',
  'What happened: `Grace joined`, `Ada deleted a message`.':
    '发生的事。例如：`Grace joined`、`Ada deleted a message`',
  'Before the words: `<UserPlusIcon />`.': '文字前的图标。例如：`<UserPlusIcon />`',
  'How far the message got: to the server, to the others, or seen by them.':
    '消息到达的程度：已到服务器、已送达对方、已被阅读。',
  'How many have read it, where more than two people talk: `Read by 3`.':
    '已读的人数，用于两人以上的对话。例如：`Read by 3`',
  'Who has read it. Shown as small pictures in place of the words.':
    '已读的人。以小图片代替文字显示。',
  'Who is writing now. Nobody: the line stays empty, so that nothing moves.':
    '正在输入的人。没有人时保留空行，画面不会移动。',
  'With more people than this, only how many they are.': '人数超过这个值时，只显示人数。',
  'How the names are joined, as in `Intl`. Left out, that of the provider.':
    '连接名字的语言，写法与 `Intl` 相同。省略时使用 Provider 的语言。',
  'Who wrote the message that is quoted.': '被引用的消息的作者。',
  'What it is, in place of the name, for another use: `Pinned by Ada`.':
    '用于其他用途时，代替名字的说明。例如：`Pinned by Ada`',
  'Before the words: `<PinIcon />`.': '文字前的图标。例如：`<PinIcon />`',
  'The start of the message. It is cut off after a line.': '消息的开头。超出一行的部分会被截断。',
  'A small picture, for a message with one.': '带图片的消息的小图。',
  'Pressed: go to that message.': '按下时调用：请跳转到那条消息。',
  'With it a button takes it away: above the field, while the reply is being written.':
    '传入后会显示移除引用的按钮：在写回复时，用于输入框上方。',
  'The name of that button: `Cancel the reply`.': '该按钮的名称。例如：`Cancel the reply`',
  'How many replies there are.': '回复的数量。',
  'Who replied.': '回复的人。',
  'When the last one came: `10:42`, a `RelativeTime`.':
    '最后一条回复的时间。例如：`10:42`、`RelativeTime`',
  'Opens the replies: in a panel beside the conversation, or on a page of their own.':
    '打开回复：显示在对话旁边的面板中，或单独的页面上。',
  'What screen readers call it: `Thumbs up`. Left out, they read the emoji in their own words.':
    '供读屏软件使用的名称。例如：`Thumbs up`。省略时，读屏软件会用自己的说法读出表情。',
  'The person at the screen is one of them.': '屏幕前的人也在其中。',
  'Who they are, as far as the app knows.': '做出回应的人，传入应用已知的部分。',
  'Told the emoji that is pressed: put it there, or take it back if it is `mine`. Without it they only show.':
    '传入被按下的表情：添加回应，如果是 `mine` 则收回。省略时只显示。',
  'After them: a `ReactionButton`.': '放在末尾的内容：`ReactionButton`。',
  'The few that are at hand. A string, or with the name for screen readers.':
    '可以直接选择的几个表情。传入字符串，或带有读屏软件名称的对象。',
  'Told the one that is chosen. The panel closes.': '传入选中的表情。面板随后关闭。',
  'The name of the button: `Add a reaction`.': '按钮的名称。例如：`Add a reaction`',
  'Below them, for more: a picker with all of them.':
    '放在表情下方的内容，用于更多选择：包含全部表情的选择器。',
  'What was written, as plain text.': '写下的内容，为纯文本。',
  "The names that can be mentioned: `['Ada Lovelace', 'everyone']`. `@Ada Lovelace` then stands out.":
    "可以提及的名字。例如：`['Ada Lovelace', 'everyone']`。文中的 `@Ada Lovelace` 会突出显示。",
  'Those of them that mean the person at the screen, which stand out more.':
    '其中指屏幕前的人的名字，会更加突出。',
  'What is written after the `@`: `Ada Lovelace`, `everyone`.':
    '写在 `@` 后面的名字。例如：`Ada Lovelace`、`everyone`',
  'A second line: what they do, or whom `everyone` reaches.':
    '第二行：此人的工作，或 `everyone` 会通知到谁。',
  'Other words that find them: how the name is read, a short name.':
    '可以用来找到此人的其他词：名字的读音、简称。',
  'What is chosen from, for screen readers: `People to mention`.':
    '供选择的内容，供读屏软件使用。例如：`People to mention`',
  'Who can be mentioned, those who wrote last first.': '可以提及的人，最近发过消息的在前。',
  'Told who is chosen. The name is in the text already.': '传入被选中的人。名字已经写入文本。',
  'The `ChatInput`.': '放入 `ChatInput`。',
  'It goes on from the message before it, of the same person: closer to it, without the avatar and the name. Screen readers still say who wrote it.':
    '接着同一个人的上一条消息：间距更小，不显示头像和名字。读屏软件仍会读出作者。',
  'Buttons beside the bubble: react, reply, a `Menu` with the rest. They show while the pointer or the focus is on the message, and always on a touch screen.':
    '气泡旁边的按钮：回应、回复，以及包含其他操作的 `Menu`。指针或焦点在消息上时显示，在触摸屏上始终显示。',
  'What they are, for screen readers: `Suggestions`.':
    '这些是什么，供屏幕阅读器使用：`Suggestions`。',
  'Things to say, each short enough for a button.': '可以说的话，每条都要短到能放进按钮。',
  'Told the one that is pressed. Send it, or put it into the field.':
    '会收到被按下的那一条。可以直接发送，也可以填入输入框。',
  'What the field is, for screen readers: `Message`.':
    '这个输入框是什么，供屏幕阅读器使用：`Message`。',
  'Told the text, without the space around it, on Enter and on the button. The field is emptied. Not told for an empty text, unless there are `attachments`.':
    '按 Enter 或按钮时，会收到去掉首尾空白的文字，输入框随即清空。文字为空时不会调用，除非有 `attachments`。',
  'The text, where the app keeps it: for a draft, or to fill it from a suggestion.':
    '文字，由应用保存时传入：用于草稿，或用建议填入输入框。',
  'Told every change of the text. With `value`, also the empty text after a message is sent.':
    '文字每次变化时都会收到。有 `value` 时，发送后的空文字也会收到。',
  'A reply is coming in: nothing is sent, and with `onStop` the button stops the reply.':
    '回复正在到达：此时不会发送；有 `onStop` 时，按钮用来停止回复。',
  '`enter`: Enter sends and Shift+Enter is a new line. `mod-enter`: Enter is a new line and Ctrl or ⌘ with Enter sends, for long texts. On a phone Enter is always a new line.':
    '`enter`：按 Enter 发送，Shift+Enter 换行。`mod-enter`：按 Enter 换行，Ctrl 或 ⌘ 加 Enter 发送，适合长文本。在手机上 Enter 始终是换行。',
  'Told the files that are chosen with the button, pasted or dropped. With it, the button shows.':
    '会收到用按钮选择、粘贴或拖放的文件。有它时才显示按钮。',
  'The kinds of files, as in HTML: `image/*,.pdf`.':
    '文件的种类，写法与 HTML 相同：`image/*,.pdf`。',
  'What is attached and not yet sent, above the field: `ChatAttachment`s.':
    '已添加但尚未发送的附件，显示在输入框上方：传入 `ChatAttachment`。',
  'More buttons beside the one for files: a microphone, a menu.':
    '文件按钮旁边的其他按钮：麦克风、菜单。',
  'The names of the buttons: `Send`, `Stop`, `Attach files`.':
    '按钮的名称：`Send`、`Stop`、`Attach files`。',
  'The name of the file.': '文件的名称。',
  'More about it: the size, or that it is still on its way.':
    '关于文件的补充：大小，或仍在上传中。',
  'A small picture of it. Without one, a paperclip shows.': '文件的小图片。没有时显示回形针图标。',
  'With it, a button takes the file away: before the message is sent.':
    '有它时会显示移除文件的按钮，用于消息发送之前。',
  'A link to open or to save it: in a message that was sent.':
    '用于打开或保存文件的链接，用在已发送的消息里。',
  'Called with the emoji that was chosen, in the skin tone that is set.':
    '用选中的表情符号调用，带有当前设置的肤色。',
  'The name of the picker for screen readers. `Emoji` in the language of the app without it.':
    '选择器的名称，供屏幕阅读器使用。没有时为应用语言中的 `Emoji`。',
  'The language of the names and of the search: Japanese, Chinese, or English for any other.':
    '名称和搜索的语言：日语、中文，其他语言为英语。',
  'The skin tone: 0 as the emoji are, 1 (light) to 5 (dark). With it, change it in `onToneChange`.':
    '肤色：0 为表情符号原样，1（浅）到 5（深）。传入时在 `onToneChange` 中更改。',
  'The emoji used lately, the newest first. With it, keep the list that `onRecentChange` gives.':
    '最近使用的表情符号，最新的在前。传入时保存 `onRecentChange` 给出的列表。',
  'Called after a choice with the new list, to keep it: in the browser, on a server.':
    '选择之后用新的列表调用，用于把它保存在浏览器或服务器上。',
  "Puts the focus in the search field when the picker shows: in a popup of the app's own.":
    '选择器显示时把焦点放到搜索框，用在应用自己的弹出层里。',
  'The name of the button and of the picker. `Emoji` in the language of the app without it: say what it is for, as `Add a reaction`.':
    '按钮和选择器的名称。没有时为应用语言中的 `Emoji`。请写明用途，例如 `Add a reaction`。',
  'The side of the button that the picker lines up with.': '选择器与按钮的哪一侧对齐。',
  'Stays open after a choice, for more than one emoji. Escape or a press elsewhere closes it.':
    '选择之后保持打开，用于连续选择多个表情符号。按 Escape 或点击别处会关闭。',
  '0 is the emoji as it is; 1 to 5 go from light to dark, as in Unicode.':
    '0 为表情符号原样；1 到 5 与 Unicode 相同，由浅到深。',
  'The icon that is chosen, with its style and its color. `null` for none yet. With it, change it in `onChange`.':
    '选中的图标，包括样式和颜色。尚未选择时为 `null`。传入时在 `onChange` 中更改。',
  'What the user chose, to keep and to give to a `PickedIcon`: plain text, also for a database.':
    '用户选择的内容，保存后传给 `PickedIcon`。它是纯文本，也可以存入数据库。',
  'Called with the icon that was pressed, and when the style or the color of the chosen icon changes.':
    '用按下的图标调用。所选图标的样式或颜色改变时也会调用。',
  "Called only when an icon is pressed, after `onChange`: to close a popup of the app's own.":
    '仅在按下图标时调用，在 `onChange` 之后。用于关闭应用自己的弹出层。',
  'The name of the picker for screen readers. `Icon` in the language of the app without it.':
    '选择器的名称，供屏幕阅读器使用。没有时为应用语言中的 `Icon`。',
  "Only these icons, by their names in `@soroe/icons`: `['StarIcon', 'HeartIcon']`.":
    "只提供这些图标，用 `@soroe/icons` 中的名称书写：`['StarIcon', 'HeartIcon']`。",
  'The styles to choose from. With only one, every icon has it and there is no choice.':
    '可选的样式。只有一种时，所有图标都使用它，不显示选择栏。',
  'The colors to choose from beside that of the text, in place of the seven that come along.':
    '除文字颜色以外可选的颜色，代替自带的七种。',
  'Takes away the button for any other color. With `colors={[]}`, icons have the color of the text.':
    '去掉选择其他颜色的按钮。与 `colors={[]}` 一起使用时，图标为文字的颜色。',
  'The name of the component in `@soroe/icons`: `StarIcon`.':
    '`@soroe/icons` 中组件的名称：`StarIcon`。',
  'Left out, a `PickedIcon` has the style of the theme.': '省略时，`PickedIcon` 使用主题的样式。',
  'Any CSS color. `currentColor` is the color of the text around the icon.':
    '任意 CSS 颜色。`currentColor` 是图标周围文字的颜色。',
  'The width and the height: pixels, or a CSS length. Left out, it is as large as the text around it.':
    '宽度和高度：像素或 CSS 长度。省略时与周围的文字一样大。',
  'The name for screen readers, for an icon that says something by itself.':
    '供屏幕阅读器使用的名称，用于单独表达含义的图标。',
  'The accounts that were used on this device and not taken off the list.':
    '在此设备上用过、且没有从列表中移除的账号。',
  'Goes to the sign-in screen with empty fields.': '前往输入框为空的登录页面。',
  'Shows the list with a button to take each one off.': '显示带有逐个移除按钮的列表。',
  'The link the user came with does not work any more: said above the form.':
    '用户打开的链接已失效：在表单上方说明。',
  'The services the app lets its users sign in with.': '应用允许用户用来登录的服务。',
  'Shows the button for a passkey. The app then asks the browser (`navigator.credentials.get`).':
    '显示通行密钥的按钮。之后由应用向浏览器请求（`navigator.credentials.get`）。',
  'What the server said. One sentence for a wrong address and a wrong password alike, so that nobody learns from it which addresses have an account.':
    '服务器的回答。地址错误和密码错误用同一句话，这样谁也无法从中得知哪些地址有账号。',
  'The address to start with: after signing out, or from a link.':
    '一开始就填入的地址：退出登录之后，或从链接进入时。',
  'No company uses that address. Say so: which companies are customers is not a secret of a user.':
    '没有公司使用该地址。直接说明：哪些公司是客户并不是用户的秘密。',
  'Where the code comes from: an app that makes one, or a message that was just sent.':
    '验证码来自哪里：生成验证码的应用，或刚刚发送的消息。',
  'The heading, where the code is not a second step: `Check your email` after signing up.':
    '标题，用于验证码不是第二步的场合：例如注册之后的 `Check your email`。',
  'Below the card. Left out, the way to the other ways of the second step.':
    '卡片下方的内容。省略时，是通向第二步其他方式的链接。',
  'Where it was sent, with most of it hidden: `•••• 5678`.':
    '发送到哪里，大部分被隐藏：`•••• 5678`。',
  'Sends another one. Left out for an app, which always has one.':
    '再发送一个。应用总是有验证码，所以应用的场合省略。',
  'How hard the password is to guess, from 0 (nothing typed, or guessed at once) to 4. The app works it out, with its own rules or a library: this only shows it.':
    '密码有多难猜，从 0（什么都没输入，或一猜就中）到 4。由应用按自己的规则或用库算出：这个组件只负责显示。',
  'The score in words, and what would make it better: `Weak. Use 12 or more characters.` Screen readers read it when it changes. Empty while nothing is typed.':
    '用文字表示的分数，以及怎样能更好：`Weak. Use 12 or more characters.`。变化时屏幕阅读器会读出。什么都没输入时为空。',
  'A word in the middle of the line: `or`, between two ways to do the same thing.':
    '线中间的文字：例如在做同一件事的两种方式之间的 `or`。',
  'It stops by itself after so many seconds.': '到了这个秒数会自动停止。',
  'Another way to record, in place of the microphone of the browser.':
    '代替浏览器麦克风的另一种录音方式。',
  'What is recorded, for screen readers: `Voice message`.':
    '录的是什么，供屏幕阅读器使用：`Voice message`。',
  'Told what was recorded, when it is stopped. Nothing is sent: upload the `blob` where you want.':
    '停止时收到录下的内容。组件不会发送任何东西：请由应用把 `blob` 上传到需要的地方。',
  'Told when the recording is deleted, or recorded again.': '录音被删除或重录时调用。',
  'Told why the microphone gave nothing. The words are shown here already.':
    '收到麦克风无法使用的原因。说明文字已经由这个组件显示。',
  "Other words for the reasons: `{ denied: 'Allow the microphone in Settings > Privacy.' }`.":
    "各个原因的其他文字：`{ denied: 'Allow the microphone in Settings > Privacy.' }`。",
  'The text of the button that starts: `Record`.': '开始录音的按钮的文字：`Record`。',
  'What it shows, for screen readers: `Recording, 0:12`.':
    '显示的是什么，供屏幕阅读器使用：`Recording, 0:12`。',
  'How loud it is over time, each from 0 to 1.': '按时间排列的音量，每个值从 0 到 1。',
  'How many bars there are. More levels are put together, the loudest of each part.':
    '竖条的数量。音量值更多时会合并，取每一段中最大的值。',
  'How much of it has been played, from 0 to 1: the bars up to there are in the accent color.':
    '已经播放了多少，从 0 到 1：到那里为止的竖条使用强调色。',
  'While it records: the newest level is at the end, and the bars before it are empty at first.':
    '录音期间使用：最新的音量在末尾，一开始它前面的竖条是空的。',
  'Digits, or a face with hands.': '数字，或带指针的表盘。',
  'The time zone it shows, by its IANA name: `Asia/Tokyo`. Left out, that of the device.':
    '显示的时区，用 IANA 名称：`Asia/Tokyo`。省略时为设备的时区。',
  'Shows the seconds too: as digits, or as a third hand.': '也显示秒：数字形式，或第三根指针。',
  '12 hours with AM and PM, or 24 hours. Left out, as the country of the language does.':
    '带上午、下午的 12 小时制，或 24 小时制。省略时按该语言所在国家的习惯。',
  'Shows the day below the time: in another time zone it may be another day.':
    '在时间下方显示日期：在别的时区可能是另一天。',
  "A fixed moment to show: a `Date`, a time in milliseconds, or text that `Date` reads. With it the clock stands still, and a server writes the same as the browser. Without it, the browser's clock is used and the time keeps up with it.":
    '要显示的固定时刻：`Date`、毫秒数，或 `Date` 能读取的文字。传入后时钟停住，服务器与浏览器输出相同。省略时使用浏览器的时钟，时间随之更新。',
  'Its name for screen readers. Left out, `Stopwatch` in the language of the app.':
    '供屏幕阅读器使用的名称。省略时为应用语言中的“秒表”。',
  'How fine the time is shown: `1:05`, `1:05.3` or `1:05.32`.':
    '时间显示的精度：`1:05`、`1:05.3` 或 `1:05.32`。',
  'Without the lap button and the list of laps.': '不显示计次按钮和计次列表。',
  'Called at each lap with how long it took and the time since the start, in milliseconds.':
    '每次计次时调用，传入这次计次用了多久和从开始算起的时间，单位为毫秒。',
  'How long it runs, in seconds. Changing it sets the timer back.':
    '运行多久，以秒为单位。改变它会让计时器回到开头。',
  'Its name for screen readers. Left out, `Timer` in the language of the app.':
    '供屏幕阅读器使用的名称。省略时为应用语言中的“计时器”。',
  'How many seconds the button for more time adds. 0 leaves the button out.':
    '增加时间的按钮每次增加的秒数。0 表示不显示这个按钮。',
  'Called once when the time is up: the place for a sound or a notification of the app.':
    '时间到时调用一次：应用在这里发出声音或通知。',
  'The moment it counts down to: a `Date`, a time in milliseconds, or text that `Date` reads.':
    '倒计时的目标时刻：`Date`、毫秒数，或 `Date` 能读取的文字。',
  'What comes then, for screen readers: `Until the sale`.':
    '到时会发生什么，供屏幕阅读器使用：`Until the sale`。',
  'Without the seconds: it then changes once a minute.': '不显示秒：这时每分钟变化一次。',
  "The moment to count from. With it the numbers stand still, and a server writes the same as the browser. Without it, the browser's clock is used.":
    '开始计算的时刻。传入后数字停住，服务器与浏览器输出相同。省略时使用浏览器的时钟。',
  'Called once when the moment comes while the page is open.':
    '页面打开期间那个时刻到来时调用一次。',
  // XlsxViewer, DocxViewer
  'The file: its address, or its bytes (`Uint8Array`, `ArrayBuffer`, `Blob`). Keep the same object while the file is the same.':
    '文件的地址，或它的字节（`Uint8Array`、`ArrayBuffer`、`Blob`）。文件不变时请传入同一个对象。',
  'The file could not be shown. `error.kind` says why: `missing`, `network`, `invalid`, `password`, `old`, `large`…':
    '文件无法显示。`error.kind` 说明原因：`missing`、`network`、`invalid`、`password`、`old`、`large` 等。',
  'A locale for the words, the numbers and the days, such as `ja`. Left out, that of `UiProvider`, then of the page.':
    '文字、数字和日期使用的语言区域，例如 `ja`。省略时用 `UiProvider` 的，其次用页面的。',
  'The file is open.': '文件已打开。',
  'The sheet to show, by its name. When it changes, the viewer goes there. Left out, the one that was open when the file was saved.':
    '要显示的工作表的名称。改变时，查看器会切换到那里。省略时，为保存文件时打开的工作表。',
  'The reader went to another sheet.': '读者切换到了另一个工作表。',
  'The file is open: the names of its sheets, without the hidden ones.':
    '文件已打开：工作表的名称，不含隐藏的。',
  // StreetMap, PlaceField
  'What the map is drawn from: tiles that are pictures (`{ tiles }`) or a style (`{ style }`). Nothing is loaded from anywhere the app does not name.':
    '地图的来源：图片瓦片（`{ tiles }`）或样式（`{ style }`）。不会从应用没有写明的地方加载任何内容。',
  'The same for the dark theme. Left out, the map stays as it is.':
    '深色主题使用的地图。省略时地图保持不变。',
  'The middle of the map. When it changes, the map goes there. Left out, the map shows all the pins.':
    '地图的中心。改变时地图会移动过去。省略时显示所有图钉。',
  'How near the map is: 0 is the whole world, 16 a few streets. When it changes, the map goes there.':
    '地图的缩放级别：0 是整个世界，16 是几条街道。改变时地图随之缩放。',
  'The furthest the map goes out: 0.': '缩小的极限。省略时为 0。',
  'The nearest the map goes in: 19.': '放大的极限。省略时为 19。',
  'Where the person is. When it changes, the map goes there.':
    '使用者的当前位置。改变时地图会移动过去。',
  'Buttons of the app on the map, such as one that asks the browser where the person is.':
    '放在地图上的应用按钮，例如向浏览器询问当前位置的按钮。',
  'The wheel and one finger move the page and not the map: Ctrl or ⌘ with the wheel, or two fingers, move the map.':
    '滚轮和单指移动的是页面而不是地图：按住 Ctrl 或 ⌘ 滚动，或用双指，才会移动地图。',
  'There is no map. `error.kind` says why: `webgl`, `engine` or `map`.':
    '无法显示地图时调用。原因在 `error.kind` 中：`webgl`、`engine` 或 `map`。',
  "The address of a copy of MapLibre's `maplibre-gl-worker.mjs`. A map with a `style` needs it.":
    'MapLibre 的 `maplibre-gl-worker.mjs` 副本的地址。使用 `style` 的地图需要它。',
  'What paints the map. Left out, MapLibre (`maplibre-gl`, which the app installs).':
    '绘制地图的引擎。省略时为 MapLibre（由应用安装的 `maplibre-gl`）。',
  'A locale for the words and the distances, such as `ja`. Left out, that of `UiProvider`, then of the page.':
    '文字和距离的语言区域，例如 `zh`。省略时使用 `UiProvider` 的，再其次是页面的。',
  "Words of your own in place of ours: `{ here: 'Your van' }`.":
    "用你自己的文字代替组件的文字：`{ here: 'Your van' }`。",
  'What the place is for, such as `Delivery address`: the name of the field.':
    '这个地点的用途，例如 `Delivery address`：它是字段的名称。',
  'The chosen place; `null` for none. Left out, the field keeps it.':
    '选中的地点；没有时为 `null`。省略时由字段自己保存。',
  'The place at the start, where the field keeps it.': '由字段自己保存时的初始地点。',
  'A place was chosen, or `null` when it was taken away. `found` is the result of the search it came from.':
    '选中地点时调用；地点被移除时传入 `null`。从搜索中选择时，`found` 是对应的搜索结果。',
  'Finds places by an address or a name. The app asks a service for them, as this package knows none. Left out, there is no search. It is called when the person asks for it, not while they write.':
    '按地址或名称查找地点的函数。本包不含任何地址，由应用向服务查询。省略时没有搜索。它在使用者执行搜索时调用，输入过程中不调用。',
  'The name of the value in a form: it is sent as `35.6812, 139.7671`.':
    '表单中值的名称：以 `35.6812, 139.7671` 的形式发送。',
  'What to do, before the person gets it wrong.': '在出错之前告诉使用者该怎么做。',
  'Why the place cannot be used, and what to do.': '为什么不能使用这个地点，以及该怎么做。',
  'What the map is about, in a few words: its name for screen readers.':
    '用几个词说明这是什么地图：它是屏幕阅读器读出的名称。',
  'The pins.': '图钉。',
  '`false` keeps pins that lie close together apart, up to 500 in sight.':
    '`false` 时不合并靠得很近的图钉，视野内最多 500 个。',
  'The `id` of the pin whose bubble is open; `null` for none. Left out, the map keeps it.':
    '打开了气泡的图钉的 `id`；没有时为 `null`。省略时由地图自己保存。',
  'A pin was chosen, on the map or in the list; `null` when its bubble was closed.':
    '在地图或列表中选中图钉时调用；关闭气泡时传入 `null`。',
  'What the bubble of a pin says under its name. Left out, its `text`.':
    '图钉气泡中名称下方的内容。省略时为它的 `text`。',
  "`false` takes away the button with the list of the pins; `'open'` shows the list from the start.":
    "`false` 去掉图钉列表的按钮；`'open'` 从一开始就显示列表。",
  'The map came to rest, after a person or the app moved it: its middle, its zoom and its edges.':
    '使用者或应用移动地图后，地图停下时调用：传入中心、缩放级别和边界。',
  'The map was pressed there, beside the pins; or Enter was, which means its middle.':
    '按下地图上没有图钉的地方时调用；按 Enter 键时传入地图的中心。',
  // CommentArea
  'Where the tip of the pin points. Left out, it stands in the line, as beside a line of code.':
    '图钉尖端所指的位置。省略时，它位于文字行内，例如放在一行代码旁边。',
  'The comments on a file, for the `comments` of a viewer. What is left out cannot be done: with `threads` alone they can only be read. Each function may return a promise: until it is over the buttons wait, and if it is rejected the viewer says so and keeps what was written.':
    '对文件的评论，用于查看器的 `comments`。省略的函数对应的操作无法进行：只有 `threads` 时，评论只能阅读。每个函数都可以返回 Promise：完成之前按钮会等待；如果被拒绝，查看器会说明失败，并保留已写的文字。',
  'Beside the end of the selected text.': '选中文字末尾旁边的位置。',
  'The comments, as the app gave them to the viewer. Without them only the file is drawn.':
    '应用传给查看器的评论。没有时只绘制文件。',
  'What `useComments` gives. The marks in the file use the same.':
    '`useComments` 返回的值。文件中的标记也使用同一个值。',
  'A place in words: `Page 3`, `Line 12`. Without a thread it is that of a new comment.':
    '用文字表示的位置：`Page 3`、`Line 12`。没有传入讨论串时，是新评论的位置。',
  'Where a thread is in the file, as a number: the list is in this order. Left out, as the app gives them.':
    '讨论串在文件中的位置，用数字表示：列表按此排序。省略时按应用给出的顺序。',
  'Whether what a thread was about is gone from the file. It stays in the list, which says so.':
    '评论所针对的内容是否已不在文件中。这样的讨论串仍留在列表里，并会加以说明。',
  'A thread was chosen in the list: bring its place into sight.':
    '在列表中选择了一个讨论串时调用：请让它的位置进入视野。',
  'The button for a new comment was pressed. Call `state.start` with what is selected in the file, or `state.pick(true)` to have the person point at it.':
    '按下新评论按钮时调用。用文件中选中的内容调用 `state.start`，或调用 `state.pick(true)` 让用户指出位置。',
  'What to do while pointing: `Press where the comment goes.`':
    '指出位置期间显示的提示。例如：`Press where the comment goes.`',
  'A place that needs no pointing, for the keyboard: the page, the chosen cell.':
    '无需指点即可评论的位置，供键盘用户使用：当前页面、选中的单元格。',
  'The file. It gets the height and the width that the list leaves.':
    '文件。它使用列表之外剩余的宽度和高度。',
  // PdfViewer
  'Comments on the model, which the app keeps: the threads, and what to do with a new one, a reply and the rest. Left out, there is nothing about comments in the viewer.':
    '对模型的评论，由应用保存：传入讨论串，以及处理新评论、回复等操作的函数。省略时，查看器中不会出现任何评论功能。',
  'Comments on the file, which the app keeps: the threads, and what to do with a new one, a reply and the rest. Left out, there is nothing about comments in the viewer.':
    '对文件的评论，由应用保存：传入讨论串，以及处理新评论、回复等操作的函数。省略时，查看器中不会出现任何评论功能。',
  'The PDF: its address, or its bytes (`Uint8Array`, `ArrayBuffer`, `Blob`). Keep the same object while the file is the same.':
    'PDF 的地址，或它的字节（`Uint8Array`、`ArrayBuffer`、`Blob`）。文件不变时请传入同一个对象。',
  'What the file is, in a few words: the name of the viewer for screen readers.':
    '用几个词说明这是什么文件：屏幕阅读器读出的查看器名称。',
  'The page to show, from 1. When it changes, the viewer goes there. Left out, the first.':
    '要显示的页，从 1 开始。它变化时，查看器会跳到那一页。省略时为第一页。',
  'The page that fills most of the viewer changed, by scrolling or by the buttons.':
    '占据查看器最多的页因滚动或按钮而改变时调用。',
  '`width` fills the width, `page` shows a whole page, a number is a scale (1 is 100%). Left out, `width`.':
    '`width` 占满宽度，`page` 显示整页，数字是比例（1 为 100%）。省略时为 `width`。',
  'The reader chose another scale or fit.': '读者选择了别的比例或适应方式时调用。',
  'A button that saves the file. A text is the name of the saved file.':
    '保存文件的按钮。传入文字时，它是保存的文件名。',
  "The address of a copy of pdf.js's `pdf.worker.min.mjs`. Left out, a large file holds the page up while it opens.":
    'pdf.js 的 `pdf.worker.min.mjs` 副本的地址。省略时，打开大文件会让页面停顿。',
  'The address of a folder with copies of `cmaps/`, `standard_fonts/`, `wasm/` and `iccs/` of `pdfjs-dist`.':
    '存放 `pdfjs-dist` 的 `cmaps/`、`standard_fonts/`、`wasm/` 和 `iccs/` 副本的文件夹地址。',
  'For a file that is protected by a password.': '用于受密码保护的文件。',
  "Sends the app's cookies along when the file is on another origin.":
    '文件在另一个源上时，一并发送应用的 Cookie。',
  'The file is open: how many pages it has.': '文件已打开时调用，并给出页数。',
  'The file could not be opened. `error.kind` says why: `missing`, `network`, `invalid`, `password`…':
    '文件无法打开时调用。原因在 `error.kind` 中：`missing`、`network`、`invalid`、`password` 等。',
  'What reads the PDF. Left out, pdf.js (`pdfjs-dist`, which the app installs).':
    '读取 PDF 的引擎。省略时为 pdf.js（由应用安装的 `pdfjs-dist`）。',
  'A locale for the words and the numbers, such as `ja`. Left out, that of `UiProvider`, then of the page.':
    '文字和数字使用的语言区域，例如 `ja`。省略时用 `UiProvider` 的，其次用页面的。',
  '`false` leaves out the links of the pages: those to an address open in another tab, those to a page go there.':
    '`false` 去掉页面上的链接。保留时，指向地址的链接在另一个标签页中打开，指向页面的链接会到那一页。',
  "`false` takes away the button that shows small pictures of the pages; `'open'` shows them from the start.":
    "`false` 去掉显示页面小图的按钮；`'open'` 让小图从一开始就显示。",
  '`false` takes the search away: the button, and Ctrl+F while the viewer has the keyboard.':
    '`false` 去掉查找：按钮，以及键盘在查看器里时的 Ctrl+F。',
  "Words of your own in place of ours: `{ download: 'Save' }`.":
    "用你自己的文字替换内置的文字：`{ download: 'Save' }`。",
  'For its place on the page, such as the height.': '用于它在页面中的位置，例如高度。',
  'What the map shows, in a few words: its name for screen readers, and the caption of its table.':
    '用几个词写出地图显示的内容：屏幕阅读器读出的名称，也是表格的标题。',
  'One row for each country you know something about: its code, and what you know, under keys of your choice.':
    '每个有数据的国家一行：国家代码，以及你掌握的内容，键名自定。',
  "The key of the code of a row: `iso` for `{ iso: 'JP', users: 12 }`. Left out, `country`.":
    "行中国家代码所在的键：`{ iso: 'JP', users: 12 }` 就写 `iso`。省略时为 `country`。",
  'The key of a number. The countries are shaded by it, in steps: the more, the stronger.':
    '数值所在的键。国家按这个数值分级着色，数值越大颜色越深。',
  "The key of a kind (`plan` for `{ country: 'JP', plan: 'pro' }`). Each kind has a color of its own.":
    "类别所在的键（`{ country: 'JP', plan: 'pro' }` 就写 `plan`）。每个类别有自己的颜色。",
  'The key of a color said for that country alone: a chart color by its number, or any CSS color.':
    '为该国家单独指定的颜色所在的键：用编号写图表颜色，或写任意 CSS 颜色。',
  'The kinds, with their names and colors, in the order of the legend. Left out, the kinds of `data` as they come.':
    '类别及其名称和颜色，按图例的顺序。省略时，按 `data` 中出现的顺序。',
  'How many steps the shading has, or where they begin and end (`[0, 10, 100, 1000]`). Left out, 5.':
    '深浅分成几级，或者各级的起止（`[0, 10, 100, 1000]`）。省略时为 5。',
  'The color of the shading. Left out, the first chart color.':
    '深浅所用的颜色。省略时为第 1 种图表颜色。',
  'Lines and dots over the colors of the kinds, so that they are told apart without color.':
    '在类别的颜色上叠加线条和圆点，不靠颜色也能区分类别。',
  '`false` takes away the legend.': '设为 `false` 时不显示图例。',
  '`false` takes away the link that opens the rows as a table. Screen readers get the table either way.':
    '设为 `false` 时，不显示把各行展开为表格的链接。无论哪种情况，屏幕阅读器都能读到表格。',
  'The heading of the first column of the table. Left out: "Country", or what the shapes of `map` are ("Prefecture").':
    '表格第一列的表头。省略时为“国家”，或 `map` 中形状的称呼（“都道府县”）。',
  'What the numbers are, such as `Users`: the heading of their column.':
    '数值表示什么，例如 `Users`：数值一列的表头。',
  'What the kinds are, such as `Plan`: the heading of their column.':
    '类别表示什么，例如 `Plan`：类别一列的表头。',
  'Names of your own, by code. Left out, a country has the name `Intl.DisplayNames` gives it in the language of the page.':
    '按代码写的自定义名称。省略时，国家使用 `Intl.DisplayNames` 按页面语言给出的名称。',
  'The code of the chosen country, or of several.': '已选中国家的代码，也可以是多个。',
  'A country is clicked, or Enter is pressed on it. With this, the countries are options to choose from.':
    '点击了某个国家，或在它上面按下了 Enter。设置后，国家成为可选择的选项。',
  "What is in the frame: a part of the world (`europe`), a country (`JP`), several (`['FR', 'DE']`), or a frame in degrees (`{ west, south, east, north }`). Left out, the whole map.":
    "画面里显示什么：世界的一部分（`europe`）、一个国家（`JP`）、多个国家（`['FR', 'DE']`），或用度数写的范围（`{ west, south, east, north }`）。省略时为整张地图。",
  'With `main`, a country in focus is framed by its largest piece and what is near it, without far islands and territories.':
    '设为 `main` 时，`focus` 中的国家只按最大的一块及其附近取景，不包括远处的岛屿和领地。',
  'Draws only what is in focus: the countries named, or the countries of that part of the world.':
    '只绘制 `focus` 中的内容：列出的国家，或该地区的国家。',
  'What is in the middle of the map: a longitude (`150`), the code of a country (`JP`), or a place (`[139.7, 35.7]`: longitude, latitude). A flat map takes the meridian and is cut open on the other side of the globe; a round one has the place itself in its middle. Left out: the middle of `focus`, or Greenwich.':
    '地图正中的内容：经度（`150`）、国家代码（`JP`）或一个地点（`[139.7, 35.7]`，先经度后纬度）。平面地图取其经线，并在地球的另一侧切开；圆形地图以该地点为正中。省略时为 `focus` 的中央，没有 `focus` 时为格林尼治。',
  'How the globe is laid flat: as a sheet (`equal-earth`, `mollweide`, `winkel-tripel`, `equirectangular`, `mercator`, `conic` for one country) or round (`orthographic`, the globe from outside; `azimuthal-equidistant`, distances from the middle). Left out, that of `map`, or `equal-earth`, which keeps the areas.':
    '把地球展平的方式：平面的有 `equal-earth`、`mollweide`、`winkel-tripel`、`equirectangular`、`mercator` 和适合单个国家的 `conic`，圆形的有 `orthographic`（从外面看地球）和 `azimuthal-equidistant`（到中心的距离准确）。省略时为 `map` 自带的方式，没有则为保持面积的 `equal-earth`。',
  'The width of the map divided by its height. Left out, that of what is in the frame, at least 1.':
    '地图的宽度除以高度。省略时为画面内容的比例，且不小于 1。',
  'The outlines. Left out, the light map of the world; `detailed` of `@soroe/maps/detailed`, the parts of one country (`japan` of `@soroe/maps/japan`), or your own.':
    '轮廓数据。省略时为轻量的世界地图；也可以传入 `@soroe/maps/detailed` 的 `detailed`、一个国家的州或省（如 `@soroe/maps/japan` 的 `japan`），或你自己的数据。',
  'A dot on each country that is too small to see: on those with data, on `all`, or on `none`.':
    '给小得看不见的国家加的圆点：加在有数据的国家上、全部加上（`all`），或都不加（`none`）。',
  'Buttons, the wheel with Ctrl or ⌘, a drag and two fingers zoom and move the map.':
    '用按钮、按住 Ctrl 或 ⌘ 的滚轮、拖动和双指来缩放和移动地图。',
  'On a round map, a drag with the mouse or a finger turns the globe, and a click turns it to that place. Left out, it does so with `zoom`.':
    '在圆形地图上，用鼠标或手指拖动会转动地球仪，点击会转到那个地点。省略时与 `zoom` 相同。',
  'How many times closer the map can get. Left out, 8.': '地图最多能放大多少倍。省略时为 8。',
  'A locale for the names and numbers, such as `de-DE`. Left out, that of `UiProvider`, then of the page.':
    '名称和数字使用的区域设置，例如 `de-DE`。省略时使用 `UiProvider` 的，再没有则使用页面的。',
  'What the rows have under the key of `category`.': '各行在 `category` 的键下的值。',
  'Its name, for the legend, the hover and the table.': '类别的名称，用于图例、悬停提示和表格。',
  'Left out, the kinds take the chart colors in order.': '省略时，类别按顺序使用图表颜色。',
  'What the steps are: `Shades of the accent color`.':
    '说明这些色阶是什么的名称：`Shades of the accent color`。',
  'How many steps, with the color itself as one of them.': '色阶的数量，原来的颜色也是其中一级。',
  'The name of the colors for screen readers, in place of the name of the kind.':
    '供屏幕阅读器使用的这组颜色的名称。省略时为配色种类的名称。',
  'Where on the wheel of hues the other colors lie: `complementary` is the one across.':
    '其他颜色取自色相环的哪些位置：`complementary` 是正对面的颜色。',
  "More than one shows a list to choose the kind from: `['complementary', 'triadic']`.":
    "多于一种时会显示选择种类的列表：`['complementary', 'triadic']`。",
  'Only for a part outside of a `ColorGroup`: the color of the text, as `#5b5bd6`.':
    '仅在 `ColorGroup` 之外单独使用时指定：文字的颜色，形如 `#5b5bd6`。',
  'The color behind the text: `#ffffff`.': '文字后面的颜色：`#ffffff`。',
  'The color is the one behind, and `against` is the color of the text.':
    '把这个颜色当作背景色，`against` 则是文字的颜色。',
  'Its name for screen readers, in place of `Contrast`.':
    '供屏幕阅读器使用的名称。省略时为 `Contrast`。',
  'The text of the sample.': '示例中显示的文字。',
  'For the digits of the number: `ar-EG`.': '决定数字写法的区域设置：`ar-EG`。',
  'Which mail of ./mails.ts.': './mails.ts 中的哪一封邮件。',
  '`en`, `ja` or `zh`: the language the mail is written in.':
    '`en`、`ja` 或 `zh`：邮件使用的语言。',
  'Starts with the colors of a mail program in its dark mode.':
    '一开始就使用深色模式下邮件客户端的颜色。',
  'What it does, in a word or two: `Archive`.': '用一两个词说它做什么：`Archive`。',
  '`danger` for what takes something away.': '会去掉东西的操作用 `danger`。',
  'The name of the button that shows the actions, with what they are for: `Actions for Buy milk`.':
    '显示操作的按钮的名称，要说明是哪一项的操作：`Actions for Buy milk`。',
  'One to three, the most used one last: it is at the edge.':
    '一到三个，最常用的放在最后：它在边上。',
  'The row itself.': '行本身。',
  'How loud the voice is now, from 0 to 1: the ring around it grows with it.':
    '当前声音的大小，从 0 到 1：声音越大，周围的环越大。',
  'What it shows, for screen readers. Without it, it is only decoration beside a text that says the same.':
    '显示的是什么，供屏幕阅读器使用。不传时，它只是旁边那段相同文字的装饰。',
  "How loud the voice that is heard now is, from 0 to 1: the person's while listening, the answer's while speaking.":
    '当前听到的声音的大小，从 0 到 1：聆听时是使用者的声音，说话时是回答的声音。',
  'Other words for the state: `Soroe is speaking`.': '表示状态的其他文字：`Soroe is speaking`。',
  'What is being said, as text: the words of the person, or of the answer.':
    '正在说的内容的文字：使用者的话，或回答的话。',
  'The microphone is muted. With `onMuteChange`, a button changes it.':
    '麦克风是否静音。传入 `onMuteChange` 后，会显示切换它的按钮。',
  'Starts the conversation: the button that shows while the state is `idle`.':
    '开始对话：状态为 `idle` 时显示的按钮会调用它。',
  'Ends the conversation: the button that shows while it goes on.':
    '结束对话：对话进行期间显示的按钮会调用它。',
  'The text of the button that starts: `Start talking`.': '开始按钮的文字：`Start talking`。',
  'The text of the button that ends: `End`.': '结束按钮的文字：`End`。',
  'What went wrong, and what to do about it.': '出了什么问题，以及该怎么做。',
  'More buttons beside mute and end.': '静音和结束旁边的其他按钮。',
  'What goes below: the conversation so far as `ChatMessages`.':
    '放在下方的内容：用 `ChatMessages` 显示到目前为止的对话。',
  'What `usePlayer` gives.': '`usePlayer` 返回的值。',
  'The name of the bar for screen readers. Left out, `Player` in the language of the app.':
    '供屏幕阅读器使用的播放条名称。省略时为应用语言的“播放器”。',
  'With it, the cover and the title are a button: to open `NowPlaying`, or the page of the album.':
    '传入后，封面和曲名成为按钮：用来打开 `NowPlaying` 或专辑的页面。',
  'At its end, before the volume: a button for the queue, one to like the track.':
    '放在末端、音量之前：打开播放队列的按钮、收藏曲子的按钮。',
  'Said in place of "This track cannot be played." when the file cannot be read.':
    '文件无法读取时，代替“无法播放这首曲子。”显示的文字。',
  'Without the volume, as on a phone, which has its own buttons for it.':
    '不显示音量，用于手机：手机本身有音量键。',
  'The name of the list for screen readers: the title of the album or the playlist.':
    '供屏幕阅读器使用的列表名称：专辑或播放列表的标题。',
  'The id of the track that is the one in the player.': '播放器里那首曲子的 id。',
  'Whether that track is playing: its sign moves, and a screen reader hears "Now playing".':
    '那首曲子是否正在播放：播放时标记会动，屏幕阅读器会读出“正在播放”。',
  'Called when a track is pressed.': '按下一首曲子时调用。',
  'Small covers in place of the numbers: for a playlist of tracks from many albums.':
    '用小封面代替序号：适合由多张专辑的曲子组成的播放列表。',
  'At the end of each row: a menu, a button to like it.': '放在每一行的末端：菜单、收藏按钮。',
  'The tracks are being fetched: `true`, or the text to say. With tracks there, they stay.':
    '正在获取曲目：传 `true` 或要说的文字。已有的曲目会保留。',
  'They could not be fetched: the message for the user.': '无法获取时给用户看的说明。',
  'With `error`, a button to try again.': '与 `error` 一起传入时，显示重试按钮。',
  'Shown when there are no tracks.': '没有曲目时显示的内容。',
  'The address of the picture. Without one, or when it cannot be read, a note is drawn.':
    '图片的地址。没有或无法读取时画一个音符。',
  'Its side, in any CSS length. Left out, as wide as its place.':
    '边长，可用任意 CSS 长度。省略时与所在位置同宽。',
  'Round, for an artist.': '圆形，用于艺人。',
  'Its name for screen readers. Left out, `Now playing` in the language of the app.':
    '供屏幕阅读器使用的名称。省略时为应用语言的“正在播放”。',
  'With it, a button at the top closes the view: the way back to the page.':
    '传入后，顶部有一个关闭画面的按钮：回到页面的途径。',
  'The words of the track with their times. They follow the song, and a line can be pressed.':
    '带时间的歌词。它们跟随歌曲前进，每一行都可以按。',
  'A dark color behind it, such as what `useCoverBackdrop` makes from the cover. With it the view wears the dark theme, in a light app too, so that the text stays readable.':
    '铺在后面的深色，例如 `useCoverBackdrop` 从封面生成的颜色。传入后，即使在浅色的应用里，画面也使用深色主题，以保证文字清晰可读。',
  'Beside the title: a button to like the track, a menu.': '放在曲名旁边：收藏曲子的按钮、菜单。',
  'Without the list of what plays next.': '不显示接下来播放的列表。',
  'Takes all of the screen: as tall as what holds it, with square corners. Left out, the corners are round.':
    '占满整个屏幕：与所在容器一样高，四角为直角。省略时四角为圆角。',
  'The lines with their times: what `parseLyrics` reads from an `.lrc` file.':
    '带时间的各行：`parseLyrics` 从 `.lrc` 文件读出的内容。',
  'Where the track is, in seconds.': '曲子当前的位置，以秒为单位。',
  'With it, a line can be pressed to go to its time.': '传入后，可以按某一行跳到它的时间。',
  'Its name for screen readers. Left out, `Lyrics` in the language of the app.':
    '供屏幕阅读器使用的名称。省略时为应用语言的“歌词”。',
  'The name of the album, the playlist or the artist.': '专辑、播放列表或艺人的名称。',
  'Under the title: the artist, the year, how many tracks.': '标题下方：艺人、年份、曲目数量。',
  'The address of the cover.': '封面的地址。',
  'Where the title leads: the page of the album.': '标题指向的地址：专辑的页面。',
  'Called when the title is pressed, where there is no `href`.': '没有 `href` 时，按下标题会调用。',
  'With it, a button on the cover plays the album, or pauses it while `playing`.':
    '传入后，封面上有一个播放专辑的按钮；`playing` 时则是暂停。',
  'Whether this album is the one playing: the button stays and shows the sign for pausing.':
    '这张专辑是否正在播放：播放时按钮一直显示，并变成暂停的标记。',
  'A round cover, for an artist.': '圆形封面，用于艺人。',
  'The id of the text field, for a `<label>`. A `FormField` gives it: `(control) => <MarkdownEditor {...control} />`.':
    '文本框的 id，供 `<label>` 使用。`FormField` 会给出它：`(control) => <MarkdownEditor {...control} />`。',
  'The name for screen readers, where no `<label>` or `FormField` names the field.':
    '供屏幕阅读器使用的名称，用于没有 `<label>` 或 `FormField` 为文本框命名的情况。',
  'Marks a text that cannot be used, for the eye and for screen readers.':
    '标记无法使用的文本，对视觉和屏幕阅读器都有效。',
  'The name the text is sent under in a `<form>`.': '文本在 `<form>` 中提交时使用的名称。',
  'The Markdown, kept by the app. Left out, the editor keeps it, beginning with `defaultValue`.':
    '由应用保存的 Markdown。省略时由编辑器保存，从 `defaultValue` 开始。',
  'Called with the whole text at every change: typing, a button, a shortcut.':
    '每次更改时以全文调用：输入、按钮、快捷键。',
  'How many lines high the field is at first. The user can drag it higher.':
    '文本框最初的高度（行数）。用户可以把它拖得更高。',
  'The text can be read, selected and previewed, and not changed.':
    '文本可以阅读、选择和预览，但不能更改。',
  '`false` leaves out the button that shows the text as it will be read.':
    '`false` 时不显示按阅读效果显示文本的按钮。',
  'How the preview reads the text: the props of `Markdown`, the same as where the text is shown later.':
    '预览如何读取文本：`Markdown` 的 props，与之后显示文本的地方相同。',
  'Other words for the buttons. Left out, they are English, Japanese or Chinese by the locale.':
    '按钮的其他文字。省略时按区域设置使用英语、日语或中文。',
  'The widgets, in their order. Plain data: save it, and hand it back the next time.':
    '小组件，按顺序排列。它只是普通数据：保存下来，下次再传入。',
  'What a widget shows.': '小组件显示的内容。',
  'Whether the user can move, resize and remove the widgets now.':
    '用户现在是否可以移动、调整大小和移除小组件。',
  'Called with all widgets after one was moved, resized or removed.':
    '移动、调整大小或移除某个小组件后调用，并传入全部小组件。',
  'At the end of the line of its title, while it is not edited: a `Menu`, a `Link`.':
    '不在编辑时，放在标题行末尾的内容，如 `Menu` 或 `Link`。',
  'The level of the titles.': '标题的级别。',
  'Instead of the widgets when there are none: an `Empty` that says how to add one.':
    '没有小组件时代替显示的内容，如说明怎样添加的 `Empty`。',
  'Lines across the plot at a number that matters, such as a goal. The value axis reaches them, unless `min` or `max` leave them out.':
    '在重要的数值（如目标）处横穿图表的线。数值轴会延伸到这些线，除非它们在 `min` 或 `max` 之外。',
  'What is compared, in a few words: the name of the list for screen readers.':
    '用几个词说明比较的是什么：屏幕阅读器读出的列表名称。',
  'In the order they are shown: sort them yourself, best with the largest first.':
    '按显示的顺序。请自行排序，最好从大到小。',
  'How numbers are written: options of `Intl.NumberFormat`, or a function.':
    '数字的写法：`Intl.NumberFormat` 的选项，或一个函数。',
  'The number that fills the whole line, such as 1 for shares. Left out, the largest.':
    '占满整行的数值，例如比例用 1。省略时为最大的数值。',
  'The color of all bars. Left out, the first chart color.':
    '所有条形的颜色。省略时为第一种图表颜色。',
  'What the chart shows, in a few words: its name for screen readers.':
    '用几个词说明图表显示的内容：屏幕阅读器读出的名称。',
  'The parts, best from the largest to the smallest. Up to about six; put the rest together.':
    '各个部分，最好从大到小。最多约六个，其余的合并成一个。',
  'In the middle of the ring. Left out, the sum of the parts.':
    '圆环中间的内容。省略时为各部分之和。',
  'Small, under the number in the middle: what it counts, such as `Orders`.':
    '中间数字下方的小字：数的是什么，如 `Orders`。',
  'The names of the columns, from start to end: the hours of a day.':
    '各列的名称，从头到尾，如一天中的各个小时。',
  'From top to bottom: the days of a week.': '各行，从上到下，如一周的各天。',
  'The number with the lightest color. Left out, the smallest there is.':
    '颜色最浅的数值。省略时为现有的最小值。',
  'The number with the strongest color. Left out, the largest there is.':
    '颜色最深的数值。省略时为现有的最大值。',
  'The heading of the first column of the table: what the rows are, such as `Day`.':
    '表格第一列的标题：各行是什么，如 `Day`。',
  'What it shows. A heading, and the name of its handle.':
    '显示的是什么。它是标题，也是拖动手柄的名称。',
  'How many of the four columns it takes, 1 to 4. Left out, 1.':
    '占四列中的几列，1 到 4。省略时为 1。',
  'How many rows it takes, 1 to 4. Left out, 1. A row grows with what is in it.':
    '占几行，1 到 4。省略时为 1。行高会随内容增加。',
  'For what says its title itself, such as a `Stat`: the title shows only while `editing`.':
    '用于自己会显示标题的内容，如 `Stat`：标题只在 `editing` 时显示。',
  'Periods to choose with one press, beside the calendar: `Last 7 days`, `This month`.':
    '日历旁边一按即选的时间段，如 `Last 7 days`、`This month`。',
  'In a line chart, a broken line: for what is not measured now, such as last month or a forecast.':
    '在折线图中画成虚线：用于不是当前测得的数据，如上个月或预测。',
  'What it is, written on the line: `Goal`.': '这条线是什么，写在线上，如 `Goal`。',
  'Left out, the color of the text.': '省略时为文字的颜色。',
  'Its name.': '名称。',
  'Its name. A `Link` makes the way to its page.': '名称。传入 `Link` 就能前往对应的页面。',
  'A color of its own, such as for the one that is meant.':
    '这一行单独的颜色，例如用于要突出的那一个。',
  'One of the eight chart colors by its number, or any CSS color.':
    '八种图表颜色之一的编号，或任意 CSS 颜色。',
  'Its name, at the start of the line: `Mon`.': '写在行首的名称，如 `Mon`。',
  'One number for each column, in their order. `null` is a gap: nothing was counted.':
    '每列一个数字，按列的顺序。`null` 是空缺：没有统计。',
  'The id of the field. A `FormField` gives it, and names the field: `(control) => <RichTextEditor {...control} />`.':
    '编辑框的 id。`FormField` 会给出它，并为编辑框命名：`(control) => <RichTextEditor {...control} />`。',
  'The name for screen readers, where no `FormField` names the field.':
    '供屏幕阅读器使用的名称，用于没有 `FormField` 为编辑框命名的情况。',
  'Called with the whole text as Markdown at every change.':
    '每次更改时以 Markdown 形式的全文调用。',
  'How many lines high the field is at least. It grows with the text.':
    '编辑框的最小高度（行数）。它会随文本增高。',
  'The text can be read and selected, and not changed.': '文本可以阅读和选择，但不能更改。',
  'What the slides are, for screen readers: `New products`.':
    '这些幻灯片是什么，供屏幕阅读器使用：`New products`。',
  'One for each stop: a picture, a card. Each needs a `key`.':
    '每个停靠位置一个：图片、卡片。每个都需要 `key`。',
  'How many show side by side. In a narrow place, give fewer.':
    '并排显示的数量。在窄的地方请给更少。',
  'Told the slide that shows, counted from 0, however it got there: a finger, the keys, a button.':
    '收到当前显示的幻灯片的序号，从 0 开始计数。无论是用手指、按键还是按钮移动的，都会调用。',
  'Goes on by itself after this many seconds, and starts over after the last. A button stops it, and it waits while the pointer or the focus is in it. Not for people who asked for less motion.':
    '每隔这么多秒自动前进一张，最后一张之后回到开头。有按钮可以停止；指针或焦点在其中时会等待。对要求减少动效的人不会自动开始。',
  'No row of dots below.': '不显示下方的一排圆点。',
  'What the picture shows, in words. Every picture needs its own.':
    '用文字说明图片里有什么。每张图片都要有自己的说明。',
  'A line below the large picture.': '大图下方的一行文字。',
  'A smaller file for the grid. Left out, `src` is shown there too.':
    '网格中使用的较小文件。省略时网格中也显示 `src`。',
  'The large picture in other formats, the best first, as in `Image`.':
    '大图的其他格式，最好的排在前面，与 `Image` 相同。',
  'What the pictures are, for screen readers: `Photos of the shop`.':
    '这些图片是什么，供屏幕阅读器使用：`Photos of the shop`。',
  'The least width of a picture in the grid: as many columns as fit.':
    '网格中图片的最小宽度：能放下几列就排几列。',
  'Width by height of each picture in the grid. They are cut to it.':
    '网格中每张图片的宽高比。图片会按它裁剪。',
  'The corner the small window starts in. The person can move it.':
    '小窗口最初所在的角。使用者可以移动它。',
  'The `name` of the content whose place this is.': '以这里为位置的内容的 `name`。',
  'The shape of the place, as `16 / 9`.': '位置的形状，写成 `16 / 9`。',
  'What is here while that content is not shown: a button that starts it.':
    '该内容未显示时这里显示的东西：例如开始播放的按钮。',
  'Its format, as `video/webm`. With it the browser skips a file it cannot play without loading it.':
    '格式，写成 `video/webm`。有了它，浏览器不加载就跳过无法播放的文件。',
  'A WebVTT file.': 'WebVTT 文件。',
  'Its language, as `ja`.': '语言，写成 `ja`。',
  'What the menu calls it: `日本語`.': '菜单中显示的名称：`日本語`。',
  'Shows from the start.': '从一开始就显示。',
  'The file. For several formats give `sources` instead.':
    '文件。要给出几种格式时，改用 `sources`。',
  'The same video in several formats, the best first. The browser plays the first it can.':
    '同一视频的几种格式，最好的在前。浏览器播放它能播放的第一个。',
  'What the video is, for screen readers: `How to brew`.':
    '视频的内容，供屏幕阅读器使用：`How to brew`。',
  'A picture that shows until it plays.': '播放前显示的图片。',
  'Captions or subtitles. With them there is a menu that turns them on.':
    '字幕。给出后会有一个打开字幕的菜单。',
  'Width by height of the picture, as `16 / 9`.': '画面的宽高比，写成 `16 / 9`。',
  'Starts by itself. Browsers allow that only without sound: give `muted` too.':
    '自动开始播放。浏览器只在静音时允许：同时给出 `muted`。',
  'Starts over at the end.': '结束后从头开始。',
  'How much is loaded before it plays.': '播放前加载多少。',
  'The speeds in the menu.': '菜单中的速度。',
  'How far the two buttons beside play go, in seconds.': '播放旁边的两个按钮移动的秒数。',
  'Whether the page shows it wide. The player only has the button: the page changes its layout.':
    '页面是否把它显示得很宽。播放器只有按钮：布局由页面改变。',
  'With it there is a theater button. Called with what it should become.':
    '给出后会有影院模式按钮。调用时传入应变成的值。',
  'Said in place of our message, with the same buttons. Also for what only the app knows, such as a failure of its library.':
    '代替默认提示的文字，按钮不变。也用于只有应用知道的失败，例如它的库出错。',
  'Called when the button that tries again is pressed: take a given `error` away here.':
    '按下重试按钮时调用：如果给了 `error`，在这里把它去掉。',
  'What to show when it cannot be played, in place of the message and the download link.':
    '无法播放时显示的内容，代替提示和下载链接。',
  'Called when it cannot be played, with why.': '无法播放时调用，并传入原因。',
  'For formats the browser cannot show, as HEIC or TIFF: asked only when the picture failed, it gives a file the browser can show.':
    '用于浏览器无法显示的格式，例如 HEIC 或 TIFF：只有在图片显示失败时才调用，并返回浏览器能显示的文件。',
  "For streams the browser cannot play itself, as HLS or DASH: asked only then, it feeds the video with the app's own library.":
    '用于浏览器自己无法播放的流，例如 HLS 或 DASH：只有那时才调用，用应用自己的库来播放视频。',
  'The content is on its way. `true` says `Loading`, a text says that instead: `Searching`. It shows after 0.3 seconds, so that a quick answer does not flicker. What is already there stays.':
    '内容正在获取时设置。`true` 显示 `Loading`，传入文字则显示该文字，例如 `Searching`。为了让很快返回的结果不闪烁，它等 0.3 秒才显示。已经显示的内容会保留。',
  'The content could not be fetched: the sentence for the user. It shows in place of the content, or after what is already there.':
    '内容没有取到时给用户看的句子。它代替内容显示，或者跟在已有内容的后面。',
  'Shows `Try again` beside the `error`, and is called when it is pressed.':
    '在 `error` 旁边显示 `Try again`，按下时调用。',
  'Shown when there are no rows, and nothing is loading or failed: an `Empty`.':
    '没有行，并且既没有加载也没有出错时显示的内容：一个 `Empty`。',
  'What shows when there is no item, and nothing is loading or failed: `No members yet`.':
    '没有项目，并且既没有加载也没有出错时显示的内容，例如 `No members yet`。',
  'What is on its way, when `Loading` says too little: `Loading the members`.':
    '`Loading` 说得不够时，写明正在获取什么，例如 `Loading the members`。',
  'Shows at once. Else it waits 0.3 seconds, so that a quick answer does not flicker.':
    '立即显示。否则等 0.3 秒，让很快返回的结果不闪烁。',
  'In the middle of the room it has, for a card or a panel that has nothing else yet.':
    '显示在可用空间的中央，用于还没有其他内容的卡片或面板。',
  'What could not be fetched, for the user: `The members could not be loaded.`':
    '告诉用户什么内容没有取到，例如 `The members could not be loaded.`',
  'Shows the button that tries again, and is called when it is pressed.':
    '显示重试按钮，按下时调用。',
  'The words of that button: `Try again`.': '该按钮的文字，例如 `Try again`。',
  'In the middle of the room it has.': '显示在可用空间的中央。',
  'Interrupts a screen reader. Only when it is the answer to what the user just did.':
    '打断屏幕阅读器。只在它是对用户刚才操作的回应时使用。',
  'What the user did is under way: nothing in the area can be changed or pressed until it is over.':
    '用户的操作正在进行时设置。结束之前，里面的内容不能修改也不能点击。',
  'What is under way, said to screen readers at once and shown after 0.3 seconds: `Saving`. Left out, the area only stops, for where a `Button` with `busy` beside it already says it.':
    '正在做什么，例如 `Saving`。会立即告知屏幕阅读器，0.3 秒后显示在画面上。省略时只停住区域，用于旁边带 `busy` 的 `Button` 已经说明的地方。',
  'Shows a button that stops what is under way, and is called when it is pressed.':
    '显示一个停止当前操作的按钮，按下时调用。',
  'The words of that button: `Cancel`.': '该按钮的文字，例如 `Cancel`',
  'Stops the whole page, with nothing inside it. Only for what must not be interrupted, such as a payment: give it `onCancel` whenever stopping is possible. Escape presses that button.':
    '停住整个页面，里面不放任何内容。只用于付款这类不能被打断的操作。只要可以停止，就传入 `onCancel`。按 Escape 等于按下该按钮。',
  'The form, or the part of the page, that waits. Not with `page`.':
    '需要等待的表单或页面的一部分。不与 `page` 一起使用。',
  'What shows when there is no item, and nothing is loading or failed: `No files yet`.':
    '没有项目，且既不在加载也没有出错时显示的内容，例如 `No files yet`',
  'The address that is open: `/files`, `/files/photos`, `/starred` or `/trash`.':
    '打开的地址：`/files`、`/files/photos`、`/starred` 或 `/trash`。',
  'The file that the preview shows at first.': '最初在预览中显示的文件。',
  'What is in the storage at first.': '最初存有的文件。',
  'What the files are, for screen readers: the name of the folder.':
    '这些文件是什么，供屏幕阅读器使用：填写文件夹的名称。',
  "What is in the folder that is open: files, and the folders in it (`kind: 'folder'`).":
    "打开的文件夹里的内容：文件，以及其中的文件夹（`kind: 'folder'`）。",
  'Rows with columns, or tiles with pictures.': '带有列的行，或带图片的平铺。',
  'A file or a folder is opened: with a press on its name, a double click, Enter or a tap.':
    '文件或文件夹被打开时：点击名称、双击、按 Enter 或轻触都会调用。',
  'The ids of the chosen files. With `onSelect`, each one has a checkbox.':
    '所选文件的 id。传入 `onSelect` 后，每个文件都有复选框。',
  'The columns of the list after the name.': '列表中名称之后的列。',
  'Left out, the browser keeps the order the user asks for. `null`: none, `items` are in order.':
    '省略时由组件记住使用者选择的顺序。`null` 表示不排序，按 `items` 的顺序显示。',
  'The order at first, while the browser keeps it: by name when it is left out.':
    '由组件记住顺序时的初始顺序。省略时按名称排序。',
  'The actions for a file: `MenuItem`s. They open with the button at its end and with a right click. For a file that is one of several chosen ones, `items` are all of them.':
    '文件的操作：由 `MenuItem` 组成。用行尾的按钮或右键点击打开。如果文件是多个所选文件之一，`items` 就是所有所选文件。',
  'Files are dragged into a folder of the list. Offer the same in the `menu`: not everyone drags.':
    '文件被拖入列表中的文件夹时。并非每个人都能拖动，请在 `menu` 里也提供同样的操作。',
  'Files were dropped from the computer, on the list or on a folder in it. Those of a dropped folder come one by one, with the path they had in it.':
    '从电脑拖来的文件被放到列表或其中的文件夹上时。如果放下的是文件夹，其中的文件会逐个列出，并带有它们在文件夹里的路径。',
  'A file got a new name. With it, F2 turns the name into a field.':
    '文件有了新名称时。传入后，按 F2 会把名称变成输入框。',
  'The id of the file whose name is a field now, to start it from the `menu`.':
    '名称当前为输入框的文件的 id，用于从 `menu` 开始重命名。',
  'The field of a name is opened (its id) or is done with (`undefined`).':
    '名称输入框打开时（传入该文件的 id）和结束时（`undefined`）调用。',
  'The Delete key was pressed on a chosen file. Ask first, or offer a way back.':
    '在所选文件上按下 Delete 键时。请先确认，或提供撤销的方法。',
  'Shown when there are no files: an `Empty`.': '没有文件时显示的内容：传入 `Empty`。',
  'The language of the dates, the sizes and the order: `ja`. Left out, it is that of the provider.':
    '日期、大小和排序所用的语言，例如 `ja`。省略时使用 `UiProvider` 的语言。',
  'The files to go through, in the order of the list. Folders are passed over.':
    '依次查看的文件，顺序与列表相同。文件夹会被跳过。',
  'The id of the file that is shown. Left out, the preview is closed.':
    '要显示的文件的 id。省略时预览处于关闭状态。',
  'Another file is asked for, or `undefined` when it is closed.':
    '切换到其他文件时收到它的 id；关闭时为 `undefined`。',
  'What is in the file, by its kind: an `Image`, a `Video`, a `PdfViewer`. Return nothing for one that cannot be shown: its sign and a few words stand there then.':
    '文件的内容，按种类返回 `Image`、`Video`、`PdfViewer` 等。无法显示的文件不返回任何内容，这时会显示该种类的图标和一句话。',
  'What opens the files that `children` returns nothing for, by the ends of their names. The first that fits is used.':
    '用来打开 `children` 没有返回内容的文件，按扩展名选择，使用第一个匹配的。',
  'Where the `viewers` get a file from: its address, a function that fetches it, or a `Blob`.':
    '`viewers` 从哪里获取文件：地址、获取文件的函数或 `Blob`。',
  'The file. Another `id` is read anew.': '要显示的文件。`id` 改变时会重新读取。',
  'Its address, what fetches it, or the file itself.':
    '文件的地址、获取文件的函数，或文件本身（`Blob`）。',
  'What shows it.': '显示内容的查看器。',
  'The buttons at the top, such as to download and to share.': '顶部的按钮，例如下载和共享。',
  'Left out, it is told from the end of the name. A folder has to say `folder`.':
    '省略时根据名称末尾的扩展名判断。文件夹必须写 `folder`。',
  'A small picture of what is in it.': '表示内容的小图片。',
  '`s` for a line of text, `m` for a row, `l` fills the width it has, as on a tile.':
    '`s` 适合一行文字，`m` 适合列表的行，`l` 像平铺那样占满可用宽度。',
  'How many are chosen. With 0 the bar shows `idle`.': '所选的数量。为 0 时显示 `idle`。',
  'Lets go of all of them.': '取消全部选择时调用。',
  'What can be done with them: quiet `Button`s, or a `Menu` for what has no room.':
    '可以对它们做的操作：使用 `quiet` 的 `Button`，放不下的放进 `Menu`。',
  'What stands in the same place while nothing is chosen, such as the filters.':
    '没有选择任何内容时在同一位置显示的内容，例如筛选器。',
  'What was confirmed is under way. Left out, the dialog closes when it is confirmed. Given, `false` too, it stays: while it is `true` nothing in it can be pressed, and once it is over the dialog closes by itself, or stays when there is an `error`.':
    '已确认的操作正在进行。省略时，确认后对话框就会关闭。只要传入（`false` 也算），对话框就会保持打开：为 `true` 期间里面的内容都不能按，结束后自行关闭；有 `error` 时则保持打开。',
  'Why it did not work, for the user. It shows over the buttons, and is read at once.':
    '没有成功的原因，写给用户看。显示在按钮上方，并立即朗读。',
  'Files are on their way, and no more can be added until that is over. Where more can be, leave it out and show each file in an `UploadList`.':
    '文件正在上传，结束之前不能再添加。如果允许添加，请省略它，并用 `UploadList` 显示每个文件。',
  'The new text is being saved: it shows already, and cannot be changed until that is over.':
    '正在保存新的文字：它已经显示出来，结束之前不能修改。',
  'Why it could not be saved, for the user. `value` shows again, and the field starts with the text that was not saved.':
    '没有保存成功的原因，写给用户看。会重新显示 `value`，输入框从没有保存成功的文字开始。',
  'The change is being saved: its knob turns, and a press does nothing until that is over. It keeps the focus, which a `disabled` one loses.':
    '正在保存更改：滑块上有圆环转动，结束之前按下不起作用。与 `disabled` 不同，它会保留焦点。',
  'What it does is going on: it turns, and another press does nothing. As in `Button`.':
    '按下后的操作正在进行：圆环转动，再次按下不起作用。与 `Button` 相同。',
  'With it, a download that is on its way can be stopped.': '传入后，可以停止正在进行的下载。',
  'With it, a download with an `error` gets a button that starts it again.':
    '传入后，带有 `error` 的下载会有一个重新开始的按钮。',
  'With it, a download that is not on its way can be taken away.':
    '传入后，可以移除不在进行中的下载。',
  'What the list is, for screen readers: `Downloads`.':
    '这个列表是什么，供屏幕阅读器使用：`Downloads`。',
  'The download to show. Without one it takes no room. Keep the part itself on the page: it says the end.':
    '要显示的下载。没有时不占空间。组件本身请一直留在页面上，由它播报下载结束。',
  'The next page is on its way.': '正在前往下一个页面。',
  'What screen readers hear, when `Loading` says too little: `Loading the page`.':
    '`Loading` 不够具体时，屏幕阅读器读出的文字：`Loading the page`。',
  'What the files are, for screen readers: `Attachments`.':
    '这些是什么文件，供屏幕阅读器使用：`Attachments`。',
  'With it, a file that is on its way can be stopped.': '传入后，可以停止正在上传的文件。',
  'With it, a file with an `error` gets a button that sends it again.':
    '传入后，带有 `error` 的文件会有一个重新发送的按钮。',
  'With it, a file that is not on its way can be taken off the list.':
    '传入后，不在上传中的文件可以从列表中移除。',
  'The numbers are on their way: `true`, or the words to say it with. With no rows yet, the words are where the plot will be, as high as it. With some, they stay, and the words are below.':
    '正在获取数据：传入 `true`，或用来说明的文字。还没有行时，文字显示在图表的位置上，高度相同。已有的行会保留，文字显示在下方。',
  'What is in it is on its way: `true`, or the words to say it with. It shows inside while the item is open, after the `children` that are there. Give an item that was never opened `children: []`.':
    '正在获取里面的内容：传入 `true`，或用来说明的文字。项目展开时显示在里面，位于已有的 `children` 之后。从未展开过的项目请传入 `children: []`。',
  'What is in it could not be fetched: the sentence for the user. It counts before `loading`.':
    '里面的内容没有获取到时写给用户的句子。优先于 `loading`。',
  'Shows `Try again` beside the `error` of an item, and gets its id when it is pressed.':
    '在项目的 `error` 旁边显示 `Try again`，按下时收到该项目的 id。',
  'Gets what is open then, and the item that was opened or closed: to fetch what is in it.':
    '收到此后展开的项目，以及刚展开或收起的项目，可用来获取里面的内容。',
  'The numbers are on their way: `true`, or the words to say it with. What is already there stays, and the words are below.':
    '正在获取数据：传入 `true`，或用来说明的文字。已有的内容会保留，文字显示在下方。',
  'What shows when there are no numbers, and nothing is loading or failed.':
    '没有数据，并且既不在加载也没有失败时显示的内容。',
  'The numbers could not be fetched: the sentence for the user. It counts before `loading`.':
    '数据没有获取到时写给用户的句子。优先于 `loading`。',
  'What shows in place of the plot when there is no row, and nothing is loading or failed.':
    '没有行，并且既不在加载也没有失败时，代替图表显示的内容。',
  'More about it, such as the size.': '关于它的更多信息，例如大小。',
  'A small picture of it. Without one, the sign of a file shows.': '它的小图。没有时显示文件图标。',
  'It is on its way.': '正在上传。',
  'How much of it has arrived, from 0 to 1. Left out, a ring turns in place of the bar.':
    '已到达多少，从 0 到 1。省略时，用转动的圆环代替进度条。',
  'It has arrived: a check says so. Left out, nothing is said of a file that has not started.':
    '已经到达，会显示对勾。省略时不显示，适合还没有开始的文件。',
  'Why it did not arrive, for the user: `The connection was lost.`':
    '没有到达的原因，写给用户看：`The connection was lost.`',
  'It is on its way to the server.': '正在发送到服务器。',
  'How much of it has arrived, from 0 to 1. Left out, a ring turns.':
    '已到达多少，从 0 到 1。省略时显示转动的圆环。',
  'Why it did not arrive, for the user. It shows in place of the `detail`.':
    '没有到达的原因，写给用户看。代替 `detail` 显示。',
  'With an `error`, a button that sends it again.': '与 `error` 一起传入时，显示重新发送的按钮。',
  // DiagramEditor
  'What the drawing is, in a few words: the name of the editor for screen readers.':
    '用几个词说明这是什么图：屏幕阅读器读出的编辑器名称。',
  'The drawing, as `readDiagram` or `newDiagram` gives it. Another one than the editor passed to `onChange` last is opened anew, without a way back to the one before.':
    '由 `readDiagram` 或 `newDiagram` 得到的图。如果传入的不是编辑器最后传给 `onChange` 的那一个，就会重新打开，并且不能撤销回之前的图。',
  'The drawing to begin with, when the editor keeps it itself.':
    '初始的图，用于由编辑器自己保存图的情况。',
  'An edit was made: once for each step that can be undone, not while something is dragged.':
    '编辑后调用：每个可以撤销的步骤调用一次，拖动过程中不调用。',
  "Ctrl+S or ⌘S on the drawing, and “Save” in the menu. Left out, there is no such item, and the key is the browser's.":
    '在图上按 Ctrl+S 或 ⌘S，以及选择菜单中的“保存”时调用。省略时没有这个菜单项，按键保持浏览器的行为。',
  '“Open” in the menu, when the app has a way of its own to choose a file. Left out, a file from the device is opened.':
    '选择菜单中的“打开”时调用，用于应用以自己的方式选择文件的情况。省略时打开设备上的文件。',
  "The shapes of the reader's own below the list of shapes, when the app keeps them.":
    '用户自己的图形，显示在图形列表下方，用于由应用保存的情况。',
  "The reader's own shapes to begin with, when the editor keeps them itself.":
    '用户自己的图形的初始值，用于由编辑器自己保存的情况。',
  'A shape was kept, or taken out of them.': '保存或删除图形时调用。',
  'Templates of the app, before ours in the window that the File menu opens. `drawing` is the text of a `.drawio` file.':
    '应用自己的模板，在“文件”菜单打开的窗口中排在自带模板之前。`drawing` 是 `.drawio` 文件的文本。',
  'What draws the formulas in the texts: `mathjax` from `@soroe/diagram/math`. It is loaded with the first page that has formulas. Left out, they stay as they are written.':
    '绘制文字中公式的函数：传入 `@soroe/diagram/math` 的 `mathjax`。首次打开含有公式的页面时加载。省略时公式按原文显示。',
  'The name of the files that are downloaded, without the end such as `.drawio`.':
    '下载文件的名称，不含 `.drawio` 这样的扩展名。',
  'What the drawing is on in the dark theme: `theme` for dark paper and colors that suit it, `white` for white paper and the colors of the file.':
    '深色主题下的纸张：`theme` 使用深色纸张和与之相配的颜色，`white` 使用白纸和文件中的颜色。',
  'To look at: it can be moved, zoomed and downloaded, not changed.':
    '只供查看：可以移动、缩放和下载，不能修改。',
  'A locale for the words, such as `ja`. Left out, that of `UiProvider`, then of the page.':
    '界面文字的语言区域，例如 `ja`。省略时用 `UiProvider` 的，其次用页面的。',
  "Words of your own in place of ours: `{ save: 'Publish' }`.":
    "用自己的文字替换内置文字：`{ save: 'Publish' }`。",
  "The keys: `numberKeys`, `decimalKeys`, `latinKeys`, `kanaKeys`, or a layout of the app's own.":
    '按键：`numberKeys`、`decimalKeys`、`latinKeys`、`kanaKeys`，或应用自己的布局。',
  'The id of the field it types into. The keyboard of the device then stays away from that field. Without one it types into the field that has the focus, or had it last.':
    '它输入到的输入框的 id。设备键盘不会在该输入框弹出。不传时，它输入到有焦点的输入框，或最后有过焦点的输入框。',
  'What it is, for screen readers.': '说明它是什么，供屏幕阅读器使用。',
  'The typing keys stand at other places each time, so that nobody reads a PIN from where the fingers go. Each key still says what it types.':
    '输入字符的键每次都在不同的位置，别人就无法从手指的位置读出 PIN 码。每个键仍然会报出它输入的字符。',
  'Lets the keyboard of the device come up too for the field named by `for`.':
    '让设备键盘也在 `for` 指定的输入框弹出。',
  'Hears every key, also where there is no field: a game, a pad of its own.':
    '每按一个键都会调用，没有输入框时也一样：游戏，或应用自己处理的键盘。',
  'What the enter key does in a one-line field. Without it the form of the field is sent.':
    '确定键在单行输入框中做的事。不传时提交输入框所在的表单。',
  'Its name for screen readers. Left out, `Calculator` in the language of the app.':
    '供屏幕阅读器使用的名称。省略时为应用语言中的“计算器”。',
  'The number it starts with, such as what stands in the field it was opened from.':
    '开始时显示的数，例如打开它的输入框里的数。',
  'Called at each `=` with the result, as a number and as text with all its digits (`"0.3"`).':
    '每次按 `=` 时调用，得到结果的数值和包含全部位数的文本（`"0.3"`）。',
  'Adds a button that gives the app the number and its text. A sum that waits for `=` is done first.':
    '添加一个按钮，把数值和它的文本交给应用。还在等 `=` 的计算会先算完。',
  'The text of that button. Left out, `Use this number` in the language of the app.':
    '这个按钮的文字。省略时为应用语言中的“使用这个数”。',
  'The language of the digits, the point and the grouping. Left out, the language of the app.':
    '数字、小数点和分组所用的语言。省略时为应用的语言。',
  'The label. Left out only where something else names it, as the title of a `SettingRow`.':
    '标签。仅当有其他内容为它命名时才省略，例如 `SettingRow` 的标题。',
  'What the setting is, in a few words.': '用几个词说明这是什么设置。',
  'What it changes, and for whom, below the title.': '会改变什么、影响谁，显示在标题下方。',
  'At the end of the row: a `Button`, a `Badge`. A control that needs a label is drawn by a function, and the title becomes its label: `(control) => <Switch {...control} />`.':
    '放在行尾的内容，例如 `Button`、`Badge`。需要标签的控件用函数绘制，标题会成为它的标签，例如 `(control) => <Switch {...control} />`。',
  'The control goes below the text and takes the whole width: a text field, a list of choices.':
    '控件位于文字下方并占满整个宽度，用于文本框或选项列表。',
  'Whether something is changed and not saved. The bar is on the page only then.':
    '是否有尚未保存的更改。只有这时提示条才会出现在页面上。',
  'What the bar says: `You have unsaved changes`.':
    '提示条显示的文字，默认为 `You have unsaved changes`。',
  'Called by the button that saves. Left out, the button sends the form the bar is in, or `form`.':
    '由保存按钮调用。省略时，按钮会提交提示条所在的表单，或 `form` 指定的表单。',
  'Called by the button that puts the saved values back.': '由恢复已保存值的按钮调用。',
  'The id of the form the button sends, where the bar is not inside it.':
    '提示条不在表单内时，按钮要提交的表单的 id。',
  'While it is saved: the button that saves waits, and the other one cannot be pressed.':
    '保存期间使用：保存按钮显示为等待状态，另一个按钮无法按下。',
  'Why it could not be saved, in place of the text. It is read at once.':
    '未能保存的原因，代替原来的文字显示，并会立即朗读。',
  'The name of the button that saves: `Save`.': '保存按钮的名称，默认为 `Save`。',
  'The name of the button that puts the saved values back: `Reset`.':
    '恢复已保存值的按钮的名称，默认为 `Reset`。',
  'Whose picture it is. Its first letters show while there is none.':
    '图片属于谁。没有图片时显示名字的首字母。',
  'The picture as it is kept now.': '当前保存的图片。',
  'Gets the picture that was cut, to send it where the app keeps pictures. While its promise is not settled the button turns; when it rejects, the person is told and can press again.':
    '接收裁剪好的图片，由应用把它发送到保存图片的地方。返回的 Promise 结束之前，按钮显示等待状态；被拒绝时会告知用户，并且可以再按一次。',
  'With it there is a button that takes the picture away. It waits and fails as `onSave` does.':
    '传入后会出现删除图片的按钮。等待和失败的方式与 `onSave` 相同。',
  'The sides of the saved picture, in pixels.': '保存的图片的边长，单位为像素。',
  'Its format, or several, the best first: a browser that cannot write one takes the next.':
    '保存的格式。可以传入多个，按优先顺序排列：浏览器无法写出某个格式时，使用下一个。',
  'From 0 to 1, for WebP and JPEG.': 'WebP 和 JPEG 的质量，取 0 到 1。',
  'The files that can be chosen, as in HTML: `image/png,image/jpeg`.':
    '可以选择的文件，写法与 HTML 相同，例如 `image/png,image/jpeg`。',
  'The largest file that is taken, in bytes. Photos are made smaller in the browser, so few apps need it.':
    '接收的文件大小上限，单位为字节。照片会在浏览器中缩小，所以很少有应用需要它。',
  'For a file the browser cannot show, such as HEIC: gets its address and gives the address or the bytes of a picture the browser can. It is asked only after the browser failed.':
    '用于浏览器无法显示的文件，例如 HEIC：拿到文件的地址，返回浏览器能显示的图片的地址或内容。只在浏览器显示失败之后才会调用。',
  'A button that takes a photo with the camera of the device, where it has one.':
    '显示一个用设备的相机拍照的按钮，仅在有相机的设备上出现。',
  'A line below the buttons: `PNG, JPEG or WebP`.':
    '按钮下方的一行文字，例如 `PNG, JPEG or WebP`。',
  'What `useImageCrop` gave for the picture.': '`useImageCrop` 为这张图片返回的内容。',
  'What is being cut, for screen readers: `Profile picture`.':
    '正在裁剪的内容的名称，供屏幕阅读器使用，例如 `Profile picture`。',
  'The frame is a circle, as an `Avatar` is shown. The file that is written is still a square.':
    '框是圆形，与 `Avatar` 显示的形状相同。写出的文件仍是方形。',
  "Shapes of the frame to choose from: `[{ title: 'Square', ratio: 1 }, { title: '16:9', ratio: 16 / 9 }]`.":
    "可供选择的框的形状，例如 `[{ title: 'Square', ratio: 1 }, { title: '16:9', ratio: 16 / 9 }]`。",
  '`bottom` is a sheet that comes up from the bottom, as on phones: as high as what is in it, and pulling its handle down closes it, as the close button does.':
    '`bottom` 是像手机上那样从底部出现的面板：高度随内容而定，把手柄往下拉可以关闭，关闭按钮也可以。',
  'What it does, in words: `Search the web`.': '用文字说明它做什么：`Search the web`。',
  'What it is called with, in short, beside the name: the words of a search, the name of a file.':
    '简短地写出调用时传入的内容，显示在名称旁：搜索词、文件名等。',
  'Says the state in place of `Running`, `Done`, `Failed`, `Waiting for your answer`, `Not run`.':
    '代替 `Running`、`Done`、`Failed`、`Waiting for your answer`、`Not run` 显示的状态文字。',
  'An icon in place of the check mark that it shows once it is `done`.':
    '代替 `done` 时显示的对勾的图标。',
  'While it is `waiting`, what is asked, above the buttons: `Send this email to Mio?`':
    '处于 `waiting` 时显示在按钮上方的问题：`Send this email to Mio?`',
  'With these, a `waiting` tool shows the buttons. The app then sets the next `state`.':
    '传入后，`waiting` 的工具会显示按钮。之后的 `state` 由应用设置。',
  'Whether what went in and what came out starts open.': '传入和返回的内容是否一开始就展开。',
  'What went in and what came out, folded away: a `CodeBlock`, a `Table`, a picture.':
    '传入和返回的内容，默认折叠：`CodeBlock`、`Table`、图片等。',
  'What the assistant thought. Text, or what the app draws from Markdown.':
    '助手的思考内容。可以是文本，也可以是应用由 Markdown 绘制的内容。',
  'The line that opens it: `Thought for 8 seconds`. Without it, `Thinking` while it comes in and `Thought process` after.':
    '点击后展开的那一行文字：`Thought for 8 seconds`。不传时，接收过程中显示 `Thinking`，之后显示 `Thought process`。',
  'It is still coming in: it is open, and closes when this is over, unless the person chose.':
    '内容仍在接收：保持展开，接收结束后收起；如果用户自己展开或收起过，则保持不变。',
  'Whether it starts open.': '是否一开始就展开。',
  'How far a tool is. `waiting`: it runs only after the person allows it.':
    '工具进行到哪一步。`waiting`：用户允许后才运行。',
  'The pages, in the order of the numbers that the answer uses for them.':
    '答案所依据的页面，按答案中使用的编号排列。',
  'The line that opens them, in place of `3 sources`.':
    '点击后展开的那一行文字，代替 `3 sources`。',
  'Links open in a new tab, so that the conversation stays.': '在新标签页中打开链接，让对话保留。',
  'Which version shows, from 0.': '显示哪个版本，从 0 开始。',
  'How many there are. With one, nothing is drawn.': '版本数量。只有一个时不绘制任何内容。',
  'Told the version to show.': '接收要显示的版本。',
  'What they are, for screen readers, in place of `Versions of this reply`.':
    '供屏幕阅读器使用的名称，说明这是什么的版本，代替 `Versions of this reply`。',
  'Told the choice. Pressing the chosen one again takes it back: `undefined`.':
    '接收所选的评价。再次按下已选的按钮会取消选择：`undefined`。',
  'What the person chose, if anything.': '用户选择的评价（如果有）。',
  'What the field is, for screen readers: `Edit message`.':
    '供屏幕阅读器使用的输入框名称：`Edit message`。',
  'The text as it was sent.': '发送时的文本。',
  'Told the new text, without the space around it. Not told for an empty one.':
    '接收去掉首尾空白的新文本。文本为空时不会调用。',
  'The code.': '代码文本。',
  'The name of the file, shown over it. It tells the language, and what the code is to a screen reader.':
    '显示在上方的文件名。它决定语言，也是屏幕阅读器读出的名称。',
  'The language, when no `name` tells it: `tsx`, `python`. Without either the text has one color.':
    '无法从 `name` 得知时的语言：`tsx`、`python`。两者都没有时，文本为单色。',
  'What the code is, for screen readers, when `name` does not say it.':
    '当 `name` 不能说明时，告诉屏幕阅读器这是什么代码。',
  '`false` leaves the numbers out, as for a few lines in a chat.':
    '`false` 时不显示行号，例如聊天中的几行代码。',
  'The number of the first line, for a piece from the middle of a file.':
    '第一行的行号，用于文件中间的一段。',
  'Lines to point out: `[3, [8, 12]]`.': '要标出的行：`[3, [8, 12]]`。',
  'Scrolls to this line, and to another one when it changes.':
    '滚动到这一行；值改变时滚动到新的行。',
  'Breaks long lines at the edge from the start. The user can change it with the button.':
    '从一开始就在边缘换行。用户可以用按钮切换。',
  '`false` leaves out the bar with the name and the buttons.':
    '`false` 时不显示带有名称和按钮的栏。',
  'More buttons for the bar.': '添加到栏中的按钮。',
  'Comments on lines, which the app keeps: the threads, and what to do with a new one, a reply and the rest.':
    '行上的评论，由应用保存：传入评论串，以及处理新评论、回复等操作的函数。',
  'Something of yours before the number of a line, such as a mark or a small button.':
    '放在行号前的内容，例如标记或小按钮。',
  'As high as the box it is in, and scrolls inside. Else it is as high as the code.':
    '与所在的框一样高，并在内部滚动。否则与代码一样高。',
  'The text before the change.': '更改前的文本。',
  'The text after it.': '更改后的文本。',
  'In place of the two texts: what `git diff` or `diff -u` wrote, of one file or of several.':
    '代替两段文本：`git diff` 或 `diff -u` 的输出，可以包含一个或多个文件。',
  'The name of the file, shown over the changes. It tells the language. A patch says the names itself.':
    '显示在更改上方的文件名，并决定语言。补丁本身带有文件名。',
  'The language, when no name tells it: `tsx`, `python`.':
    '无法从名称得知时的语言：`tsx`、`python`。',
  'What the changes are, for screen readers, when `name` does not say it.':
    '当 `name` 不能说明时，告诉屏幕阅读器这是什么更改。',
  'One column (`unified`), or before and after side by side (`split`). The user can change it. In a narrow place it is always one column.':
    '单列（`unified`），或更改前后左右并排（`split`）。用户可以切换。在较窄的地方始终是单列。',
  'So many lines that did not change stay around each change. The others wait behind a button. `Infinity` shows all.':
    '每处更改前后保留多少未更改的行。其余的行用按钮展开。`Infinity` 显示全部。',
  'Breaks long lines at the edge from the start, in one column. Side by side they always break.':
    '单列时从一开始就在边缘换行。左右并排时始终换行。',
  '`false` leaves out the bar with the name, the counts and the buttons.':
    '`false` 时不显示带有名称、行数和按钮的栏。',
  'Something of yours before the numbers of a line, such as a mark or a small button.':
    '放在一行的行号前的内容，例如标记或小按钮。',
  'As high as the box it is in, and scrolls inside. Else it is as high as the changes.':
    '与所在的框一样高，并在内部滚动。否则与更改内容一样高。',
  'Draws a block of code, such as with the `CodeViewer` of `@soroe/code`. Left out, or when it returns nothing, the block has one color. Keep it outside of your component, so that the text is not drawn anew each time.':
    '绘制代码块的函数，例如使用 `@soroe/code` 的 `CodeViewer`。省略或没有返回内容时，代码块为单色。请放在组件外面，以免每次都重新绘制文本。',
  'Told on the button and on Escape.': '按下按钮或 Escape 时调用。',
  'The names of the buttons, in place of `Send` and `Cancel`.':
    '按钮的名称，代替 `Send` 和 `Cancel`。',
  // FontViewer
  'The font: its address, or the bytes of the file. TrueType, OpenType, WOFF or WOFF2.':
    '字体的地址，或文件的字节。支持 TrueType、OpenType、WOFF 和 WOFF2。',
  'The name of the viewer for screen readers. Left out, the name in the font.':
    '供屏幕阅读器使用的查看器名称。省略时为字体中的名称。',
  'The text to begin with. Left out, a sentence in the language of the app, or what the font has.':
    '开始时显示的文字。省略时为应用语言的一句话，或字体包含的字符。',
  'Unpacks a WOFF2 (Brotli) in browsers that do not do it for a page, such as Chrome: from a package like `brotli-dec-wasm`. Without it, those show the sample only.':
    '在不向页面提供 WOFF2（Brotli）解压的浏览器（例如 Chrome）中用来解压的函数，可以来自 `brotli-dec-wasm` 这样的包。省略时，这些浏览器只显示示例。',
  'Comments on the font and on its characters: the app keeps them, and the viewer shows them.':
    '对字体和其中字符的评论：由应用保存，由查看器显示。',
  'The font is there: what is in it.': '字体加载完成时调用，得到它的内容。',
  'The font could not be shown: `missing`, `network` or `invalid`.':
    '字体无法显示时调用，原因是 `missing`、`network` 或 `invalid`。',
  'The language of the names and numbers. Left out, the language of the app.':
    '名称和数字所用的语言。省略时为应用的语言。',
  'For its place on the page, such as the height: what does not fit scrolls.':
    '用于它在页面上的位置，例如高度。放不下的部分会滚动。',
  'The model: its address, or its bytes (`Uint8Array`, `ArrayBuffer`, `Blob`). Keep the same object while the file is the same.':
    '模型的地址或字节（`Uint8Array`、`ArrayBuffer`、`Blob`）。文件不变时请保持同一个对象。',
  'What the model shows, in a few words: a screen reader says it in place of the picture.':
    '用几个词说明模型是什么：读屏软件会读出它来代替图像。',
  'Where the model is seen from: a name, or a camera of your own. When it changes, the viewer goes there. Left out, `corner`, and `front` for the person in a VRM.':
    '从哪里看模型：视角的名称，或自定义的相机。改变时查看器会转到那里。省略时为 `corner`，VRM 中的人物则为 `front`。',
  "Brings the person in a VRM to life: `() => import('@pixiv/three-vrm')`, which the app installs. It is called when a VRM is opened. Left out, the person is shown standing as in the file.":
    "让 VRM 中的人物动起来：`() => import('@pixiv/three-vrm')`，由应用安装。打开 VRM 时调用。省略时，人物保持文件中的姿势站立。",
  'Which way is up in the file, for a model that lies on its side. Left out, `z` for STL and 3MF and `y` for the others.':
    '文件中哪个方向朝上，用于横躺着的模型。省略时，STL 和 3MF 为 `z`，其他为 `y`。',
  "The address of a folder with a copy of three.js's `draco/`, for a glTF that is compressed with Draco.":
    '存放 three.js 的 `draco/` 副本的文件夹地址，用于以 Draco 压缩的 glTF。',
  'The model is there: its size, how many triangles it has, its animations.':
    '模型已加载：告知它的尺寸、三角形数量和动画。',
  'The model could not be shown. `error.kind` says why: `missing`, `network`, `invalid`, `parts`…':
    '模型无法显示时调用。原因在 `error.kind` 中：`missing`、`network`、`invalid`、`parts` 等。',
  'What reads and draws the model. Left out, three.js (`three`, which the app installs).':
    '读取并绘制模型的引擎。省略时为 three.js（由应用安装的 `three`）。',
  "Words of your own in place of ours: `{ details: 'About it' }`.":
    "用自己的文字替换内置文字：`{ details: 'About it' }`。",
  'The text that is copied, or a function that makes it once the button is pressed.':
    '要复制的文本，或在按下按钮时生成文本的函数。',
  'The picture that is copied: a file, an address, or a function that makes the file. It is copied as a PNG. With `text` too, the place it is pasted into takes the one it can show.':
    '要复制的图片：文件、地址，或生成文件的函数。会以 PNG 格式复制。如果同时传入 `text`，粘贴的地方会使用它能显示的那一个。',
  'Told when it is on the clipboard.': '放进剪贴板后调用。',
  'Told what the browser said when nothing was copied, and what that means: `denied`, `unsupported` or `failed`. The words are shown here already.':
    '没能复制时，接收浏览器返回的错误和它的原因：`denied`、`unsupported` 或 `failed`。原因的文字已由此组件显示。',
  "Other words for the reasons: `{ unsupported: 'Select the address and copy it.' }`.":
    "替换各个原因的文字：`{ unsupported: 'Select the address and copy it.' }`。",
  'Asks for the best the device can do, such as GPS. It takes longer and uses more of the battery.':
    '使用设备最精确的方式，例如 GPS。需要更长时间，也更耗电。',
  'How many seconds it may take after the person allowed it: 15.':
    '用户允许之后最多等待多少秒：15。',
  'Takes a location that is at most so many seconds old, without measuring again: 0.':
    '如果已有不早于这个秒数的位置，就直接使用，不再重新测量：0。',
  'Another way to find it, in place of the browser: for a test, or for an app in a shell of its own.':
    '代替浏览器获取位置的方式：用于测试，或运行在自有外壳中的应用。',
  'Told where the device is. Nothing is sent: the app decides what to do with it.':
    '接收设备的位置。不会发送到任何地方，如何使用由应用决定。',
  'Told why there is no location. The words are shown here already.':
    '接收没有得到位置的原因。原因的文字已由此组件显示。',
  "Other words for the reasons: `{ denied: 'Type your address below.' }`.":
    "替换各个原因的文字：`{ denied: 'Type your address below.' }`。",
  'Else `Use current location`.': '省略时为 `Use current location`。',
  'Said to screen readers once it is found: `Location found`.':
    '找到之后屏幕阅读器读出的文字：`Location found`。',
  'As in `Button`.': '与 `Button` 相同。',
  'What is in the file: its text, not its address.': '文件的文本内容，不是它的地址。',
  'What the file is, in a few words: the name of the table for screen readers.':
    '用几个词说明这是什么文件：读屏软件读出的表格名称。',
  'What is between the cells. Left out, it is told from the first rows: `,`, a tab, `;` or `|`.':
    '单元格之间的分隔符。不传时根据开头几行判断：`,`、制表符、`;` 或 `|`。',
  '`false` when the first row is data too. The columns are then called A, B, C.':
    '第一行也是数据时传 `false`。各列命名为 A、B、C。',
  '`false` takes away the field that searches the rows.': '传 `false` 可去掉搜索行的输入框。',
  'What is in the file: its text, not its address. Several values on a line each (JSON Lines) are fine too. For a value of your program give `JSON.stringify(value)`.':
    '文件的文本内容，不是它的地址。每行一个值（JSON Lines）也可以。程序中的值请传入 `JSON.stringify(value)`。',
  'What the file is, in a few words: the name of the tree for screen readers.':
    '用几个词说明这是什么文件：读屏软件读出的树的名称。',
  'How many levels are open at first, else 1.': '最初展开的层数，默认为 1。',
  '`false` takes away the field that searches keys and values.':
    '传 `false` 可去掉搜索键和值的输入框。',
  'The texts of the cells, row by row; or how many rows there are and a function that gives a text.':
    '按行排列的单元格文本；或者行数加上一个返回文本的函数。',
  'What stands in front of a row, else its number from 1.':
    '行首显示的文字，默认为从 1 开始的编号。',
  'The height of the rows in pixels, or of each one. With 0 a row is hidden. Else 28.':
    '行高（像素），也可以逐行指定。为 0 时隐藏该行。默认为 28。',
  'Draws what is in a cell, in place of its text.': '绘制单元格的内容，代替文本。',
  'The look of a cell: its color, its lines, how its text is aligned.':
    '单元格的外观：颜色、边框和文字对齐方式。',
  'Cells that are one. Rows and columns count from 0.': '合并的单元格。行和列从 0 开始计数。',
  'The first rows and columns that stay in sight. Not where they would take more than half of it.':
    '始终可见的前几行和前几列。如果会占去一半以上的可见区域，则不固定。',
  'Light in the dark theme too, for cells that bring their own colors.':
    '在深色主题中也保持浅色，用于自带颜色的单元格。',
  'Words to mark in the cells.': '在单元格中标记的词语。',
  'Comments on the cells: the app keeps them, and the viewer shows them.':
    '对单元格的评论：由应用保存，查看器负责显示。',
  'Comments on the values: the app keeps them, and the viewer shows them.':
    '对值的评论：由应用保存，查看器负责显示。',
  'Something at the end of a cell, such as the pin of a comment. The titles are in row -1.':
    '单元格末尾的内容，例如评论的标记。标题在第 -1 行。',
  'Another cell was chosen, with a press or the keys. The titles are in row -1.':
    '通过点按或按键选择了另一个单元格。标题在第 -1 行。',
  'While somebody is asked to point at a cell: the next press or Enter is for this.':
    '请用户指定单元格时传入：下一次点按或 Enter 会交给它。',
  'Chooses a cell and brings it into sight, each time it is another object.':
    '选择一个单元格并让它进入视野，每次传入另一个对象时执行。',
  'Buttons for what is chosen, beside `Copy`.': '用于所选内容的按钮，位于“复制”旁。',
  'Which column the rows are sorted by, for the arrow in its head.':
    '行按哪一列排序，用于标题中的箭头。',
  'The head of a column was pressed. Without it the heads only name the columns.':
    '点击列标题时调用。不传时，标题只显示列名。',
  'Whose steps: `ios` for any browser on an iPhone or iPad, `mac` for Safari on a Mac. `browser` is for a page that opened inside another app, such as a messenger: how to open it in the browser first.':
    '显示哪种步骤：iPhone 或 iPad 上的任何浏览器用 `ios`，Mac 上的 Safari 用 `mac`。页面在消息应用等其他应用里打开时用 `browser`：先说明如何在浏览器中重新打开。',
  'What it is so far: `[]` for a new one. All of it can be kept as JSON, and given to a `Guide`.':
    '目前的步骤。新建时为 `[]`。全部可以保存为 JSON，并直接传给 `Guide`。',
  'Called with every change, also while somebody types. Keeping it is up to the app.':
    '每次修改都会调用，输入文字时也一样。由应用负责保存。',
  'One after the other. All but `text` with markup and `target` functions can be kept as JSON.':
    '依次显示的步骤。只要不使用带标记的 `text` 和函数形式的 `target`，就可以保存为 JSON。',
  'It is over: `done` after the last step, `closed` when the person had enough. With the step they were at.':
    '引导结束时调用：走完最后一步为 `done`，用户中途关闭为 `closed`，并附上当时的步骤。',
  'The step to show, from 0, for an app that keeps it, such as over a new page. Else the guide keeps it.':
    '要显示的步骤，从 0 开始。供自行保存步骤的应用使用，例如跨越新加载的页面。省略时由引导自己保存。',
  'What a step is about is not on the screen: the page has changed, and the guide has not.':
    '步骤所说明的位置不在屏幕上时调用：页面变了，而引导没有更新。',
  'Whether all but what the step is about gets darker. It can be used all the same.':
    '是否让所说明位置以外的部分变暗。变暗的部分照常可用。',
  'The address. It becomes a link only when it is a web address or a path of your own site.':
    '地址。只有网页地址或您自己网站的路径才会成为链接。',
  'What the page calls itself. Left out, its address.': '页面自己的标题。省略时显示其地址。',
  'What the page says is on it. A long one is cut off.': '页面对自身内容的说明。过长时会被截断。',
  'The address of its picture. One that cannot be loaded is left out.':
    '页面图片的地址。无法加载的图片不会显示。',
  'What the picture shows, if the page says so.': '图片所展示的内容（如果页面提供了的话）。',
  'The name of the site. The host of the address always stands beside it.':
    '网站名称。旁边始终显示地址的主机名。',
  'The address of the small sign of the site.': '网站小图标的地址。',
  '`large` puts the picture above the words, `small` a square beside them.':
    '`large` 把图片放在文字上方，`small` 在文字旁边放一张方形图片。',
  'While the app is asking for the page: the address can be followed already.':
    '应用正在请求页面信息时使用。此时地址已经可以打开。',
  'At the end of the card: an `IconButton` that takes it away.':
    '放在卡片末端的内容，例如移除卡片的 `IconButton`。',
  '`_blank` opens the page in a new tab.': '`_blank` 会在新标签页中打开页面。',
  'What the link is to your page, as in `<a rel>`: `nofollow ugc` for one that a visitor wrote.':
    '链接与您页面的关系，与 `<a rel>` 相同。访客写的链接用 `nofollow ugc`。',
  'What the page is called. A long one is written smaller, and cut when it is still too long.':
    '页面标题。较长时会缩小，仍放不下时截断。',
  'A sentence below it, for up to three lines.': '标题下面的说明，最多三行。',
  'The name of the site or the app, at the bottom.': '显示在底部的网站或应用名称。',
  'Its sign before the name, about 44 pixels high: an `<img>` with a width and a height. React and Preact take an `<svg>` too.':
    '名称前的标志，高约 44 像素：写明宽和高的 `<img>`。React 和 Preact 也可以使用 `<svg>`。',
  'A picture on the right: a whole address, or the file itself as a `data:` address.':
    '右侧的图片：完整地址，或以 `data:` 地址写入的文件本身。',
  '`cover` fills the box and cuts the edges, `contain` shows all of the picture.':
    '`cover` 填满边框并裁掉边缘，`contain` 显示整张图片。',
  'Your own color for the line above the title: `#0a7d55`.': '标题上方线条的颜色，例如 `#0a7d55`。',
  'The typeface, where the page or the program that draws has one of yours: `Inter`.':
    '字体名称，用于绘制图片的页面或程序已加载您自己字体的情况，例如 `Inter`。',
  'What the page is called, without the name of the site.': '页面标题，不含网站名称。',
  'The whole address of the page with its `https://`, without what only tracks or signs in the visitor.':
    '页面的完整地址，以 `https://` 开头，不含仅用于跟踪或登录的参数。',
  'What is on the page, in one or two sentences.': '用一两句话说明页面内容。',
  'The picture of the card. 1200 by 630 fits most sites.': '卡片的图片。1200 × 630 适合多数网站。',
  'The name of the site or the app.': '网站或应用的名称。',
  'The language of the page: `ja`, `en-US`.': '页面的语言，例如 `ja`、`en-US`。',
  '`article` for a post or a piece of news.': '文章或新闻使用 `article`。',
  'On X: a `large` picture above the words, or a `small` square beside them. Left out, `large` with a picture.':
    '在 X 上的显示方式：`large` 在文字上方显示大图，`small` 在旁边显示方形图。省略时，有图片即为 `large`。',
  "The address of the page's oEmbed answer, for places that show the page itself.":
    '页面 oEmbed 响应的地址，用于直接嵌入页面的网站。',
  'What is in it: any elements, marked with `dragList`, `dragItem` and `dropPlace`, and a `DragHandle` in the items that have a button to drag them by.':
    '里面的内容：用 `dragList`、`dragItem` 和 `dropPlace` 标记的任何元素。需要用按钮拖动的项目里放一个 `DragHandle`。',
  'Called when items come to another place in their list, or to another list. `moveItems`, `moveBetween` and `moveInTree` make the new data of it.':
    '项目移到列表中的其他位置或其他列表时调用。`moveItems`、`moveBetween` 和 `moveInTree` 由此得出新的数据。',
  'Called when items come onto a `dropPlace`, with where in it: a folder, a bin, a canvas.':
    '项目放到 `dropPlace`（文件夹、回收站、画布）上时调用，并给出在其中的位置。',
  'The ids of the selected items: who drags one of them takes all along.':
    '选中项目的 id。拖动其中一个，全部一起移动。',
  'Whether these items may go to the list or the place with this id. Left out, all may.':
    '这些项目是否可以去这个 id 的列表或位置。省略时都可以。',
  'How it shows where an item goes. `room`: the item follows the pointer, and the others make way. `line`: nothing moves until it is let go, for long texts. A table always has the line.':
    '如何显示项目会去哪里。`room`：项目跟随指针，其他项目让出位置。`line`：松开之前什么都不移动，适合长文本。表格总是用线。',
  'What it moves: `Buy milk`. The button is called `Move Buy milk`.':
    '它移动的是什么，例如 `Buy milk`。按钮的名称是 `Move Buy milk`。',
  'The whole name of the button instead.': '改用的完整按钮名称。',
  'What is drawn on: a photo, a page of a PDF, a plan, a card.':
    '在什么上面绘制：照片、PDF 页面、图纸、卡片等。',
  'What is under the drawing, for screen readers: `Photo of the kitchen`.':
    '绘图下面的内容的名称，供屏幕阅读器使用，例如 `Photo of the kitchen`。',
  'The drawing, if the app keeps it: what `onChange` told last, or what was saved. Plain data, for JSON, whose places are in thousandths of the width of what is drawn on.':
    '由应用保存的绘图：`onChange` 最后给出的内容，或之前保存的内容。是可以转为 JSON 的普通数据，位置以被绘制内容宽度的千分之一为单位。',
  'The drawing at the start, when the app only listens.':
    '开始时显示的绘图，用于应用只接收 `onChange` 的情况。',
  'Told the whole drawing after each stroke, text, erasing, undo and redo.':
    '每次画线、写字、擦除、撤销和重做之后，会收到整个绘图。',
  'The tools in the bar, in this order. `laser` leaves nothing in the drawing: it is for showing others.':
    '工具栏中的工具，按此顺序排列。`laser` 用于向他人指示，不会留在绘图中。',
  'The tool in hand at the start. With `none` a finger still scrolls the page over it.':
    '开始时选中的工具。为 `none` 时，用一根手指仍可在上面滚动页面。',
  'The colors to draw with, each with a name, in place of the six. The first is in hand at the start.':
    '用来代替自带六种颜色的颜色及其名称。开始时选中第一个。',
  'Only shows the drawing: no bar, and what is under it can be used.':
    '只显示绘图：没有工具栏，下面的内容可以操作。',
  'The tools in the bar, in this order.': '工具栏中的工具，按此顺序排列。',
  'Told the color that was picked, and the element it was read from where the browser has no eyedropper.':
    '会收到拾取的颜色；浏览器没有取色器时，还会收到读取颜色的元素。',
  'Pixels of the picture for one of the page. A very large element gets fewer. Default: 2.':
    '页面的一个像素对应图片的几个像素。非常大的元素会减少。默认为 2。',
  'Space around the element, in pixels of the page, so that its shadow is in the picture. Default: 0.':
    '元素四周的空间，让阴影也进入图片。单位是页面的像素，默认为 0。',
  'A CSS color behind it. Without one, it is see-through where the element paints nothing.':
    '背后的 CSS 颜色。省略时，元素没有绘制的地方是透明的。',
  'The element that the picture is of: a CSS selector, or a function that finds it. This button is never in the picture.':
    '要生成图片的元素：CSS 选择器，或查找它的函数。这个按钮本身不会出现在图片中。',
  'The name of the file, without its ending.': '文件名，不带扩展名。',
  'What it offers, in this order: formats to save, and `copy`. With one, the button does it at once; with more, it opens a menu.':
    '提供的操作：保存的格式和 `copy`，按此顺序排列。只有一个时按下按钮就执行，有多个时打开菜单。',
  'Else `Save as a picture`.': '省略时为 `Save as a picture`。',
  'Told when the file is saved, or the picture is on the clipboard.':
    '文件已保存或图片已放入剪贴板时调用。',
  'Told why there is no picture. The words are shown here already.':
    '会收到没有生成图片的原因。给用户的说明已由组件显示。',
  'The color of the card, for both themes or one for each. The text on it is black or white by itself.':
    '卡片的颜色。两种主题可以共用一个，也可以各用一个。上面的文字会自动变成黑色或白色。',
  'A picture over the whole front. Choose `color` close to it: the text is black or white after that.':
    '铺满正面的图片。文字是黑是白由 `color` 决定，请选择与图片接近的颜色。',
  'What it is made of: how it shines when it is turned.': '卡片的材质，决定转动时如何反光。',
  'Which side is seen, where the app decides: the back while the security code is typed.':
    '由应用决定显示哪一面时使用，例如输入安全码时显示背面。',
  'The side it starts with, where the card itself keeps it.':
    '由卡片自己记住显示哪一面时，最初显示的那一面。',
  'Told when the person turns it over.': '用户翻面时调用。',
  'It comes in with a turn when it is first seen: for one card that was just added or opened.':
    '第一次出现在屏幕上时，会转着进入。用于刚添加或刚打开的一张卡片。',
  'It only shows: nothing turns it, and it has no button. For cards in a list.':
    '只用于显示：不能转动，也没有按钮。用于列表中的卡片。',
  'Without the button below that turns it over. Then give another way: not everybody can drag.':
    '不显示下方的翻面按钮。并非所有人都能拖动，请提供其他方式。',
  'What the card is, for screen readers. Else `Member card`.':
    '告诉屏幕阅读器这是什么卡片。省略时为“会员卡”。',
  'Whose members they are: the name of a shop, a gym, a library.':
    '是哪里的会员：商店、健身房、图书馆等的名称。',
  'Its sign, before the name.': '放在名称前面的标志。',
  'The name of the member.': '会员的姓名。',
  'A picture of the member.': '会员的照片。',
  'The number of the member.': '会员号。',
  'What kind of member: `Gold`.': '会员的种类，例如 `Gold`。',
  'What else is on it: since when, until when.': '卡片上的其他内容：从何时起、到何时止。',
  'What is held to a scanner, on the back: a `QrCode`, a `Barcode` or a picture of one. It lies on white, and no light moves over it.':
    '背面供扫描的内容：`QrCode`、`Barcode` 或它们的图片。它放在白底上，光不会从上面经过。',
  'Small print on the back.': '背面的小字。',
  'What the card is, for screen readers. Else `Payment card`.':
    '告诉屏幕阅读器这是什么卡片。省略时为“支付卡”。',
  'Who gave it out: a name, or a picture of it.': '发卡方：名称或其图片。',
  'The sign of the network, such as Visa. None comes along: they belong to the networks.':
    'Visa 等卡组织的标志。它们归各卡组织所有，因此没有附带。',
  'What is typed so far, in a form. The digits that are missing are dots.':
    '表单中目前已输入的卡号。缺少的数字显示为圆点。',
  'The last four digits of a card that is kept: all an app should know of it.':
    '已保存卡片的最后四位数字：应用只应知道这些。',
  'The name on the card.': '卡片上的姓名。',
  'Until when it can be used, as it is written on the card: `09/29`.':
    '有效期，按卡片上的写法，例如 `09/29`。',
  'The security code, on the back.': '背面的安全码。',
  'With the sign that it pays without being put in.': '带有可以免插卡支付的标志。',
  'What it lets in to: the name of the event, or `Tokyo → Kyoto`.':
    '是什么票：活动名称，或 `Tokyo → Kyoto`。',
  'Above the title: `Admit one`, the name of the airline.':
    '标题上方的文字：`Admit one`、航空公司的名称等。',
  'A picture at the top of the ticket.': '票券顶部的图片。',
  'Date, gate, seat.': '日期、登机口、座位等。',
  'What is held to a scanner, on the stub: a `QrCode`, a `Barcode` or a picture of one. It lies on white, and no light moves over it.':
    '票根上供扫描的内容：`QrCode`、`Barcode` 或它们的图片。它放在白底上，光不会从上面经过。',
  'Below the code: the number of the ticket.': '代码下方的内容，例如票号。',
  'It was let in: the stub is torn off, and it has a stamp.': '已入场：票根被撕下，并盖上印章。',
  'What is on the back: the way there, the rules. Without it the ticket only leans.':
    '背面的内容：路线、规则等。省略时票券不能翻面，只会倾斜。',
  'What the card is, for screen readers: `Library card`.':
    '告诉屏幕阅读器这是什么卡片，例如 `Library card`。',
  'What is on its front.': '正面的内容。',
  'What is on its back. Without one it cannot be turned over, and only leans.':
    '背面的内容。省略时不能翻面，只会倾斜。',
  'The id of a device in the list, such as `iphone18pro`, `pixel11` or `macbookair13`; or the size of its screen, for one that is not in it. `devices` has them all with their names.':
    '列表中机型的 id，例如 `iphone18pro`、`pixel11`、`macbookair13`；不在列表中的机型则传入屏幕的尺寸。`devices` 中有全部机型及其名称。',
  'What is on the screen. A picture, a video or an `<iframe>` fills it; anything else has the size of the real screen to lay itself out in, and gets smaller with the device.':
    '屏幕上显示的内容。图片、视频和 `<iframe>` 会铺满屏幕；其他内容按真实屏幕的大小排版，再随设备一起缩小。',
  'A phone or a tablet on its side.': '把手机或平板横放。',
  'How wide the whole device is drawn, in pixels. Left out, it is as large as its screen says. It is never wider than its place on the page.':
    '整个设备绘制的宽度（像素）。省略时按屏幕的实际尺寸绘制。不会超出所在位置的宽度。',
  'The color of the screen where nothing is on it, and of the strip beside the camera of a phone.':
    '屏幕空白处以及手机摄像头两侧区域的颜色。',
  'The side it is seen from: `left`, `right`, `above`, `below` or `corner`, or degrees up to 75. `x` tips it, more than 0 faces up; `y` turns it, more than 0 faces right.':
    '从哪一侧看：`left`、`right`、`above`、`below`、`corner`，或最大 75 的角度。`x` 是上下倾斜，大于 0 时朝上；`y` 是左右转动，大于 0 时朝右。',
  'Lets the user turn it, by dragging or with the arrow keys: called with the new `angle`. While it is given, a press on the device turns it, and does not reach what is on the screen.':
    '让用户通过拖动或方向键转动它，调用时传入新的 `angle`。传入期间，按住设备会转动它，无法点到屏幕上的内容。',
  'The camera to begin with: `back`.': '最先使用的相机：`back`。',
  'Another place the picture comes from, in place of the camera: for a test, or for an app in a shell of its own.':
    '代替相机的画面来源：用于测试，或运行在自有外壳中的应用。',
  'The kinds to look for. Fewer are read faster, and with fewer mistakes. Else QR codes and the barcodes on goods and parcels.':
    '要查找的种类。越少读取越快，出错也越少。省略时查找二维码以及商品和包裹上的条形码。',
  'Makes a reader for the browsers that have none, such as every one on an iPhone. It is called only there.':
    '为自己不能读取码的浏览器创建读取器，例如 iPhone 上的所有浏览器。只在这些浏览器中调用。',
  'What is scanned, for screen readers: `Ticket`.': '扫描的是什么，供屏幕阅读器使用：`Ticket`。',
  'Gets what was read. Anyone can print a code: check it before you open an address or add a product.':
    '接收读到的内容。任何人都可以打印码：打开网址或添加商品之前请先检查。',
  'Told why nothing can be read. The words are shown here already.':
    '接收无法读取的原因。原因的文字已由此组件显示。',
  'Stays on for the next code: for a list of products. The same code counts again once it was out of sight for 2 seconds.':
    '读到之后保持打开，等待下一个码：用于连续扫描商品。同一个码离开画面 2 秒后会再次计入。',
  'Starts by itself when it comes on the page: for a dialog that a press on `Scan` opened.':
    '出现在页面上时自动开始：用于按下 `Scan` 后打开的对话框。',
  "Other words for the reasons: `{ noReader: 'Type the number of the ticket.' }`.":
    "替换各个原因的文字：`{ noReader: 'Type the number of the ticket.' }`。",
  'The text of the button that starts: `Scan a code`.': '开始按钮的文字：`Scan a code`。',
  'The line below the picture: `Hold the code inside the frame`.':
    '画面下方的一行文字：`Hold the code inside the frame`。',
  'The size of the picture to ask for, in pixels: 1,920 by 1,080. The browser gives the nearest it has.':
    '向相机请求的画面大小，单位为像素：1,920 × 1,080。浏览器会使用最接近的大小。',
  'Told why there is no camera.': '接收没有相机的原因。',
  'The format: `image/jpeg`. A browser that cannot write it gives a PNG, and the `type` of the blob says so.':
    '照片的格式：`image/jpeg`。不能写出该格式的浏览器会给出 PNG，可从 `blob` 的 `type` 得知。',
  'From 0 to 1, for WebP and JPEG: 0.92.': '0 到 1，用于 WebP 和 JPEG：0.92。',
  'What is photographed, for screen readers: `Receipt`.':
    '拍摄的是什么，供屏幕阅读器使用：`Receipt`。',
  'Gets the photo. Nothing is sent anywhere: the app uploads the `blob`, or shows it.':
    '接收照片。不会发送到任何地方：由应用上传或显示 `blob`。',
  'Hands over each photo at once, and stays on for the next. Else the person looks at it first, and can take it again.':
    '每拍一张就立即交出，并保持打开以便继续拍摄。否则用户会先查看照片，也可以重新拍摄。',
  'Starts by itself when it comes on the page: for a dialog that a press on `Take a photo` opened.':
    '出现在页面上时自动开始：用于按下 `Take a photo` 后打开的对话框。',
  "Other words for the reasons: `{ denied: 'Choose a file below.' }`.":
    "替换各个原因的文字：`{ denied: 'Choose a file below.' }`。",
  'The text of the button that starts: `Use the camera`.': '开始按钮的文字：`Use the camera`。',
  "Other words for the reasons why there is no code: `{ tooLong: 'Use a shorter address.' }`.":
    "替换无法生成代码的各个原因的文字：`{ tooLong: 'Use a shorter address.' }`。",
  'What it is for decides it: `ean_13` (JAN) and `upc_a` for products, `itf` for boxes, `codabar` (NW-7) for parcels and libraries, `code_128` for any ASCII text.':
    '按用途选择：商品用 `ean_13`（JAN）和 `upc_a`，箱子用 `itf`，快递和图书馆用 `codabar`（NW-7），任意 ASCII 文本用 `code_128`。',
  'How wide the narrowest bar is, in pixels.': '最窄的条的宽度，以像素为单位。',
  'How high the bars are, in pixels.': '条的高度，以像素为单位。',
  'Whether the value stands below in letters, for people, and for when the code cannot be read.':
    '是否在下方用文字显示内容，供人阅读，也用于代码无法扫描时。',
  'What it holds. The last digit of a product code may be left out: it is worked out from the others.':
    '代码的内容。商品代码的最后一位可以省略，会由其他数字算出。',
  'What it is for, said to screen readers. Else `Barcode` and the value.':
    '代码的用途，供屏幕阅读器读出。省略时为 `Barcode` 加上内容。',
  'How much of it may be dirty or covered: about 7, 15, 25 or 30 percent. It becomes stronger by itself where that costs no space.':
    '可以被弄脏或遮住多少：`L`、`M`、`Q`、`H` 依次约为 7%、15%、25%、30%。在不增大代码的前提下会自动提高。',
  'The light edge, in cells. Readers need the 4 it has: less only where the page around it is white too.':
    '周围的白边，以格为单位。扫描需要默认的 4 格；只有周围的页面也是白色时才可以减少。',
  'In pixels, with the edge.': '包括白边在内的宽度，以像素为单位。',
  'What it holds: an address, or any other text. Up to 2,331 bytes, but a short one is easier to read.':
    '代码的内容：地址或任何文本。最多 2,331 字节，但越短越容易扫描。',
  'What it is for, said to screen readers: `Code for the menu`. Else `QR code`.':
    '代码的用途，供屏幕阅读器读出，例如 `Code for the menu`。省略时为 `QR code`。',
  'A small picture in the middle, for the eye only. It covers a part of the code, so the level becomes `H`.':
    '放在正中的小图片，只供观看。它会遮住代码的一部分，因此 `level` 会变为 `H`。',
  'What is rolled, as players write it: `d20`, `2d6 + 3`, `1d8 + 1d4`. Dice have 4, 6, 8, 10, 12, 20 or 100 sides; up to 20 dice.':
    '要掷的骰子，采用玩家常用的写法：`d20`、`2d6 + 3`、`1d8 + 1d4`。面数为 4、6、8、10、12、20 或 100，最多 20 个。',
  'Called when the dice have come to rest, with each value and the total.':
    '骰子停下后调用，传入每个点数和总和。',
  'A roll made elsewhere, such as on your server; `null` before the first one. A new object is thrown onto the tray. There is no button then: your app decides when to roll.':
    '在别处（例如服务器上）掷出的结果；第一次之前为 `null`。传入新的对象时，骰子会掷到托盘上。这时没有按钮，由应用决定何时掷。',
  'Its name for screen readers. Left out, `Dice` in the language of the app.':
    '供屏幕阅读器读出的名称。省略时为应用语言中的 `Dice`。',
  'What it measures, written at the axis: `Lines changed`.':
    '它衡量什么，写在轴旁：`Lines changed`。',
  'Logarithmic: each step is ten times the one before. For numbers from very small to very large, such as sizes and durations. Numbers that are not above zero have no place on it.':
    '对数轴：每一格是前一格的十倍。适合从很小到很大的数字，例如大小和时长。不大于零的数字在上面没有位置。',
  'Where the axis starts. Left out, at a round number below the smallest value.':
    '轴的起点。省略时，为最小值以下的一个整数刻度。',
  'Where the axis ends. Left out, at a round number above the largest value.':
    '轴的终点。省略时，为最大值以上的一个整数刻度。',
  'How its numbers are written: options of `Intl.NumberFormat`, or a function.':
    '这条轴的数字写法：`Intl.NumberFormat` 的选项，或一个函数。',
  'What is under `group` in the rows of this series.': '这个系列的行中，`group` 键下的值。',
  'Its name, for the legend, the points and the table.': '它的名称，用于图例、点和表格。',
  'A filled dot or a ring. Left out, the series take turns, so that the color is not the only sign.':
    '实心点或圆环。省略时各系列轮流使用，这样颜色不是唯一的标志。',
  'What is special about these points, for the legend, the points and the table: `Took over a day`.':
    '这些点有什么特别，用于图例、点和表格：`Took over a day`。',
  'Says whether the point of a row is one of them.': '返回某一行的点是否属于它们。',
  'One row for each point.': '每个点一行。',
  'The key of the name of a point.': '点的名称所在的键。',
  'What is measured from left to right.': '从左到右衡量什么。',
  'What is measured from bottom to top.': '从下到上衡量什么。',
  'The key of the kind of a point: each kind is a series, with its color and its shape.':
    '点的种类所在的键：每一种是一个系列，有自己的颜色和形状。',
  'The kinds of points, with their names. Rows of any other kind are left out. Left out, every kind there is.':
    '点的种类及其名称。其他种类的行不显示。省略时，显示所有出现的种类。',
  'Points that stand out: they are larger, and on top of the others.':
    '突出显示的点：它们更大，并且在其他点之上。',
  'Lines across the plot at a number of `y` that matters, such as a goal. The axis reaches them, unless its `min` or `max` leave them out.':
    '在重要的 `y` 数值处横穿绘图区的线，例如目标。轴会延伸到那里，除非它的 `min` 或 `max` 把它排除在外。',
  'The key of what tells the rows apart. Left out, `id`; rows without one go by their place in `data`.':
    '用来区分各行的键。省略时为 `id`；没有它的行按在 `data` 中的位置区分。',
  'The id of the point that is chosen, or `null` for none. Left out, the chart keeps it itself.':
    '选中的点的 id，没有则为 `null`。省略时，由图表自己记住。',
  'Called with the id and the row of a point that is clicked, tapped or reached with the arrow keys, and with `null` when none is chosen any more.':
    '点击、轻触或用方向键选中一个点时，以它的 id 和行调用；取消选择时以 `null` 调用。',
  'The height of the plot in pixels, without the legend and the names of the axes. Left out, 240.':
    '绘图区的高度，以像素为单位，不含图例和轴的名称。省略时为 240。',
  'The names of the series and of the highlight above the plot. Left out, they are there when there are two series or a highlight.':
    '绘图区上方的系列名称和突出显示的名称。省略时，有两个系列或有突出显示时出现。',
  'The heading of the first column of the table: what a point is, such as `Pull request`.':
    '表格第一列的标题：点是什么，例如 `Pull request`。',
  'The heading of the column with the series. Left out: "Group", in English, Japanese or Chinese.':
    '系列所在列的标题。省略时为“类别”，有英文、日文和中文。',
};

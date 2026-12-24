## components-barcode

把内容变成条形码，供扫描器读取：商品、包裹、会员卡、货架。

- 种类（`kind`）由读取的一方决定。名称与浏览器的 `BarcodeDetector` 相同
- 商品代码的最后一位省略时会自动算出，写了则会检查是否正确
- 深色主题下也是白底黑条，并带有扫描器需要的白边
- `barcodeSvg` 和 `codeImage` 可以把同样的代码做成文件

## components-barcode--kinds

商品用 `ean_13`、`ean_8` 和 `upc_a`，箱子用 `itf`，快递和图书馆用 `codabar`。`code_128` 可以放入任意 ASCII 文本。

## components-barcode--small

不显示下方的文字，高度较低，条较细：用在已经显示了号码的地方。

## components-barcode--wrong-number

有一位数字输错，最后一位对不上。原因会显示在代码的位置。

## components-calculator

和桌上的计算器用法相同：四则运算、百分比和正负号。

- 每一步在按下一个键时计算，从左到右：`2 + 3 × 4 =` 是 20，和桌上的计算器一样
- 小数按十进制计算，所以 `0.1 + 0.2` 是 `0.3`。结果最多显示 12 位
- 除以 0，或者位数太多无法显示时，数字的位置显示一条消息。按 `C` 清除
- 可以用键盘输入：数字、`+ - * /`、Enter 或 `=`、Backspace、`%`，清除用 Escape 或 Delete
- 小数点、分组和负号随语言而定
- 不会把文本当作算式来执行

## components-calculator--division-by-zero

无法得到数字时，原因显示在数字的位置，之后只有 `C` 可以继续。

## components-calculator--for-a-field

放在金额输入框旁边：计算器打开时带着输入框里的数，`onUse` 把结果放回输入框。

## components-calculator--in-german

小数点、分组和负号随语言而定：这里是德语。

## components-conversationlist

消息应用的对话列表。每一行显示最后一条消息、正在输入的提示或未发送的草稿，以及未读数量。

- 顺序由应用决定：先放置顶的对话，再按从新到旧排列
- 每一行是按钮，传入 `href` 时是链接。图标和圆点的含义也会以文字告诉读屏软件
- 对对话的操作以 `Menu` 的形式放在 `actions` 中
- `loading` 和 `error` 的文字代替对话显示。已有对话时，显示在它们下方

## components-conversationlist--actions

每一行的末尾都有一个 `Menu`。

## components-conversationlist--nothing

第一个对话开始之前，或者搜索没有结果时。

## components-conversationlist--loading

正在获取对话时。

## components-conversationlist--failure

已有的对话会保留。传入 `onRetry` 后会显示重试按钮。

## components-datatable--load-more-button

行分批到达，这里用按钮加载。这样的表格请在服务器上排序和筛选。

## components-eventtimeline

把大量事件按每小时或每天一行排列。

- 同一行的事件是并排的圆点。按下该行即可展开，用文字显示
- 颜色、形状和大小是给眼睛看的。`kinds` 的名称和 `title` 用文字说明同样的内容
- 故障等持续一段时间的情况，显示为行旁边的色带
- 没有事件的小时或日期合并为一行
- 事件不多、希望文字始终可见时，请使用 `Timeline`

## components-eventtimeline--days

每行代表一天。事件非常多的日子只画 60 个圆点，优先画大的，并写出剩余数量。

## components-eventtimeline--half-a-year

半年的日期。看不见的行在滚动到之前不会计算布局。

## components-eventtimeline--still-going-on

传入 `from` 和 `to` 时，两端没有事件的时间也会显示。没有结束时间的时段表示仍在继续。

## components-filebrowser

以行或平铺方式排列存储中的文件和文件夹。

- 点击即可选择文件。按住 Shift、Ctrl 或 Cmd 可以选择多个。点击名称、双击、按 Enter 或轻触即可打开
- 所有操作都可以用键盘完成：方向键、空格、F2、Delete、Ctrl+A，以及名称的开头几个字符
- 传入 `onMove` 后可以把文件拖进文件夹，传入 `onFiles` 后可以从电脑拖入文件。并非每个人都能拖动，请在 `menu` 和按钮里也提供同样的操作
- 它不保存文件，也不发送任何内容。这些由你的应用完成，再传入新的 `items`

## components-filebrowser--tiles

适合图片和视频。方向键可以向四个方向移动。

## components-filebrowser--own-column

`'modified'` 和 `'size'` 是现成的。自定义列的写法与 `DataTable` 相同。

## components-filebrowser--on-their-way

正在上传的文件会立即出现在列表中，带有 `busy` 和 `progress`。

## components-filebrowser--first-load

第一批文件到达之前的 `loading`。

## components-filebrowser--no-files

用 `empty` 说明在这里可以做什么。

## components-filepreview

在整个窗口中显示文件，并可以切换到下一个。

- 用按钮和左右方向键依次查看 `items`。文件夹会被跳过。按 Escape 关闭
- 组件只绘制外框。文件的内容由你的应用按种类提供：`Image`、`Video`、`PdfViewer`
- 无法显示的文件不返回任何内容，这时会显示该种类的图标和一句话。请在 `actions` 里提供下载的方法
- 其余文件由 `viewers` 按扩展名打开。预览从 `source` 获取文件，并提示正在加载、加载失败或文件过大

## components-filepreview--viewers

查看器会收到文件的内容，并占满名称下方的整个区域。

## components-filecontent

在页面中显示一个文件的内容，例如放在详细信息旁边或消息里。要占满整个窗口，请使用 `FilePreview`，它的 `viewers` 作用相同。

- 组件会获取文件，并提示正在加载、加载失败或文件过大
- 内容由 `viewer` 显示。带有查看器的包各导出一个，自己写也只需几行

## components-filecontent--failure

文件没有加载成功。按下按钮会重新获取：这里第二次会成功。

## components-filecontent--too-large

文件超过了查看器的 `maxBytes`。如果文件带有 `size`，在获取之前就能知道。

## components-filethumbnail

代表文件的小图片，或其种类的图标。

- 种类根据名称末尾的扩展名判断。文件夹必须写 `kind="folder"`
- 没有 `src`，或图片无法加载时，显示图标
- 屏幕阅读器会读出种类。请在旁边写上名称

## components-filethumbnail--every-kind

图片、文件夹，以及每个种类的图标。

## components-iconpicker

从 `@soroe/icons` 的图标中按名称搜索并选择，还可以选定样式和颜色。用于用户在应用中创建的文件夹、标签或项目。

- `onChange` 给出一个值 `{ name, iconStyle, color }`。它是纯文本，可以直接保存，由 `PickedIcon` 绘制
- 自带的颜色在浅色和深色背景上都能看清。用 `colors` 传入自己的颜色，用 `onlyColors` 去掉选择其他颜色的按钮
- 用 `icons` 和 `iconStyles` 限定可选项
- 名称和搜索词有英语、日语和中文。它们与图形一起在选择器首次显示时加载；没有选择器的应用不会加载
- `IconPickerButton` 是显示所选图标的按钮，按下后在旁边打开选择器

## components-iconpicker--beside-a-name

放在文件夹名称旁边的例子：按钮显示所选的图标，按下另一个图标后选择器关闭。

## components-iconpicker--drawn-again

`PickedIcon` 根据保存的值绘制已选图标的例子，大小与文字一致。

## components-iconpicker--chosen

已经选好图标时的例子：选择器打开时停在该图标的位置，并以所选的样式和颜色显示。

## components-iconpicker--few-to-choose-from

只提供部分图标、两种样式和品牌颜色的例子。

## components-iconpicker--japanese

日语的例子：名称、分组和搜索的语言由提供者的语言决定。

## components-list

把同一类项目从上到下排列。有 `onLoadMore` 时，项目分批到达。

- 在末尾自动加载，或用按钮加载（`more="button"`）：后面有页脚时请用按钮
- `loading` 和 `error` 时，已有的项目会保留，提示显示在末尾
- 没有更多时请省略 `onLoadMore`。用 `noMore` 说明
- `actions` 在每一行末端放按钮或菜单
- 屏幕阅读器会读出正在加载，以及到达了多少个

## components-list--actions

文字换行时，按钮仍留在行的末端。

## components-list--infinite-scroll

末尾进入视野时，下一批就会到达。

## components-list--load-more-button

按下按钮加载下一批。下面的页脚仍然够得着。

## components-qrcode

把文本变成二维码，供手机扫描。代码在页面上算出，不会发送到任何地方；在服务器上也能运行。

- 深色主题下也是白底黑格，因为扫描需要这样
- 印在纸上宽度不要小于 2 厘米，屏幕上不要小于 120 像素
- 请在旁边也放上链接，供已经在用手机的人和看不到二维码的人使用
- `qrCodeSvg` 和 `codeImage` 可以把同样的二维码做成文件

## components-qrcode--make-and-save

生成代码的页面：输入文本，看到代码，然后复制，或保存为 PNG 或 SVG。

## components-qrcode--no-code

内容为空，或超出一个二维码的容量时，原因会显示在它的位置。要换成别的文字，请传入 `errors`。

## components-qrcode--with-link

指向同一个地方的链接，供不需要相机的人使用。

## components-qrcode--with-logo

`logo` 在正中放一张图片。它会遮住一部分，因此二维码会用最强的纠错级别。

## components-selectionbar

显示选择了多少行或文件，以及可以对它们做什么。

- 放在 `FileBrowser` 或 `DataTable` 上方，选择 0 个时也保留：高度不变，下面的内容不会跳动。这时显示 `idle`
- 所选数量变化时，屏幕阅读器会读出
- 两三个操作用 `quiet` 按钮，其余放进 `Menu`

## components-selectionbar--nothing-chosen

没有选择任何内容时显示 `idle`。

## components-virtuallist--infinite-scroll

列表末尾进入视野时，更多的行就会到达。

## icons

`@soroe/icons` 的全部图标。用英文单词搜索，点击即可复制它的 import 语句。

- 每个图标都是一个组件，应用里只会包含你 import 的那些
- 大小和颜色跟随周围的文字。只有想改变时才设置 `size` 或 CSS 的 `color`
- 屏幕阅读器会跳过它。如果只靠图标表达意思，请加上 `label`

## icons--in-components

把图标元素直接传给组件。其他图标库的图标也可以：大小和颜色由组件决定。

## icons--props

大小、颜色、线条粗细、填充浓度（`tone`）和无障碍名称都是每个图标的 props。不写时跟随周围的文字。

## icons--styles

同一组图标的四种样式。每一种都是外层元素上的 CSS：实心是 `--soroe-icon-solid: 1`，双色调是 `--soroe-icon-tone: 0.2`，锐角是 `--soroe-icon-cap: square` 加 `--soroe-icon-join: miter`。在主题里用 `iconStyle` 和 `iconCorners` 选择。只让一个图标变成实心，写 `<HeartIcon solid />`。

## icons--in-a-theme

想一次改变多个图标时，在外层元素上用 CSS：颜色用 `color`，线条用 `--soroe-icon-stroke`。

## examples-file-storage

只用组件搭建的文件存储界面：文件夹、上传、预览、共享和回收站。复制 `stories/files/` 里的文件，并把你的请求写进 `useStorage.ts`。这个示例不会发送任何内容。

## examples-file-storage--open-folder

打开文件夹，再用上方的链接返回。

## examples-file-storage--chosen

列表上方的栏里显示可以对所选文件做的操作。

## examples-file-storage--uploading

正在上传的文件会立即出现在列表中。

## examples-file-storage--downloading

切换到其他文件夹后，下载仍会显示在底部。正在下载的可以逐个停止。

## examples-file-storage--table-preview

以文本形式保存的表格，用对应的查看器打开。方向键在单元格之间移动，而不是切换文件。

## examples-file-storage--no-preview

应用无法显示的文件：显示其图标，以及下载的方法。

## examples-file-storage--move

不用拖动也能移动：从菜单或上方的栏里操作。

## examples-installable-app

可以安装、离线也能用的网页应用给用户看的提示，由 `Notice`、`Dialog` 和 `InstallSteps` 组成，可以整个复制。代码在 `packages/ui-catalog/stories/appHints.tsx`。

- 应用知道的状态通过 props 传入。示例本身不调用浏览器的功能，也不调用 Service Worker
- 只在有用的时候建议安装一次，对已经拒绝的人不再提示
- 不要自行重新加载页面：正在输入而没有保存的内容会丢失
- 在页面里说明处于离线状态，页面保持原样。页面完全无法显示时，使用 `kind="offline"` 的 `ErrorPage`

## examples-installable-app--install

在 Chrome 和 Edge 中，按下按钮后由浏览器询问。

## examples-installable-app--install-from-menu

在 iPhone 上，按钮会打开步骤。

## examples-installable-app--new-version

一直显示到按下按钮为止：没有人能保证在几秒内按到它。

## examples-installable-app--offline

没有网络连接时，一直显示在内容上方。

## examples-small-app

只用这些组件搭建的小型 Web 应用。没有为界面写过一行 CSS。

## examples-change-the-look

外观可以在两个地方改变。两者都只通过 CSS 变量生效，所以组件不会重新绘制。

- 整个应用：`UiProvider` 的 `tokens`。颜色、圆角、文字和组件的大小、字体。浅色和深色可以使用不同的颜色
- 单个组件：`size` 和 `accent`。颜色上面的文字会自动选用更易读的黑色或白色

## examples-change-the-look--light-accent

在浅色上，文字会变成黑色。

## examples-manage-a-team

一个有两个页面的小型应用。它把外框（`AppLayout`）、页面跳转（`navigate`）、表格中的菜单、对话框中的表单和轻提示组合在一起，
没有写任何 CSS。键盘和指针的操作由 `e2e/uiApp.spec.ts` 在真实的浏览器中验证。

## examples-account-emails

账号发出的邮件：确认邮箱地址、登录、通知账号发生了变化。每封邮件都有主题、邮件列表中显示的一行文字、HTML 和纯文本，
由同一份内容生成，提供英文、日文和中文。

- 它们是可以复制的示例（`stories/emails/`），不是 `@soroe/ui` 的组件：邮件客户端不读取 CSS 变量，所以设计令牌以具体值写在每个 `style` 中
- HTML 由表格和内联样式组成，没有图片、脚本和网络字体。深色用于遵循 `prefers-color-scheme` 的邮件客户端
- 填入的每个值（名称、邮箱地址、链接）都会先做无害化处理；链接如果不是指向你自己主机的 `https` 地址，邮件就不会生成
- 每封邮件都说明发生了什么、要做的一件事、它的有效时间，以及收到意料之外的邮件时该怎么做

这里没有发送邮件的代码。此页面只是在框架中显示邮件，并不是邮件客户端。

## examples-account-emails--confirm-address

注册之后，在一天内点击一次的链接。

## examples-account-emails--verification-code

需要输入的验证码。邮件写明不要把验证码告诉任何人，以及没有在登录时该怎么做。主题在锁屏的手机上也会显示，所以验证码不放在主题中。

## examples-account-emails--reset-password

只在该地址有账号时发送。请求重置的页面在两种情况下显示相同的文字。

## examples-account-emails--password-changed

在修改之后发送，并说明如何取回账号。

## examples-account-emails--new-sign-in

说明时间、设备和大致地点。

## examples-account-emails--invitation

邀请人和团队的名称来自他人，所以作为长度有限的纯文字显示，并且不放进按钮。

## examples-account-emails--confirm-new-address

发往新地址。确认之前，账号仍使用原来的地址。

## examples-account-emails--address-changing

发往原地址。阻止更改的链接在更改之后仍然有效。原地址现在可能已经属于别人，所以新地址只显示一部分。

## examples-account-emails--deletion-planned

说明删除的日期，以及在此之前如何取消。

## examples-account-emails--payment-failed

邮件写明绝不会通过邮件索取卡号。

## examples-account-emails--receipt

列出付款的内容。发票依法必须包含的项目因国家而异，这里不包含。

## components-accordion

把同类的 `Disclosure` 排在一起，例如常见问题。

- 标题是真正的标题元素（`level`），屏幕阅读器用户可以在标题之间跳转
- 如果只允许打开一个，给它们相同的 `name`。需要对比内容时不要这样做，因为打开一个会关闭另一个

## components-applayout

应用的外框。在 `UiProvider` 中放一个，就有了背景、文字、顶部的栏和侧边的页面列表，不写 CSS 也能开始。

- 窗口较窄时（760px 以下），页面列表放进用按钮打开的 `Drawer`。通过链接跳转后它会关闭
- 内容放在 `<main>` 中。第一次按 Tab 键时，会出现跳到那里的链接
- `width` 是内容宽度的上限。像登录这样只有一个小内容时，用 `width="s"` 和 `center`
- 不写 `title`、`actions` 和 `nav` 时，不显示栏
- `aside` 是内容旁边、末端一侧的第二个侧边：详情、设置、聊天等。栏里的按钮可以关闭和打开它，`asideLabel` 是它的名称
- 面向手机有两项：把放主要页面的 `BottomNav` 传给 `tabs`，它只在窄窗口的底部显示；传入 `back`，栏的开头会多一个回到上一级的链接

## components-applayout--aside-narrow

手机的宽度。`aside` 放进由同一个按钮打开的 `Drawer`。

## components-applayout--aside-resizable

加上 `asideResizable` 后，可以拖动边缘，在 240px 到 640px 之间改变宽度。用键盘时：按 Tab 移到边缘，再按方向键、Home 或 End。
`onAsideWidthChange` 会告知宽度，可以保存下来供下次访问使用。

## components-applayout--back

位于另一个页面之下的页面。栏开头的链接回到上一级。

## components-applayout--folded

用 `navCollapsible="rail"` 时，菜单按钮不会隐藏页面列表，而是把它收成一列只有图标的窄栏。标题仍是图标的名称和提示，所以请给每一项加上 `icon`。
加上 `navResizable` 后，可以像 `aside` 一样拖动页面列表的边缘，在 180px 到 480px 之间改变宽度。

## components-applayout--narrow

手机的宽度。页面列表收在按钮里。

## components-applayout--nav-collapsible

加上 `navCollapsible` 后，菜单按钮在宽窗口中也会出现，可以把页面列表收起来。

## components-applayout--tabs

手机应用的样子：主要页面排在底部的栏里，页面滚动时它留在原处。宽窗口不显示它。

## components-applayout--with-aside

`aside` 显示在内容旁边的末端一侧。栏末端的按钮可以关闭和重新打开它，关闭期间空出的位置归内容使用。
滚动内容时，它会留在窗口中。

## components-badge

用圆角边框显示简短的词或数字。不要用在可以点击的东西上。

不要只靠颜色传达信息：`Dot` 旁边一定要有表达同样意思的文字。

## components-badge--with-icon

用 `icon` 在文字前放一个图标，颜色与文字相同。即使没有图标，只看文字也要能明白。

## components-board

把卡片分列排放，例如按状态划分的任务。移动卡片有三种方法。

- 拖动手柄，也可以拖到另一列。按 Escape 取消
- 在手柄上按方向键：上下在列内移动，左右移到相邻的列
- 按下手柄后出现的按钮（为既不能拖动也不能用键盘的人准备）

卡片在应用的状态里是一个列表，每张卡片写明所在列的 id。`onMove` 会收到整个列表。

## components-board--cards

用 `children` 绘制卡片：这里还显示了负责人和类别。

## components-board--empty-column

列可以是空的：卡片可以像放进其他列一样放进去。

## components-busyarea

在用户的操作（保存、发送）结束之前，让表单或页面的一部分保持原样的组件。

- 里面的内容不能修改也不能点击，所以不会重复发送。已输入的内容会保留，焦点留在按下的按钮上
- `label` 会立即告知屏幕阅读器，0.3 秒后才显示在画面上。马上结束的操作什么也不显示
- 结束后，用提示条或 `Notice` 告知结果。失败后一切都可以再次使用，已输入的内容也还在
- 传入 `onCancel` 会显示一个停止按钮。`page` 会停住整个页面，只用于不能被打断的操作
- 正在获取内容时，请使用 `loading` 或 `Loading`

## components-busyarea--failure

按下按钮后表单停住，得到回应后恢复。焦点仍在按钮上，失败后可以接着已输入的内容继续。

## components-busyarea--whole-window

加上 `page` 后，整个页面会像对话框那样停住，结束后焦点回到原处。按 Escape 等于按下停止按钮。没有 `onCancel` 就无法退出，所以只用于几秒内结束的操作。

## components-busyarea--whole-window-locked

没有 `onCancel` 时，什么都不能关闭它：无论按多少次 Escape，还是按手机的返回键，都一样。

## components-busyarea--with-action

传入 `onCancel` 后，提示中会出现一个按钮。停住期间只有这个按钮可以使用。

## components-button

执行操作的按钮。用动词写明"会发生什么"。

- `tone="primary"` 用于当前界面中最重要的操作，只放一个。无法撤销的操作用 `danger`
- 工具栏和行内用 `quiet`（指向之前不显示边框）。行很窄时再加上 `size="s"`
- 提交表单的按钮要写 `type="submit"`（不写则是 `button`）
- 打开或关闭对话框时，不用 `onClick`，而是把对话框的 `id` 传给 `opens` / `closes`
- 按下后需要等待时用 `busy`。焦点保持不动，再按一次也不会发生任何事
- 在行或表格等狭小的地方用 `IconButton`。看起来像按钮的链接用 `ButtonLink`
- 后退和前进这类为同一件事服务的按钮，可以用 `ButtonGroup` 连在一起。在 `label` 中写明它们的共同用途

## components-button--group

连成一个形状，两个按钮之间只有一条线。`label` 只会被读一次。

## components-calendar

从一个月中选择日期。选择一段时间用 `RangeCalendar`。

- 日期是 `2026-12-22` 这样的字符串。没有时刻也没有时差，所以生日不会错位
- 方向键按天移动，Home 和 End 到一周的两端，Page Up 和 Page Down 按月移动，加上 Shift 则按年移动
- 文字、数字、一周的第一天、周末、书写方向和历法都跟随 `locale`。这些全部由浏览器提供
- 要显示其他历法，可以写成 `ja-JP-u-ca-japanese`（日本年号）。传入和得到的日期始终是公历的 `2026-12-22`
- 节假日等用 `noteOf` 传入：日期上会出现圆点，名称显示在下方。组件不自带节假日列表
- `fill` 让日历占满所在位置的宽度，例如在手机上
- 如果"今天"由店铺所在地的时间决定，使用 `today={todayIn('Asia/Tokyo')}`
- 方向键也能到达不可选的日期（`min`、`max`、`isOff`），这样听屏幕阅读器的人也能知道哪些日期不可选

## components-calendar--wide

`fill` 让日历占满所在位置的宽度，例如在手机上。

## components-calendar--countries

各个国家的顺序、数字和周末都不同。最后四个不是公历。

## components-calendar--era-change

年号交替的时候：1 月 7 日之前是昭和 64 年，8 日起是平成元年。标题显示焦点所在日期的年号。

## components-calendar--holidays

节假日。焦点或指针到达日期时，名称显示在下方。屏幕阅读器会在日期之后读出名称。

## components-calendar--some-days-off

到年底为止，周末除外。

## components-carousel

并排的幻灯片，滚动着一张张看。

- 用手指或滚轮可以移动，按钮和圆点也可以；这一行获得焦点时，方向键也可以
- 用于少量同类的内容。每个人都必须看到的内容不要放在第二张
- 加上 `autoplay` 后会有一个停止按钮。指针或焦点在其中时它会等待；对在设备上要求减少动效的人，它不会自动开始

## components-carousel--side-by-side

`perView` 让几张并排显示。按钮每次移动一张。

## components-carousel--autoplay

加上 `autoplay` 后每隔几秒前进一张，第一个按钮可以让它停下。

## components-chat

与助手或其他人的对话：消息列表，以及下方的输入框。

- `Chat` 是外框，需要一个高度。`ChatMessages` 可以滚动，回复到达期间会停在末尾。读的人向上滚动后就不再移动，可用按钮回到末尾
- 带 `streaming` 的 `ChatMessage` 还在陆续到达。屏幕阅读器会在整条消息到齐时读一次
- 在 `ChatInput` 中，按 Enter 发送，Shift+Enter 换行。确认中文或日文输入的 Enter 不会发送。在手机上 Enter 是换行，用按钮发送
- 组件不会向任何地方发送内容：`onSend` 把文字交给应用。Markdown 也由应用来绘制

## components-chat--suggestions

开始时还没有消息：用按钮告诉用户可以问什么。

## components-chat--files

传入 `onFiles` 后会显示文件按钮，也可以粘贴和拖放文件。文件由应用保存，并通过 `attachments` 显示。

## components-chat--people

多人对话时，用 `named` 显示是谁写的，还可以加上 `Avatar` 和时间。

## components-chat--states

不带气泡的长回答（`plain`）、没有发出去的消息（`error`，有 `onRetry` 时显示重试按钮）、正在发送的消息（`busy`），以及正在到达的回复。

## components-chatassistant

与助手对话时，除消息之外要显示的内容。它们都放在 `ChatMessage` 里。

- `ChatReasoning` 把助手的思考过程折叠起来。内容到达期间保持展开
- `ChatTool` 是一次搜索、计算或对其他服务的调用：进行到哪一步、传入和返回了什么；应用需要时，会在运行前先询问
- `ChatSources` 列出回答所依据的网页。不是网页地址的不会成为链接
- `ChatBranch`、`ChatFeedback` 和 `CopyButton` 放在消息的 `actions` 里，`ChatEdit` 放在用户自己那条消息的位置
- 它们都不与模型通信：无论用哪家服务，都由应用把模型发来的内容交给组件

## components-chatassistant--default

把所有组件连在一起的画面，也用到了原有的组件：对话列表是 `NavList`，模型用 `Select` 选择，回答由 `@soroe/markdown` 的 `Markdown` 绘制。回复会先思考、搜索，并在写入日历前询问。这里不会调用任何模型。

## components-chatassistant--tools

工具的各种状态。有内容的工具按一下即可展开。

## components-chatassistant--approval

等待用户回答的工具。回答后按钮会消失，所以焦点移到工具上。在 `ChatMessages` 里，问题出现时和工具之后的结果都会读给屏幕阅读器。

## components-chatassistant--thought-and-sources

助手的思考过程和回答所依据的网页：展开之前各占一行。

## components-chatassistant--reply-actions

回复下方是回复的各个版本，以及回答好不好的按钮。上方是打开后可以修改的问题。

## components-chat--loading

更早的消息出现在其他消息的上方，`ChatMessages` 的 `loading` 和 `error` 也显示在那里。`ChatAttachment` 显示已到达多少（`busy`、`progress`），或没有到达的原因（`error`）。

## components-chatreactions

人与人交流所需的组件，与 `Chat` 的组件一起使用：回应、回复、已读、正在输入、提及。把它们全部组合起来的界面见 `Examples/Messaging app`。

- `ChatReactions` 和 `ChatReceipt` 放在 `ChatMessage` 的 `actions` 中，`ReactionButton` 放在 `tools` 中，`ChatQuote` 放在正文的开头
- `ChatText` 绘制带链接和提及的纯文本。用 `ChatMentions` 包住 `ChatInput` 后，输入 `@` 会打开人员列表
- `ChatDivider` 和 `ChatEvent` 放在消息之间，`ChatTyping` 放在消息下方

## components-chatreactions--default

按一下添加回应，再按一下收回。末尾的按钮可以添加另一个回应。

## components-chatreactions--mentions

输入 `@` 打开列表。用方向键移动，Enter 或 Tab 选定，Escape 关闭。

## components-chatreactions--quotes

消息中的引用、输入框上方带取消按钮的引用，以及置顶的消息。

## components-chatreactions--receipts

已到服务器、已送达对方、已读。群组中可以显示已读人数，或者显示是谁。

## components-chatreactions--talk

同一个人连续写的消息不再显示名字（`joined`）。未读消息从一条线开始，对话中发生的事以小字显示在中间。提及读者本人的地方会突出显示。

## components-chatreactions--writing

一个人、两个人，以及名字放不下的人数。没有人输入时，这一行的高度不变。

## components-choice

选项。只能选一个用 `radio`，可以选任意多个用 `checkbox`。

- 用 `Choices` 归为一组，在 `label` 中写问题。`radio` 要使用相同的 `name`
- 选项超过 6 个时用 `Select`，立即生效的开关用 `Switch`
- `ChoiceCard` 是卡片形式的同一种选项，用于数量不多、每个都需要一行说明的选择

## components-choice--cards

卡片形式：整张卡片都可以点击，按键与单选按钮相同。

## components-clock

现在的时刻，以数字或带指针的表盘显示。`Countdown` 是距离某个时刻的天数和时间。

- `timeZone` 接受 IANA 名称（`Asia/Tokyo`）。省略时显示设备的时间
- 每次更新时读取浏览器的时钟，自己不计数，所以标签页在后台待过之后仍然正确。页面上所有时钟在同一瞬间更新
- 在浏览器绘制一次之前，数字是 `--:--`，表盘没有指针：服务器不知道读者的时间。传入 `now` 后显示那个时刻并停住
- 屏幕阅读器读到时钟时才读出时间。变化时不会朗读
- 指针是跳动的，不是平滑转动，所以对要求减少动态效果的人没有需要关闭的东西

## components-clock--analog

带指针的表盘。屏幕阅读器得到的是文字形式的时间。

## components-clock--counting-down

它自己继续计数，到那个时刻时调用一次 `onDone`。

## components-clock--live

不传 `now`：显示设备的时间，并随时钟更新。

## components-clock--time-zones

同一时刻在三个地方。加上 `date`，每个地方显示自己的日期。

## components-clock--until-a-moment

`Countdown`：距离某个时刻还剩多久，单位的名称使用应用的语言。

## components-coderunner

与应用隔开运行文本形式的 JavaScript，例如用户写的代码或 AI 给出的代码，并显示它的页面、控制台、返回的值和错误。

- 代码接触不到应用：页面、Cookie 和存储都不行
- 除非用 `allow` 允许，它不能发送请求、显示对话框、打开标签页或保存文件
- 默认在 Worker 中运行，无限循环随时可以结束
- 有 `html` 时，它在自己的页面中运行，并显示这个页面
- 它会等待按钮；加上 `auto` 则自动运行

## components-coderunner--default

控制台，以及代码用 `return` 返回的值。

## components-coderunner--endless-loop

超过 `timeout` 后代码会被结束。在 Worker 中，没有尽头的循环也是如此。

## components-coderunner--playground

加上 `auto` 时，代码一显示就运行，并在改变后稍等片刻再次运行。

## components-coderunner--throws

错误会说明它在代码的第几行抛出。

## components-coderunner--with-page

有 `html` 时，代码在自己的页面中运行，结束后页面仍继续工作。`theme` 把所在位置的颜色和大小作为 `--soroe-*` 属性交给页面。

## components-colorgroup

用放进去的部件组成的颜色选择。组内的所有部件显示同一种颜色，移动其中一个，其他的也一起变化，因此可以任意组合：色相环里放方形、圆盘配滑块、色板配输入框。

- `ColorPicker` 是由三条滑块组成的现成形式；需要不同的外观或选法时使用这些部件
- 每种形状都可以用方向键移动，并向屏幕阅读器报出数值
- 需要精确的颜色时，再放一个 `ColorInput`：只靠形状很难对准
- 给色板起名称：对分辨不出颜色的人来说，只有颜色什么也说明不了

## components-colorgroup--channels-and-formats

红、绿、蓝三条滑块，以及可以选择写法的输入框。

## components-colorgroup--compact

点击后打开选择器的小按钮。`ColorPopover` 代替了组。

## components-colorgroup--disc-and-brightness

在一个圆盘上选色相和饱和度，亮度用旁边的滑块。

## components-colorgroup--full

全部放在一起：面板、滑块、取色器（仅限支持的浏览器）和色板。

## components-colorgroup--plane-and-hue

选择饱和度和亮度的方形，下面是色相滑块。

## components-colorgroup--swatches-only

只从几种固定的颜色中选择。这个部件不放在组里也能用。

## components-colorgroup--wheel-with-plane

环形的色相，里面是方形。

## components-colorgroup--wheel-with-triangle

环形的色相，里面是三角形：顶部是色相的颜色，下面是白和黑。

## components-colorgroup--with-opacity

能透出后面内容的颜色：给组加上 `alpha`，并放一条对应的滑块。

## components-colorpicker

通过色相、饱和度和亮度，或颜色代码，选择任意颜色。

- 如果只从几种固定的颜色中选择，用 `ListBox` 或 `Choices`，并写出颜色的名称
- 需要色相环、可以点选的方形、只有色板或半透明颜色时，把部件放进 `ColorGroup`
- 如果要在选好的颜色上放文字，还要确认文字是否清晰可读

## components-colorscale

由一种颜色得到的颜色，用于搭建主题：`ColorScale` 给出它的深浅色阶，`ColorHarmony` 给出与它搭配的颜色，`ColorContrast` 说明用它写的文字能否看清。每一个都可以用 `value` 单独使用，放在 `ColorGroup` 里则跟随组里的颜色。

- 每种颜色都附有代码，对比度同时用文字和记号表示：绝不只靠颜色
- 色阶的明度在视觉上是均匀的，所以两种颜色的第 3 级大致一样亮
- 不需要界面、只要数值时，`colorScale`、`colorHarmony` 和 `contrastOf` 给出同样的结果
- 把颜色放进主题之前，先用 `ColorContrast` 检查它上面的文字

## components-colorscale--contrast

用这种颜色写的文字在白底上能否看清，以及反过来的情况。

## components-colorscale--five-steps

较少的色阶。

## components-colorscale--harmony

与一种颜色搭配的颜色，并带有选择取色方式的列表。

## components-colorscale--steps

从最浅到最深的 11 级。原来的颜色也是其中一级，并带有标记。

## components-colorscale--with-picker

与选择器放在同一个组里：色阶、搭配色和对比度都跟随所选的颜色。

## components-combobox

通过输入，从长列表中查找并选择。要选择多个，用 `MultiSelect`。

- 不区分全角和半角、大写和小写。日语输入时用来确认转换的 Enter 不会触发选择
- 列表中没有的文字不会保留：离开输入框时会恢复为已选的内容。如果要自由输入，用 `TextField`
- 在服务器上搜索时用 `onSearch` 接收文字，等待时把提示文字传给 `loading`
- 选项很少时，`Select` 更快

## components-combobox--open

展开状态的示例。

## components-commandpalette

按名称查找应用能做的事情并执行。

- 用 `<Button opens={id}>` 打开。使用快捷键（⌘K 等）时，由应用调用 `showModal()`
- 不要把操作只放在这里。它只是更快的方式，菜单和按钮也应该能完成同样的事情
- 在 `keywords` 中加入用户可能输入的其他说法

## components-commandpalette--open

展开状态的示例。

## components-datagrid

像电子表格一样使用的表格。

- 方向键在单元格之间移动。Home 和 End 移到行的两端，同时按 Ctrl 则移到第一个和最后一个单元格
- 按 Enter、F2、双击，或者直接输入文字，都可以编辑单元格。Enter 保留修改并移到下方，Tab 移到旁边，Escape 放弃修改。Delete 清空单元格
- 列用 `edit` 说明如何编辑：文字、数字，或几个选项之一。没有 `edit` 的列，单元格只能读，例如合计
- 值都是字符串。`onEdit` 会收到新的值，由应用检查后放进行里

## components-copybutton

把文本或图片放进剪贴板。

- 复制成功后会用文字显示，也会告诉屏幕阅读器
- 没能复制时，会显示原因和接下来该做什么
- 浏览器只在 `https` 和 `localhost` 上允许复制

## components-copybutton--not-copied

图片没能生成时。原因作为警告显示。要换成别的文字，请传入 `errors`。

## components-copybutton--picture

`image` 可以是文件、地址，或生成文件的函数。复制时会转成所有浏览器都接受的 PNG。

## components-datalist

一个事物的各个项目和值。要比较多个同类事物，用 `Table`。

- `Avatar`：旁边已经写有名字时加上 `isNamed`，避免同一个名字被读两遍。图片加载失败时显示名字的首字母。团队或项目用 `square`
- `AvatarGroup`：在很小的地方排列多个人。超过 `max` 的部分显示为数字
- `CodeBlock`：代码太长时可以用键盘滚动。在 `label` 中写明是什么代码
- `Grid`：排成等宽的列。列数由可用宽度决定

## components-datalist--groups

三种大小、团队用的 `square`，以及显示 6 人中 4 人的头像组。

## components-datatable

可以排序、筛选和选择行的表格。只是查看的话用 `Table`。

- 给列加上 `value`，表格就会按它排序和筛选。`filter` 会在列头放上筛选
- 没有 `value` 时，由你的应用或服务器完成：监听 `onSort` 和 `onFilter`，并按要显示的样子传入 `rows`
- 第一列是行的名称。数字列用 `end` 对齐到末尾
- 分页时，在其他页面选中的内容会保持选中

## components-datatable--filtered

列的筛选从列头的按钮打开。表格下方显示剩下的行数。

## components-datatable--sorted-by-you

像服务器那样，由应用来排序：列没有 `value`。

## components-datepicker

日期和时间的输入框。

- `DateField`：只能输入。适合生日这样久远而已知的日期
- `DatePicker`：想看着星期来选择时使用。也可以输入
- `DateRangePicker`：从某天到某天。用 `Fieldset` 写明是什么期间
- `TimeField`：时间。值的格式是 `09:30`

它们都跟随 `locale`：年月日的顺序、分隔符、数字、12 小时制或 24 小时制、历法都会改变。值始终是 `2026-12-22` 和 `21:05`。

- 数字可以用全角输入，也可以用当地的数字。输完一部分会自动进入下一部分。上下方向键每次改变 1
- 日本年号（`ja-JP-u-ca-japanese`）先选择年号再输入。平成 31 年 5 月会变成令和元年 5 月
- 中国农历和希伯来历只在输入时使用公历
- 年月日的读法来自浏览器中该语言的说法。要改变时用 `partLabels`
- `DateField` 和 `TimeField` 不写 `locale` 时会使用浏览器自带的输入框：顺序跟随用户的设置，手机上会显示系统的选择界面

## components-datepicker--countries

同一个日期和时间在不同国家的样子。它们共用一个值，改变任何一个，其他的也会改变。

## components-datepicker--open

展开状态的示例。

## components-dialog

只在必须先得到回答才能继续时使用。

- 用 `<Button opens="id">` 打开，用 `<Button closes="id">` 或 Escape 关闭。没有 JavaScript 也能工作
- 标题用动词写明接下来要做什么。按钮放进 `DialogActions`，表示继续的按钮放在最后

## components-deviceframe

用手机、平板、笔记本电脑或显示器的图形，把图片或应用的一部分框起来。可用于介绍应用的页面，或查看应用在手机上的样子。

- `device` 传入列表中 83 种机型的 id，或屏幕的尺寸
- 里面的内容先按真实屏幕的大小排版，再随设备一起缩小
- `angle` 从其他角度展示。传入 `onAngle` 后，用户可以拖动或用方向键转动它

## components-deviceframe--default

手机里的应用的一部分。

## components-deviceframe--kinds

同一个应用放在四种屏幕上。

## components-deviceframe--landscape

横放时，原来在屏幕上方的部分来到左边。

## components-deviceframe--angled

从其他角度看。

## components-deviceframe--turnable

拖动或用方向键转动。双击或按 Home 键回到正面。

## components-deviceframe--pick-device

`devices` 是机型列表，可用来做自己的菜单。

## components-dice

把骰子掷到托盘上。骰子滚动后停下，掷出的点数朝上，并显示总和。

- 按下按钮或托盘，或者在托盘上轻扫即可掷骰子。轻扫时，骰子朝那个方向滚动
- `dice` 采用玩家常用的写法：`d20`、`2d6 + 3`、`1d8 + 1d4`。面数有 4、6、8、10、12、20 和 100，一次最多 20 个
- 每一面出现的概率相同。点数在骰子滚动之前就已确定
- 骰子停下后，屏幕阅读器会读出结果。对于设置了减少动态效果的用户，直接显示结果
- `rollDice` 只返回数字，在服务器上也能运行；`roll` 用来显示在别处掷出的结果

## components-dice--every-die

每种各一个。100 面骰由十位和个位两个骰子组成，`00` 和 `0` 表示 100。

## components-dice--with-modifier

加到骰子上的数也会出现在算式中。`accent` 是骰子的颜色。

## components-dice--your-own-dice

输入想要的骰子并掷出，会列出最近的结果：`onRoll` 给出每一次的结果。

## components-dice--rolled-elsewhere

需要所有人看到相同的骰子时，由服务器来掷，再用 `roll` 显示。这时由应用提供按钮。

## components-dice--not-dice

无法作为骰子读取时，会显示一句说明来代替骰子。`parseDice` 可以事先检查。

## components-dragarea

让你自己的元素可以拖放。用 `dragList` 标记列表，用 `dragItem` 标记项目，用 `dropPlace` 标记接收项目的位置。`onMove` 和 `onDrop` 告诉你发生了什么，`moveItems`、`moveBetween` 和 `moveInTree` 由此得出新的数据。

每个项目还可以用手指、`DragHandle` 上的方向键，以及按下手柄后打开的菜单来移动。屏幕阅读器会读出它移到了哪里。

## components-dragarea--default

由用户决定顺序的列表。

## components-dragarea--board-of-columns

卡片在列之间移动，列本身也可以排序。`group` 把两者分开。

## components-dragarea--tree-of-pages

列表在项目里面：页面可以放在其他页面之间，也可以放到某个页面上。

## components-dragarea--selected-together

点击选中几个，拖动其中一个，全部一起移动。带星的不能放进回收站。

## components-dragarea--rows-and-columns

在表格中，用一条线显示行或列会去哪里。

## components-dragarea--placed-freely

`onDrop` 说明在这个位置中的哪里松开。方向键可以推动图形。

## components-drawarea

在照片、PDF 页面、图纸等内容上画线和写字。可用于在照片上标出需要维修的地方、修改草稿，或回答“哪里疼？”。

- `onChange` 给出的绘图是普通数据，可以直接保存，传给 `value` 就会再次显示。元素大小改变后位置仍然对应
- 绘制时可以用两根手指滚动页面。使用手写笔时，手碰到屏幕不会画出线条
- 使用键盘时，方向键移动标记，按 Enter 开始绘制，再按一次结束
- `drawingSvg` 可以把绘图变成图片

## components-drawarea--default

可以在上面绘制的照片。

## components-drawarea--read-only

只查看保存过的绘图。下面的内容可以操作。

## components-drawarea--kept-by-the-app

由应用保存绘图，并导出为图片。

## components-drawarea--over-anything

不只是照片，任何内容上都可以绘制。工具和颜色由应用选择。

## components-drawer

`Dialog` 的同类组件。用 `<Button opens={id}>` 打开。

- `Drawer`：从窗口边缘出现。用于小屏幕上的导航，或所选行的详细内容
- `ConfirmDialog`：在无法撤销的操作之前询问。标题写明是什么事，按钮写明会做什么（不要写"确定"）。如果可以撤销，就不要询问，在 `Toast` 中放一个"撤销"会更好

## components-drawer--bottom

从底部出现的面板，手机应用里常见。高度随内容而定。把手柄往下拉可以关闭，关闭按钮和 Escape 也可以。

## components-drawer--confirm-open

展开状态的示例。

## components-drawer--open

展开状态的示例。自动检查也会查看颜色和是否溢出。

## components-drawer--busy

传入 `busy` 后，对话框会一直打开，直到收到回应。这期间里面的内容都不能按。成功后会自行关闭。

## components-drawer--failure

没有成功时，对话框保持打开并显示 `error`，可以用同一个按钮重试。

## components-downloadlist

正在下载的内容及其进度的列表。

- `useDownloads` 获取并保存文件，并返回要传给 `items`、`onCancel`、`onRetry`、`onRemove` 的内容
- 服务器没有给出大小时，圆环会转动，并显示已收到的数据量
- `done` 会给已到达的文件加上对勾，使用 `useDownloads` 时会自动设置
- 在一排按钮这样的狭窄位置只显示一项时，用 `DownloadStatus`
- 几百 MB 的文件请用链接，浏览器会自己显示进度

## components-downloadlist--default

一个知道大小的，一个不知道大小的，一个失败的，一个已到达的。

## components-downloadlist--one-in-a-narrow-place

把 `DownloadStatus` 放在狭窄的位置。

## components-downloadlist--with-use-downloads

用 `useDownloads` 接收一点一点到达的文件。

## components-dropzone

拖放文件的区域。

- 里面有浏览器自带的"选择文件"按钮，无法拖动的人也能使用
- 放入的文件会按 `accept` 检查。不符合的会传给 `onRefuse`，请用 `Notice` 告诉用户
- 服务器上也一定要检查。文件类型只是根据文件名判断的
- 上传期间用 `UploadList` 显示文件。传入 `busy` 后不能再添加
- 没有空间时用 `FileField`，它也可以接收拖放

## components-dropzone--busy

`busy` 期间不能再添加文件。焦点保留在浏览器的按钮上。

## components-emojipicker

列出所有可选的表情符号，并可按名称搜索。

- 表情符号由设备绘制，不附带图片和字体。设备没有图形的表情符号会被去掉，因此不会出现空方框
- 名称和搜索词有英语、日语和中文三种，由应用的语言决定。选择器第一次显示时才加载，没有选择器的应用不会加载
- 在搜索框中，下箭头键移到表情符号，Enter 选择找到的第一个。在表情符号中用箭头键移动，Home 和 End 移到行的两端
- 最近使用的表情符号和肤色由应用保存：`onRecentChange`、`onToneChange`
- `EmojiButton` 在按钮旁边打开选择器。`insertAtCaret` 把表情符号输入到输入框

## components-emojipicker--as-a-reaction

消息下方的回应：带计数的按钮是应用自己的，`EmojiButton` 用来添加新的回应。

## components-emojipicker--in-a-chat-field

放在聊天输入框的工具栏里：把 `EmojiButton` 放进 `tools`，`insertAtCaret` 把表情符号输入到光标原来的位置。选择器关闭，焦点回到输入框。

## components-emojipicker--japanese

日语的例子：语言由 provider 的语言决定，名称、分组和搜索都是日语。平假名能找到片假名的词，英语单词也能找到表情符号。

## components-emojipicker--recent-and-tone

最近使用的表情符号排在最前。肤色会用于所有可以带肤色的表情符号。

## components-errorpage

整个页面或页面的一部分无法显示时的画面。

- `kind` 决定插图和文字。文字按 `UiProvider` 的语言显示，写了 `title` 和里面的文字就会替换它们
- 写清楚接下来该做什么，并在 `actions` 中放一个出口：重试、返回、登录等
- 不要责怪读者。代码和堆栈信息不要写进正文：`code` 和 `details` 是给报告和排查的人看的
- 不需要客户端 JavaScript。出现 500 时服务器可以直接发送，离线时 Service Worker 也可以显示

## components-errorpage--drawing-alone

`ErrorArt` 只有插图，用于您自己的布局。它不会向屏幕阅读器传达任何内容，所以要把文字放在旁边。

## components-errorpage--kinds

每种 `kind` 的插图和文字。在工具栏切换语言，可以阅读其他语言的文字。

## components-errorpage--own-content

什么时候恢复、该问谁，这些只有您的应用知道的事，用自己的文字来写。文字里可以放链接。

## components-errorpage--part-of-a-page

`compact` 用于页面的一部分。页面的其他地方还能用，所以标题的 `level` 要比页面的标题低一级。如果它出现在用户的操作之后，加上 `alert`，出现时就会被读出来。

## components-errorpage--whole-window

加上 `fill` 后，它和窗口一样高，文字位于正中。

## components-errorpage--details

`details` 用来放技术信息。它默认折叠，所以页面对每个人读起来都一样；报告错误的人可以展开并复制。

## components-feedback

说明当前状况的组件。

- `Empty`：什么都没有的地方。不要只写"没有"，还要写怎样才能有内容。可以用 `title`、`icon`、`actions` 加上标题、图标和按钮
- `ErrorBox`：失败的内容。完整显示原始信息，不要省略。如果是操作的结果，加上 `alert`
- `Muted`：辅助文字。不要用 `opacity` 变淡
- `Kbd`：写在操作旁边的键盘快捷键

## components-feedback--nothing-found

有 `title` 时，下面的文字写原因或该怎么做，执行这个操作的按钮放在 `actions` 中。`icon` 只是给眼睛看的。

## components-fieldset

用可见的标题把需要一起回答的项目归为一组。进入里面的输入框时，标题也会被读出来。

- 想给 `Choices` 加上可见的问题时，也用它包起来
- 只针对一个输入框的说明和错误放在 `FormField`，涉及多个输入框的写在这里
- 选择文件用 `FileField`。按钮和文字来自浏览器，使用用户的语言

## components-formfield

表单中的一个项目。把标签、说明和错误与输入框关联起来。

- `children` 是绘制输入框的函数。把得到的值直接展开到输入框上
- `hint` 是出错之前阅读的说明，`error` 写明为什么不能用以及如何修正。有 `error` 时输入框也会变红
- 必填项要把对应的文字（例如"必填"）传给 `required`，不要只用 `*`
- `error` 出现时会被读出来。提交失败时，还要把焦点移到第一个需要修正的输入框
- 连续排列时放进 `Stack`

## components-frame

在你的页面里显示另一个页面的 `<iframe>`。它以安全的设置开始，大小与内容相称，页面加载慢或没有加载出来时会说明情况。

- `title` 向屏幕阅读器说明里面是什么，必须填写
- `src` 是地址，`html` 是作为独立页面显示的 HTML。HTML 中的脚本不会运行，也接触不到外面的页面
- 里面的页面处在 sandbox 中。`sandbox` 列出它可以做的事
- `fit` 让内嵌框架和里面的页面一样高；`ratio` 保持形状；`pageWidth` 把宽页面缩小显示
- 页面在接近屏幕时才加载。有 `poster` 时，按下之后才加载
- `useFrameLink` 和 `connectParent` 让两个页面互相调用对方的函数

## components-frame--default

把 HTML 作为独立的页面显示，高度与它本身一致。

## components-frame--failed

没有按时（`timeout`）加载出来的页面会被说明，并可以重试。这里内嵌框架在等待里面的页面连接（`awaitLink`），而这段 HTML 不会连接。

## components-frame--fit-height

加上 `fit` 后，内嵌框架会跟随里面页面的高度。其他来源的页面自己报告高度：它调用 `@soroe/ui/frame` 的 `connectParent`。`minHeight` 和 `maxHeight` 限定范围。

## components-frame--inside

上面那些内嵌框架里的页面。它不出现在侧边栏中。

## components-frame--link

两个页面互相调用对方的函数并得到回答。`useFrameLink` 是外面页面的一端，`connectParent` 是里面页面的一端。每一端都写明自己听谁的，以及允许对方调用什么。

## components-frame--poster

加上 `poster` 后，在用户要求之前什么都不会加载。

## components-frame--ratio

加上 `ratio` 后，内嵌框架在任何宽度下都保持形状，就像视频或地图。

## components-frame--scripts

`scripts` 在里面的页面中运行函数，每个都由 `frameScript` 用应用里写的函数和它的参数生成。这里的 HTML 是一个空列表，由脚本填充。只有 `sandbox` 允许时，`html` 中的脚本才会运行。

## components-frame--smaller

加上 `pageWidth` 后，里面的页面按这个宽度排版，内嵌框架更窄时会缩小显示。

## components-frame--themed

`css` 把 CSS 放进里面的页面，`theme` 把内嵌框架所在位置的颜色和尺寸作为 `--soroe-*` 属性交给那个页面：这段 HTML 没有自己的颜色，会跟随浅色和深色。

## components-gallery

排成网格的图片。

- 每张图片都要有自己的 `alt`
- 点击后放大显示一张。之后可以用按钮、左右方向键或手指切换到其他图片，按 Escape 或点击图片旁边即可关闭
- `thumb` 指定网格中使用的较小文件，这样大文件只在需要时才加载

## components-gallery--shape

`column` 设定图片的最小宽度，`ratio` 设定形状。

## components-guide

在实际的屏幕上带领用户完成一项操作。卡片依次指向各个位置。

- `target` 是 CSS 选择器，因此不必改动被说明的屏幕。所指的位置可以稍后才出现，例如在打开的对话框里
- `action: 'press'` 会等到用户自己按下该位置，`fill` 会等到用户填写完
- 引导打开时页面照常可用，不会困住用户。按 Escape 或关闭按钮即可结束
- 步骤所指的位置已经不在时，`onMissing` 会通知应用

## components-guide--default

按“查看操作引导”开始。引导会跟着用户进入对话框，并等待用户操作。

## components-guide--missing

编写引导之后屏幕改变了，所说明的位置已经不在。2 秒后卡片会说明这一点，并让用户继续，`onMissing` 会通知应用。

## components-guide--shown

进行到中间的一步。所说明位置以外的部分变暗，但照常可用。

## components-guideeditor

直接在屏幕上制作 `Guide` 的步骤，不需要写代码。供团队中编写引导的人使用。

- 点击“添加步骤”，然后点击要说明的位置。按住 Shift 点击，可照常打开菜单和对话框
- 面板打开时，页面照常可用。打开对话框时，面板会移到对话框里
- `onChange` 会收到 JSON 格式的步骤。由应用负责保存，由 `Guide` 显示。`Guide` 不依赖编辑器

## components-guideeditor--default

从零开始制作只有一个步骤的引导，并试运行。

## components-guideeditor--existing

打开已有的引导。第三个步骤只能通过它在页面中的位置找到，面板会提示这一点。

## components-guidetips

不改动屏幕就能说明输入框和按钮。指针或焦点停留时显示说明，屏幕阅读器会把它和名称一起读出。

- `target` 是 CSS 选择器。所指的位置可以随时出现或消失
- 不要写所有人都必须知道的内容：在触摸屏上，进入输入框之后才会显示
- `Guide` 打开时不显示这些说明
- 如果控件由你自己编写，请使用 `FormField` 的 `hint` 或 `Tooltip`

## components-image

图片。

- `alt` 必须写：用简短的文字说明图片里有什么。只有当图片对旁边的文字没有任何补充时才写 `''`
- 传入 `ratio`，或文件的 `width` 和 `height`，这样图片到达时页面不会跳动
- 加载时方框是灰色的，无法加载时那里显示 `alt`
- 加上 `zoom` 后，点击会放大显示。按 Escape、点击关闭按钮或图片旁边即可关闭

## components-image--own-shape

传入文件的 `width` 和 `height` 后，图片保持自己的形状，不会被裁剪。

## components-image--fit

`cover` 填满方框并裁掉边缘；`contain` 显示整张图片。

## components-image--caption

`caption` 是图片下方的一行文字。它不能代替 `alt`。

## components-image--zoom

点击后，图片会放大到窗口允许的大小。

## components-image--failed

图片无法加载时，`alt` 显示在它的位置。传入 `onRetry` 后，还会出现一个重试按钮。

## components-image--decoded

`decode` 是应用自己的解码函数，用于浏览器无法显示的格式，例如 HEIC 或 TIFF。只有在浏览器显示失败后才会调用，并返回浏览器能显示的文件。

## components-image--own-fallback

`fallback` 可以在那里放别的内容，例如重试按钮。

## components-inlineedit

在原处变成输入框的文字，例如页面的标题或行里的名称。

- 点击它，或聚焦后按 Enter 开始编辑。按 Enter 或焦点离开输入框时保存，按 Escape 恢复原来的文字
- `onSave` 会收到新的文字。把它存到应用的状态里，再从那里发送
- 在整体提交的表单里，请使用 `TextField`

## components-inlineedit--empty

没有文字时，`placeholder` 说明这里该填什么。

## components-inlineedit--failure

保存期间（`busy`）已经显示新的文字。这个示例的第一次会失败：恢复原来的文字，旁边显示 `error`，再次编辑时输入框里是之前输入的文字。

## components-installsteps

把网页应用添加到主屏幕或程序坞的步骤，用于浏览器只在菜单里提供这个操作的情况。

- iPhone 和 iPad 上的任何浏览器用 `ios`，Mac 上的 Safari 用 `mac`。这两种菜单都不能由页面打开
- 在消息应用等其他应用里打开的页面，通常无法安装：`browser` 说明如何在浏览器中重新打开
- Chrome 和 Edge 在应用调用时会自己询问用户，那里只要一个 `Button`
- 菜单的名称与设备上显示的一致，语言跟随 `UiProvider`
- 放进由按钮打开的 `Dialog`。“示例 / 可安装的应用”里有和提示搭配的例子

## components-installsteps--inside-another-app

页面在其他应用里打开时的步骤。菜单里的名称因应用而异。

## components-keyboard

显示在屏幕上的键盘，用于自助终端、PIN 码、触摸屏和游戏。

- `for` 是它输入到的输入框的 id。文字插入到光标处，有选中的内容时替换它；焦点留在输入框里，设备键盘不会在该输入框弹出
- `layout` 是按键，以数据的形式给出：自带 `numberKeys`、`decimalKeys`、`latinKeys` 和 `kanaKeys`，应用也可以写自己的布局
- 按住删除键会连续删除
- 平假名按原样输入，不转换成汉字：转换需要词典
- 用实体键盘时，Tab 进入按键，方向键在按键之间移动

## components-keyboard--amount

金额：`decimalKeys` 带小数点。

## components-keyboard--any-field

不传 `for` 时，它输入到有焦点的输入框，或最后有过焦点的输入框。

## components-keyboard--hiragana

平假名。浊点等符号在假名之后按：先按 か，再按 ゛，得到 が。

## components-keyboard--own-layout

应用自己的布局：若干行按键，按键是一个字符或一个对象。

## components-keyboard--pin

只有数字。输入框最多容纳四位，多按的不会输入。

## components-keyboard--shuffled

加上 `shuffle` 后，每次键盘出现时数字的位置都不同，别人就无法从手指的位置读出 PIN 码。每个键仍然会向屏幕阅读器报出自己的数字。

## components-keyboard--without-field

不用输入框：每按一个键都会调用 `onKey`，可用于游戏。

## components-layout

排列与分组。

- `Stack`：纵向或横向等距排列。组件自身不带外边距
- `Card`：围住一组内容。不要在 `Card` 里面再放 `Card`。`title`、`actions`、`footer` 把常见的部分放在固定的位置
- `AspectRatio`：保持图片或视频的形状，内容加载出来时页面不会跳动
- `Heading`：标题。按照在页面中的层级选择 `level`，而不是按大小

## components-layout--card-parts

标题、标题行末尾的操作，以及分隔线下方的补充说明。

## components-layout--ratio

无论宽度是多少，盒子都是 16 比 9。里面的内容会填满盒子，超出的部分被裁掉。

## components-listbox

从带有图标、说明和分组的列表中选择。

- `ListBox`：始终展开的列表。加上 `multiple` 可以选择多个。Ctrl（⌘）+ A 全选
- `RichSelect`：平时收起的选择框。如果只有文字，用在手机上更方便的 `Select`
- 两者都可以用方向键、Home、End 和标题的首字母移动

## components-listbox--open

展开状态的示例。

## components-mediaseek

播放器的滑轨：显示声音或视频播放到哪里，并可以移动。`MediaVolume` 是音量。两者都接收 `useMedia` 的值，`useMedia` 监听应用放置的 `<audio>` 或 `<video>`。

- 拖动时只有滑轨和旁边的时间在动。`onTimeChange` 只在松开时调用一次，所以途中声音不会卡顿
- 方向键每次移动 `step` 秒（5 秒）。Home 和 End 跳到两端
- 屏幕阅读器听到的是用文字表示的时间：“1分钟5秒钟，共 3分钟20秒钟”
- 在长度未知之前，滑轨不能移动，时间显示为 `-:--`
- `buffered` 在滑轨上画出文件已加载到哪里

## components-mediaseek--not-known-yet

长度未知之前。它占的位置不变，所以读取文件后周围不会移动。

## components-mediaseek--remaining

右端倒数剩余时间，音乐播放器常用这种形式。

## components-mediaseek--volume

静音时滑轨在 0。重新打开声音后，回到原来的音量。

## components-mediaseek--with-use-media

与 `useMedia` 一起使用：`<audio>` 由应用放置，钩子告诉你它的状态。曲子是在故事里生成的。

## components-loading

用于页面的一部分：内容还在路上，或者没有取到。

- `Loading` 放在内容将要出现的位置。为了让很快返回的结果不闪烁，它等 0.3 秒才显示。屏幕阅读器会立即读出
- `LoadError` 说明哪些内容没有取到，并给出重试按钮。页面的其他部分照常可用。整个页面请用 `ErrorPage`
- 显示所取内容的组件接受同样的三个 prop：`loading`、`error`、`onRetry`。已经显示的内容会保留，错误排在加载中之前
- 对于用户所做的操作，例如保存，请用 `Button` 的 `busy`

## components-loading--in-a-field

在 `ComboBox` 中，这一行显示在列表里。焦点留在输入框中，所以方向键没有选中任何项时，按 Enter 即可重试。

## components-loading--in-components

每个组件的 prop 都相同。还没有任何内容时，这一行代替内容显示。已经有内容时，内容保持原样，这一行跟在后面。`empty` 只在既没有加载也没有出错时显示。

## components-loading--shapes

知道内容的形状时，用 `Skeleton` 占住位置，内容到达时周围就不会移动。`Skeleton` 不会被朗读，所以把文字放在旁边带 `status` 的 `VisuallyHidden` 里，整个组件只放一次。

## components-loading--with-error

加上 `block`，它会显示在还没有其他内容的卡片或面板中央。

## components-menu

由按钮打开的操作列表。

- 位置以及打开和关闭（`hidden`、点击外部、Escape）由打开它的一方负责
- 有开关状态的项目要传入 `checked`。菜单保持打开，可以连续改变多项

## components-menubutton

点击后打开操作列表的按钮。打开、关闭和键盘操作都由这个组件负责。

- 选择项目后关闭。带有 `checked` 的项目会保持打开，以便继续选择
- 用方向键、Home、End 和首字母移动，用 Escape 或点击外部关闭
- 只显示图标时，也要在 `label` 中写名称
- `ContextMenu` 在请求上下文菜单的位置（例如右键点击处）打开同样的列表

## components-menubutton--right-click

右键点击、长按、Shift+F10 或菜单键打开同样的操作。不是每个人都会去那里找，所以也要在看得见的地方放一个 `Menu`。

## components-meter

显示有上限的量目前是多少，例如剩余空间或已用次数。

- 任务的进度用 `Progress`。`Meter` 用于会持续增减的量
- 不要只靠颜色表达意思。用量过多时，也要写在 `text` 中

## components-meter--loading

内容加载之前的占位形状。给屏幕阅读器的提示交给 `Spinner` 的 `label`。

## components-meter--shapes

在文字行旁边，用圆形表示头像，用方块表示图片。

## components-miniwindow

向下滚动或打开其他页面时，让内容在角落里继续播放的组件。

- 用 `MiniWindowHost` 把所有页面包起来（只用一次），用 `useMiniWindow().show()` 交给它要播放的内容，用 `MiniWindowSlot` 标出它在页面中的位置
- 位置有一半在屏幕上时，内容就在那里。否则它移到角落，并带有放回原处、移到另一个角、变大和关闭的按钮
- 内容只绘制一次，也不会在文档中被移动，所以视频不会从头开始

## components-miniwindow--corner

`corner` 是它最初所在的角。

## components-navigation

页面的去处，以及当前所在的位置。

- 当前页面带有 `aria-current`，通过颜色、粗细和读屏都能知道
- `label` 要能与页面中的其他 `nav` 区分。不需要写"导航"，因为它会作为角色读出来
- `SkipLink` 放在 `body` 的最前面，在 `to` 中写正文的 `id`。它是按 Tab 键时最先出现的

## components-navigation--icon-only

加上 `compact` 后只显示图标，用于较窄的位置。标题成为图标的名称和提示，下一级的页面不显示。没有图标的项显示标题的第一个字。

## components-navigation--folded

层级多于 `max` 时，中间的层级会折叠成一个按钮。点击按钮会列出被折叠的层级，所以每一级都能到达。

## components-notice

一句不希望用户错过的话。放在相关内容的正上方。

- 除了颜色，图标也能表明种类
- 有解决办法时，在 `actions` 中放按钮
- 内容超过一句话时加上 `title`。传入 `onClose` 就会显示关闭按钮；必须先解决的问题不要传
- "已保存"这类只显示片刻的内容放进 `NoticeArea`。`NoticeArea` 为空时也要保留在页面上。由你负责移除，并留出阅读的时间（建议 5 秒以上）
- 要原样显示失败的内容时，用 `ErrorBox`

## components-notice--with-title

较长文字上方的 `title`，以及关闭按钮。通知由你在 `onClose` 中移除。

## components-nowplaying

音乐播放器的大画面，从播放条打开。

- 没有播放时，封面略微变小
- `lyrics` 显示歌词。正在唱的那一行变亮并停在中间，按某一行会跳到它的时间。`parseLyrics` 读取 `.lrc` 文件的文字
- `backdrop` 是铺在后面的深色。`useCoverBackdrop` 从封面生成一种足够深、文字清晰可读的颜色。传入颜色后，即使在浅色的应用里，画面也使用深色主题
- 列出接下来播放的曲目，按其中一首即可播放
- `usePlayer` 还会把正在播放的内容告诉设备，这样锁屏界面和耳机的按键可以播放、暂停和切换曲目
- `AlbumCard` 是专辑、播放列表或艺人的卡片，带有播放按钮

## components-nowplaying--album-cards

把 `AlbumCard` 排成网格：专辑、正在播放的专辑，以及用于艺人的圆形。

## components-nowplaying--lyrics-alone

单独使用 `Lyrics`，放在自定高度的框里。按一行，它就成为正在唱的那一行。

## components-nowplaying--only-the-player

没有歌词，也没有接下来播放的列表时，只有一列。

## components-nowplaying--plain

不传背景色时，使用应用的颜色。

## components-numberfield

输入数量的输入框。可以直接输入，也可以用按钮或上下方向键增减。

- `min`、`max`、`step` 与 HTML 相同。按钮和方向键不会超出这个范围
- 电话号码、邮政编码等不会增减的号码，用 `TextField` 加上 `inputMode="numeric"`
- 大致的值就可以时，用 `Slider`

## components-pageprogress

应用切换到另一个页面期间，沿窗口顶部移动的线。

- 在布局中只放一个，并把路由的状态传给 `busy`
- 过了 0.3 秒才出现。很快打开的页面什么也不显示，也不朗读
- 没有人知道进行到哪里，所以不显示比例。知道比例时用 `Progress`
- 之前的页面会保留。只加载页面的一部分时用 `Loading`

## components-pageprogress--between-pages

下一个页面到达之前，之前的页面会保留。

## components-pagetools

用来检查应用页面的工具栏：测量页面、查看所用的样式、拾取颜色、改变显示效果。供设计师和审阅者在应用发布前的预览版上使用。

- “测量”显示指针所在元素的边距和大小，以及可以放参考线的标尺，还能测量拖动的距离，以及按住 Alt 时到另一个元素的间距
- “查看样式”显示字体、颜色及其对比度、间距和 CSS 变量
- “拾取颜色”在 Chrome 和 Edge 中可以取屏幕上任意一点的颜色，在其他浏览器中取元素的颜色
- “改变显示效果”以深色方案、更大的文字、更少的动态效果、打印样式显示页面，或模拟色觉不同的人看到的样子

## components-pagetools--default

打开一个工具，然后在卡片上移动指针。

## components-pagetools--only-measuring

只显示应用需要的工具。

## components-picturebutton

把页面的一部分保存为图片，或复制到剪贴板：报告中的图表、要分享的卡片都可以。图片在浏览器中生成，不会发送到任何地方。

- PNG 和 WebP 与页面看起来一样，SVG 由图形和文字组成，可以在设计工具中拆开
- 按钮本身不会出现在图片中。其他需要排除的内容，请加上 `data-soroe-no-picture`
- SVG 无法表现的内容会在保存后说明

## components-picturebutton--default

打开菜单，选择一种格式。

## components-picturebutton--one-format

只有一个操作时没有菜单，按下按钮就直接执行。

## components-pagination

通往长列表其他页面的链接。

- 它们是链接，地址写在 `href` 中，所以可以在新标签页打开，没有 JavaScript 也能工作
- 想不重新加载页面就切换时，再传入 `onChange`。内容切换后，把焦点移到列表的标题

## components-passwordfield

密码输入框。可以用按钮查看输入的内容。

- 不要阻止粘贴和密码管理器（WCAG 3.3.8）。现有密码的 `autoComplete` 写 `current-password`，新设密码写 `new-password`
- 长度等规则要在出错之前，用 `FormField` 的 `hint` 告诉用户
- 通过邮件或手机收到的验证码用 `CodeField`。它是一个输入框，所以可以粘贴，也可以自动填充
- 设置新密码时，放在 `hint` 中的 `PasswordStrength` 会在输入时显示强度。分数由应用计算

## components-passwordfield--strength

用文字和四段显示新密码的强度。文字变化时屏幕阅读器会读出；输入框由提示说明，所以读到输入框时也会读出。

## components-playerbar

音乐播放器的播放条，一直留在应用的底部。曲目的顺序和应用的 `<audio>` 由 `usePlayer` 保管，播放条显示它给出的值。

- 一首曲子播完后，按随机播放和循环的设置播放下一首。循环按钮每按一次，依次切换为关闭、全部曲目、单曲
- 上一首按钮回到曲子的开头。曲子开始后的 3 秒内，则跳到上一首
- 宽度窄时只显示曲名、播放和下一首，上方的细线表示播放进度。在窄的地方使用时请传入 `onOpen`，以便打开带有其余操作的大画面
- 曲子等待数据时，播放按钮的边缘有一个圆环转动。无法播放的曲子会显示说明和重试按钮
- `Cover` 是曲目或专辑的方形封面。没有图片时画一个音符

## components-playerbar--cannot-play

文件无法读取时。文字是播放条自带的，或者应用传给 `error` 的。

## components-playerbar--covers

单独使用 `Cover`：有图片时、没有图片时，以及用于艺人的圆形。

## components-playerbar--narrow

在手机上的样子：曲名、播放和下一首。按封面和曲名会打开大画面。

## components-playerbar--with-track-list

上方放了 `TrackList` 的专辑页面示例：按一首曲子，就在播放条里播放。

## components-popover

出现在按钮旁边的小面板。放少量设置或词语的说明。

- 打开时页面的其他部分仍然可以使用。点击外部或按 Escape 关闭，焦点回到按钮
- 空间不够时在另一侧打开，滚动时也会跟随按钮
- 排列操作用 `Menu`，必须回答才能继续时用 `Dialog`

## components-popover--open

展开状态的示例。自动检查也会查看颜色和是否溢出。

## components-progress

在等待时显示。知道进度用 `Progress`，不知道进度用 `Spinner`。

`ProgressCircle` 用圆环表示同样的内容，用于卡片或行内这类放不下进度条的地方。

旁边已经有"加载中"等文字时，省略 `Spinner` 的 `label`。

## components-progress--labelled

传入 `text` 后，标签和用文字表示的数值会显示在进度条上方。

## components-progress--circle

放在文字旁边的小圆环，以及中间可以写数值的大圆环。

## components-rating

用星星打分。

- 每颗星都是一个单选按钮：可以用方向键更改，有 `name` 时会随表单提交
- 在 `label` 中写明评的是什么。每颗星读作"3（满分 5）"
- `readOnly` 把别人给出的评分显示为一张图。3.5 这样的值也会原样画出
- 只有星星说明不了多少：在旁边写上数字或评分的人数

## components-rating--read-only

仅供显示的评分：会画出半颗星，并连同数值作为一张图读出。

## components-photocamera

用设备的相机拍照：收据、包裹、仪表等。

- 第一次使用时，浏览器会在按下按钮之后询问是否允许使用相机
- 用户先查看照片，再决定使用还是重新拍摄。加上 `continuous` 后，每张照片会立即交出，相机保持打开
- `onPhoto` 把照片交给应用：`blob` 以及它的 `width` 和 `height`。不会发送到任何地方
- 补光灯按钮和切换相机的按钮只在设备支持时显示
- 没有相机时，会显示原因和接下来该做什么。请始终留有别的办法，例如选择文件

本页的故事不会使用你的相机，而是用一幅画代替。

## components-photocamera--started

加上 `autoStart` 后会自动开始：用于按下按钮后打开的对话框。

## components-photocamera--refused

用户拒绝时。原因和接下来该做什么会作为警告显示。要换成别的文字，请传入 `errors`。

## components-codescanner

用设备的相机读取二维码或条形码：门票、商品、包裹等。

- `onScan` 把 `text` 和 `kind` 交给应用。任何人都可以打印码，所以打开网址之前请先检查内容
- 读到第一个码后相机会关闭。加上 `continuous` 后会保持打开，等待下一个码
- 在 `kinds` 中写明预期的种类：越少读取越快，出错也越少
- Android 和 Mac 上的 Chrome 自己能读取码。对于其他浏览器，例如 iPhone 上的所有浏览器，用 `loadDetector` 加载读取库。写法见指南

本页的故事不会使用你的相机，而是用一张门票的图画代替。

## components-codescanner--continuous

加上 `continuous` 后相机保持打开，可以一个接一个地扫描商品。

## components-locationbutton

获取设备的当前位置：用来查找附近的店铺，或填写地址。

- 只有按下按钮之后，浏览器才会询问用户；打开页面时不会询问
- `onLocate` 把位置交给应用，其中有 `latitude`、`longitude` 和以米为单位的误差 `accuracy` 等。组件不会把它发送到任何地方
- 没能得到位置时，会显示原因和接下来该做什么。请始终留有别的办法，例如填写地址的输入框

本页的故事不会获取你的位置，而是用东京站的位置代替。

## components-locationbutton--refused

用户拒绝时。原因和接下来该做什么会作为警告显示。要换成别的文字，请传入 `errors`。

## components-recorder

用麦克风录音：语音消息、备忘、朗读的回答等。

- 按下按钮开始。第一次使用时，浏览器会询问是否允许使用麦克风。录音期间会显示音量和时间。按停止按钮结束，按叉号按钮丢弃录音
- 录好的声音可以试听、重录或删除
- `onRecord` 把录音交给应用：`blob`、`type`、`extension`（iPhone 写出 `m4a`，其他大多是 `webm`）、`seconds` 和 `levels`。组件不会把它发送到任何地方
- 麦克风无法使用时，会显示原因和接下来该做什么

这一页的故事不会录下真实的声音：由一个替身代替麦克风给出音量。

## components-recorder--bars

单独使用 `Waveform`，可以用竖条按时间显示声音的大小。传入 `progress` 后，已播放的部分会着色。竖条本身不能按，播放按钮放在旁边。

## components-recorder--limited

传入 `maxSeconds` 后，到了这个秒数会自动停止，时间旁边会显示上限。

## components-recorder--refused

麦克风没有被允许时，原因和接下来该做什么会作为警告显示。要换成别的文字，请传给 `errors`。

## components-schedule

把日程显示在对应的日期和时间上，可以看一个月、一周或一天。

- 显示的日期和视图保存在应用的状态里。没有 `onViewChange` 时只有一种视图，也没有切换按钮
- 时间按墙上时钟显示的样子写成 `2026-12-22T09:30`，全天的日程写成 `2026-12-22`。由应用把时间换成要显示的时区
- 时间相同的日程并排显示
- `onOpen` 在按下日程时调用，`onCreate` 在按下某一天的按钮或空闲的时间时调用
- 传入 `onMove` 后，可以把日程拖到另一天或另一个时刻，也可以用 Shift 和方向键移动。用手指时先在日程上停留片刻。由应用把新时间放进日程
- 传入 `onResize` 后，可以拖动日程的下边缘来改变结束时间，也可以用 Alt、Shift 和方向键改变

## components-schedule--day

只显示一天，有足够的宽度并排显示同一时间的日程。

## components-schedule--japanese

`locale` 决定文字、一周从星期几开始、哪几天休息，以及用 12 小时制还是 24 小时制。这里是日本的一周，只有一种视图。

## components-schedule--month

显示每天的前几个日程。按日期的数字或其余日程的数量，会进入那一天。

## components-searchfield

输入搜索词的输入框。

- 只有输入了文字时才出现清除按钮。按 Escape 也能清除
- 在对话框中，输入框有文字时 Escape 只作用于输入框，对话框不会关闭
- 没有可见标签时要写 `aria-label`。`placeholder` 不能代替名称

## components-segmentedcontrol

从少量选项中选择一个，并立即生效。

- 它由单选按钮组成。按 Tab 键到达已选的那个，用方向键选择
- 切换画面用 `Tabs`，超过 5 个用 `Select`，提交后才生效的用 `Choice`
- 单个的开关用 `ToggleButton`。按下前后标签要保持不变（写"粗体"，不要写"取消粗体"）

## components-slider

选择大致的值。需要精确的值时用 `NumberField`。

- 用 `format` 加上单位。看到的值和读出的值都会改变
- 用方向键、Page Up / Down、Home、End 移动。点击滑轨也能移动，所以无法拖动的人也能使用
- 选择两个值之间的范围用 `RangeSlider`。一端不会越过另一端

## components-sortablelist

用户可以自己排序的列表。有三种方法。

- 拖动手柄。按 Escape 取消
- 在手柄上按上下方向键和 Home、End
- 按下手柄后出现的上移和下移按钮（为既不能拖动也不能用键盘的人准备）

`actions` 在每一行末端放按钮或菜单。

## components-sortablelist--actions

文字换行时，按钮仍留在行的末端。

## components-splitter

两个部分，中间有一条可以拖动的线，例如列表和其中选中的内容。

- `value` 是第一部分所占的空间，用百分比表示。把它存到应用的状态里
- 用键盘时，方向键移动这条线，Home 和 End 分别移到 `min` 和 `max`
- `label` 用这条线调整的那部分来命名
- 在窄屏幕上，改为一次只显示一个部分

## components-splitter--vertical

加上 `vertical` 后，两个部分上下排列。这时需要给它一个高度。

## components-stat

一个重要的数字，连同它的名称和变化。

- `value` 按读者所在国家的格式书写（`Intl.NumberFormat`）
- `trend` 的箭头不会被读出：方向要用 `change` 的文字说明
- 上升不一定是好事。用 `tone` 表明变化是好是坏，不要只靠颜色表达意思
- `before` 在前面显示之前的数字，`size="l"` 用于整个页面最重要的那一个数字

## components-stat--dashboard

每个放进一个 `Card` 并排显示。错误增多是坏的变化，即使箭头朝上。

## components-stat--large

把页面最重要的数字与之前的数字并排显示。两个数字都会被读出：“之前 3.6 h，现在 11.5 h”。

## components-stopwatch

从 0 开始向上计时，可以暂停和计次。

- 时间是与开始时刻之差，不数跳动的次数，所以标签页在后台或设备休眠都不会少算
- `precision` 是显示的精度：秒、十分之一秒或百分之一秒
- 它带有 `role="timer"`。屏幕阅读器读到这里时读出时间；每次计次都会朗读，但不会每次跳动都朗读
- 最新的计次在最上面。每一行有这次计次用了多久，以及从开始算起的时间
- `useStopwatch` 以值的形式给出同样的内容，用于自己的布局

## components-stopwatch--seconds-only

只到秒，没有计次：用来显示一项工作花了多久。

## components-stopwatch--with-use-stopwatch

与 `useStopwatch` 一起使用：由应用绘制，钩子负责计时。

## components-swipeactions

背后带操作的列表行，手机应用里常见的样子。

- 用手指把行推到一边，操作就会出现。行尾的按钮也能显示它们，所以鼠标、键盘和屏幕阅读器不需要滑动。按 Escape 行回到原位
- 一到三个操作，要带文字。不能撤销的事，仍然先用 `ConfirmDialog` 询问
- 每一行放进你自己列表的一个 `<li>` 里

## components-swipeactions--open

显示着操作的示例。自动检查也会看它们的颜色。

## components-switch

立即生效的开关。在稍后提交的表单中，请使用复选框。

## components-switch--busy

正在保存更改时的样子：滑块上有圆环转动，按下不起作用，焦点保留。

## components-switch--saving

每次更改都会立即保存。保存期间按下不算，结束后再按才会更改。

## components-table

把同类事物排在一起比较的表格。如果每个事物只有一个项目，用普通列表。

- 在 `label` 中写明是什么列表
- 作为行名称的单元格用 `<th scope="row">`
- 宽度不够时，只有表格内部横向滚动。在手机上，行的名称始终可见

## components-table--narrow

在手机上，第一列保持可读的宽度，其他列横向滚动时始终可见。

## components-tabs

在同一个位置切换显示的内容。始终有一个处于选中状态。

- 所选标签的内容放进 `TabPanel`，把 `Tabs` 的 `id` 传给它的 `tabs`
- Tab 键只会到达已选的标签。用左右方向键、Home、End 选择其他标签
- 宽度不够时横向滚动

## components-tabs--disabled

有一个现在不能选的标签页。方向键会跳过它。

## components-tabs--own

`Tabs` 的 props 不够用时，用 `TabList` 和 `Tab` 自己组合。

## components-tags

一排简短的词，例如标签或正在生效的筛选条件。

- 传入 `onRemove` 后可以逐个移除。移除后，焦点会移到旁边的按钮
- `removeLabel` 要写明移除哪一个（"移除 new"）。如果全部都是"移除"，听起来就无法区分
- 只有一个简短的词时用 `Badge`

## components-tags--tones

给某一项加上 `tone`，它就会用和 `Badge` 一样的颜色。状态由文字表达，颜色只是再说一遍。

## components-text

- `Link`：句子或列表中的链接。想让它看起来像按钮时用 `ButtonLink`
- `Disclosure`：只给想看的人展开的详细内容。不要放必不可少的信息
- `Highlight`：在文字中标出搜索的词
- `RelativeTime`：用距离现在多久来表示一个时刻，措辞随语言而定。指向它时显示准确的日期和时间

## components-text--found

不区分大小写，可以同时标出多个词。

## components-text--times

这里从 `now` 算起，所以无论哪天看都一样。没有 `now` 时从浏览器的时钟算起，文字会随时间更新。

## components-textfield

单行输入框。用 `<label>` 和 `id` 关联，或用 `aria-label` 命名。

值不可用时加上 `invalid`，并在输入框附近用文字写明原因。

## components-textfield--before-and-after

用 `before` 和 `after` 在输入框里放图标、单位或几个字符。点击它们也会让输入框获得焦点。屏幕阅读器不会把单位和输入框的名称一起读出，所以名称里也要写上单位。

## components-timeline

沿着一条线，按顺序列出发生过的事。

- 它是有序列表：屏幕阅读器会读出一共有几项、当前是第几项
- `tone` 和 `icon` 是给眼睛看的，同样的意思也要写在 `title` 中
- `time` 是文字：日期，或者 `RelativeTime`
- 正在进行的任务的步骤用 `Steps`

## components-timeline--with-icons

不同种类的事件，可以在圆点中加图标并使用不同的颜色。

## components-timer

从 `duration` 秒向下计时，圆环显示还剩多少。

- 可以暂停、重置，也可以增加时间（增加 `extendBy` 秒，省略时为一分钟）
- 结束是时钟上的一个时刻，不是跳动的次数，所以在后台标签页里也会准时结束
- 时间到时 `onDone` 被调用一次。声音或通知由应用发出
- 它带有 `role="timer"`。屏幕阅读器会在还剩 10 分钟、5 分钟、1 分钟、30 秒和 10 秒时，以及时间到时听到提示，而不是每秒
- 圆环每秒走一格；对要求减少动态效果的人，不做平滑移动
- `useTimer` 以值的形式给出同样的内容，用于自己的布局

## components-timer--long

一小时以上时也显示小时。

## components-timer--time-up

时间到时：圆环为空，`onDone` 已被调用，屏幕阅读器也得到了提示。

## components-timeselect

从浏览器的列表中选择时间，或者年份和月份。

- `TimeSelect` 列出从 `min` 到 `max`、每隔 `step` 分钟的时间，用于营业时间或预约时段。需要精确到任意分钟时用 `TimeField`
- `MonthSelect` 是一个月份列表和一个年份列表，例如卡片的到期月份。要选到某一天时用 `DatePicker`
- 无论哪种语言，值都是 `09:30` 和 `2026-03`。列表里的文字随 `locale` 变化

## components-timeselect--month

`MonthSelect`：在月份和年份都选好之前，值是 undefined。

## components-timeselect--none-chosen

传入 `placeholder` 后，一开始不选中任何时间。

## components-toast

短暂地告诉用户某件事已经完成。用 `Toasts` 包住应用后，在其中任何地方都可以用 `useToast()` 显示。
想自己管理列表时，把 `Toast` 放在 `NoticeArea` 中。

- 指针或焦点停在上面时，计时会暂停
- 带有 `actions` 的和 `danger` 会一直显示到被关闭，因为在读完或到达按钮之前消失会造成困扰
- 错过会有问题的内容，也要保留在页面上

## components-toast--from-anywhere

从任何地方显示。一个应用只放一个 `Toasts`。

## components-toolbar

工具栏的组件。

- `ToolButton` 只有图标。在 `label` 中也写上快捷键（`Zoom in [⌥ +]`）
- 选择一个用 `ToolSelect`，选择多个用 `ToolMenu`。用 `MenuField` 可以在复选框下方放输入框
- 需要 `ToolButton` 没有的属性（`aria-expanded` 等）时用 `Tool`。大小相同，里面只放图标
- 只在作用不同的分组之间放 `ToolSeparator`

## components-toolbar--fields

在复选框下方放输入框。选择后不会关闭，可以连续改变多项。

## components-toolbar--icon-only

只是偶尔改变的内容用 `iconOnly`。值显示在名称和工具提示中，选中期间按钮会带有颜色。

## components-tooltip

给可以操作的东西补充几句话。指针悬停或用键盘到达时显示。

- 只写没有它也能使用的内容。在触摸屏上可能不会显示
- 指针移到显示的文字上也不会消失。按 Escape 消失
- 只有图标的按钮不需要它：`IconButton` 会直接这样显示自己的 `label`
- `HoverCard` 以同样的方式在链接下方显示卡片：预览链接指向的内容

## components-tooltip--card

显示在链接下方的预览。触摸屏和屏幕阅读器不会显示卡片，所以其中的内容在链接指向的页面上也都有。

## components-tooltip--open

展开状态的示例。自动检查也会查看颜色和是否溢出。

## components-tracklist

专辑或播放列表的曲目列表。

- 按一首曲子或按 Enter 键即可播放。指针移到上面时，序号变成播放的标记
- `current` 标出播放器里的那首曲子。传入 `playing` 后标记的竖条会动，屏幕阅读器会读出“正在播放”
- `disabled` 的曲子会显示，但不能按。用于尚未发布的曲子
- `covers` 用小封面代替序号，适合由多张专辑的曲子组成的播放列表
- `loading`、`error` 和 `onRetry`、`empty` 表示的状态与其他列表相同

## components-tracklist--covers

用小封面代替序号。

## components-tracklist--empty

还没有曲子的播放列表。

## components-tracklist--failed

无法获取曲目时。

## components-tracklist--loading

正在获取曲目时。线条稍等片刻才出现，所以很快得到回应时什么也不显示。

## components-tree

像文件夹那样层层嵌套的内容。

- 右方向键展开并进入，左方向键收起并返回。上下方向键、Home、End 和标题的首字母也能移动
- Tab 键只停在一个位置
- 如果只是排列页面的去处，用 `NavList`
- 行的内容可以用 `children` 绘制。放入链接或按钮后，按 Enter 会触发第一个
- 几千行也没问题。先显示可见的部分，其余的随后补上，所以用浏览器的页内查找也能找到
- 打开时才获取内容的文件夹：用项目的 `loading` 和 `error` 说明进展

## components-tree--on-demand

打开时才获取内容的文件夹。`onExpand` 会收到文件夹的 id。内容到达之前传入 `children: []` 和 `loading`，没有获取到时传入 `error`。方向键可以移到说明失败的那一行，在那里按 Enter 会调用 `onRetryItem`。

## components-treeselect

从树中选择一项，例如要把文件移到的文件夹。

- 树在输入框下方打开，通往已选项的路径是展开的
- 按键与 `Tree` 相同：方向键移动和展开，Enter 选择，Escape 关闭
- 加上 `leavesOnly` 后，包含其他项的项只会展开和收起
- 平铺的列表请用 `RichSelect` 或 `Select`

## components-treeselect--leaves-only

还没有选中任何项，而且只能选择不包含其他项的项。

## components-uiprovider

在应用的最外层放一个。语言、国家和主题会传到里面的所有组件。

- 从内部改变时用 `useUi()`，它返回 `{ locale, theme, setLocale, setTheme }`
- 主题只改变 CSS 变量，所以组件不会重新绘制。改变语言时，只重新绘制使用文字的组件
- `words` 是组件自己说的话（"关闭"、"下个月"）。英文已经内置，其他语言只传入需要的，例如 `{ ja, 'zh-Hans': zhHans }`
- 没有提供的语言，可以用同样的形式写好后传入（`{ fr: { close: 'Fermer' } }`）。缺少的部分会显示英文
- 想记住用户的选择，用 `onChange` 接收并保存，下次通过 `locale` 和 `theme` 传入
- `theme="system"` 跟随设备的设置
- 在里面再放一个，可以只改变那一部分。不放也能使用组件（浅色，语言为页面的 `lang`）

## components-uiprovider--nested

里面再放一个。只改变传入的国家，主题保持外层的。书写方向也会跟随国家，变成从右到左。

## components-uploadlist

选中的文件的列表，放在 `DropZone` 或 `FileField` 的下方。

- 传入 `busy` 和 0 到 1 的 `progress` 时显示进度条。没有 `progress` 时，圆环会转动
- `error` 说明文件没有到达的原因。传入 `onRetry` 后会显示重新发送的按钮
- `done` 会给已到达的文件加上对勾。只是选中、还没有发送的文件不要传
- `onCancel` 停止正在上传的文件，`onRemove` 把文件从列表中移除
- 已到达和失败的文件会向屏幕阅读器播报一次。它本身不发送任何内容，由应用来发送

## components-uploadlist--default

一个知道大小、正在上传的文件，一个不知道大小的，一个失败的，一个已到达的。

## components-uploadlist--with-drop-zone

与 `DropZone` 一起使用：先选的文件正在上传时，仍然可以添加文件。

## components-video

带有自己按钮的视频组件，在每个浏览器中都一样。

- 按钮一直显示在画面下方：播放、后退和前进 10 秒、时间线、音量、速度和全屏。字幕、浏览器的小窗口和影院模式在可用时出现
- 按键与视频网站相同：空格或 K、J 和 L、方向键、M、F、C、数字、`<` 和 `>`
- 在 `sources` 中给出几种格式，浏览器会播放它能播放的第一个。一个都不能播放时，播放器会说明是哪些格式，并提供文件下载

## components-video--captions

`tracks` 是 WebVTT 格式的字幕。用菜单或 C 键打开。

## components-video--theater

传入 `onTheaterChange` 后会出现影院模式按钮。把播放器变宽的是页面：这里是去掉了外层盒子的宽度上限。

## components-video--cannot-play

没有浏览器能播放的格式：播放器会说明是什么格式，并提供文件下载。

## components-virtuallist

对几千项的列表，只绘制可见的部分。

- 每一行的高度相同（`itemHeight`）
- 浏览器的页内查找找不到不可见的行，请加上筛选用的输入框
- 几百项以内，普通列表更合适
- 屏幕阅读器会告诉用户这是第几项、共多少项

## components-voicecall

与助手或他人的语音对话：轮到谁、随声音变化的图形、正在说的内容的文字，以及静音和结束按钮。

- `state` 表示轮到谁：`listening`（使用者可以说话）、`thinking`（正在生成回答）、`speaking`（正在播放回答）。`level` 是当前听到的声音的大小
- `caption` 是正在说的内容的文字：给听不到的人，以及身处嘈杂环境的人看
- 状态变化时会告诉屏幕阅读器。字幕不会：声音已经在说了
- 组件只负责显示。打开麦克风（`useMicrophone`）、把声音发送到服务器或模型、播放回答，都由应用来做。`useVoiceLevel` 可以从流中测出 `level` 的值

这一页的故事不听也不说：由一段脚本来改变状态。

## components-voicecall--refused

麦克风没有被允许时，用 `error` 说明原因，按钮可以重新开始。

## components-voicecall--states

单独的 `VoiceOrb`，按状态排列。`listening` 是空心的环，`speaking` 是实心的圆，不靠颜色也能区分。旁边没有文字说明状态时，请加上 `label`。

## components-voicecall--transcript

到目前为止说过的内容，作为聊天消息放在下方。回答在播放期间显示为字幕。

## charts-barchart

把数量并排比较：`data` 的每一行画一组柱子。

- 指针移到一组柱子上时显示数值，不需要脚本。同样的数值也在“数据表”里，读屏软件读的就是这张表
- 各系列按顺序使用 8 种图表颜色。名称显示在图例中，因此不只靠颜色传达含义
- 它来自 `@soroe/charts`，是 `@soroe/ui` 之外的独立包

## charts-barchart--grouped

两个系列在每组中并排，图例说明哪个是哪个。

## charts-barchart--stacked

加上 `stacked` 后，各系列成为一根柱子的各个部分，柱子的高度是它们的总和。

## charts-barchart--below-zero

小于零的数从零线向下延伸。这里用 `format` 把数值写成金额。

## charts-barchart--many-rows

行数多时柱子变细，只写出部分名称，在较窄的地方写得更少。没有数值的行没有柱子。

## charts-barchart--loading

获取数据期间，`loading` 的文字显示在图表的位置上，高度相同。已有的行会保留，文字显示在下方。

## charts-barchart--failure

`error` 说明什么没有获取到。传入 `onRetry` 后会显示重试按钮。

## charts-linechart

展示数值沿某个顺序（通常是时间）的变化：每个系列一条线。

- 显示指针所在位置上所有系列的数值，不需要脚本。同样的数值也在“数据表”里，读屏软件读的就是这张表
- 坐标轴从零开始，除非用 `min` 另行指定
- 像访问量和比率这样大小不同的两种量，要分成两张图表：数值轴只有一条

## charts-linechart--area

只有一个系列时使用 `area`：向下浅浅地填充到零线。

## charts-linechart--gaps

没有数值的行会让线断开，不会为它们编造数值。行数多时只写出部分名称。

## charts-linechart--percent

用 `min` 和 `max` 设定坐标轴的两端，用 `format` 设定数值的写法：这里是百分比。

## charts-sparkline

用一个词那么小的尺寸展示一列数值的形状：放在卡片或表格里当前数值的旁边。

- 没有坐标轴，也没有悬停。在 `label` 中用文字说明它表示什么：读屏软件得到的只有这些
- 它从最小值画到最大值，所以表现的是方向，而不是大小
- 它来自 `@soroe/charts`，是 `@soroe/ui` 之外的独立包

## charts-sparkline--area

加上 `area`，并换成另一种图表颜色的示例。

## charts-sparkline--in-stats

放在 `Stat` 的数值下方的示例，每个都在 `Card` 里。

## markdown-markdown

以 Soroe UI 的外观显示用 Markdown 写的文本：CommonMark，加上 GitHub 的表格、任务列表、删除线和不加标记的链接。

- 任何人写的文本都安全。文本中的 HTML 按原样显示，绝不运行；链接和图片只通向网络、邮件地址、电话号码或网站自身
- 服务器写出的 HTML 本身就是完整的。在 React 中它是服务器组件
- 它来自 `@soroe/markdown`，是 `@soroe/ui` 旁边的独立的包

## markdown-markdown--table-and-tasks

表格指定每一列的对齐方式，比所在位置更宽时就地滚动。任务的复选框显示是否完成；它不能点击。

## markdown-markdown--from-anybody

访客写的一条评论。有了 `headingLevel`，它的 `#` 是低于页面标题的标题；有了 `breaks`，每个换行都保留；设置 `images={false}` 时，图片只是链接；有了 `newTab`，打开链接时页面仍然保留。脚本、想要运行脚本的图片和通向 `javascript:` 的链接都只是文字。

## examples-sign-in-sign-in

可以复制使用的页面示例。只用 Soroe UI 的组件组成，没有写任何 CSS，也不会真的登录。
源代码在 `packages/ui-catalog/stories/auth/`。

- `autoComplete` 是 `username` 和 `current-password`，密码管理器可以填写这两项。也不阻止粘贴（WCAG 3.3.8）
- 邮箱地址错误和密码错误显示同一句话。从这句话看不出谁有账号
- 发送期间，输入框可以读但不能改，按钮会转动
- 其他服务的图标由应用传入。Soroe UI 中一个也没有

## examples-sign-in-sign-in--other-ways

表单下方是其他服务和通行密钥。

## examples-sign-in-sign-in--mistakes

没有填写的内容显示在各个输入框下方，焦点移到其中第一个输入框。

## examples-sign-in-sign-in--sign-in-failed

服务器拒绝的时候。不说明两项中哪一项不对。

## examples-sign-in-sign-in--too-many-tries

多次输错之后：说明要等多久，并给出不用等待的办法。

## examples-sign-in-sign-in--try-it

把所有页面连在一起，服务器是虚构的。用 `aoi@example.com` 和密码 `correct horse` 登录，
然后输入验证码 `123456`。

## examples-sign-in-sign-up

创建新账号的流程，从表单到最初的几个问题：注册、等待邮件或输入验证码、通过邀请加入、初次设置。

- 已有账号的地址在表单中不会被拒绝。下一个页面相同，由邮件说明这一点
- `autoComplete` 是 `name`、`email` 和 `new-password`
- 服务条款是由用户自己勾选的复选框，不预先勾选

## examples-sign-in-sign-up--check-your-email

等待用户点击邮件中的链接。

## examples-sign-in-sign-up--email-code

或者在这里输入邮件中的验证码：适合在另一台设备上读邮件的应用。

## examples-sign-in-two-step-verification

登录的第二步，包含账号可以拥有的所有方式：身份验证器应用的验证码、短信或邮件验证码、
通行密钥或安全密钥、备用验证码。

- 验证码是一个带有 `autoComplete="one-time-code"` 的输入框：手机会给出短信中的验证码，也可以粘贴。不需要记住，也不需要照着输入（WCAG 3.3.8）
- 每个页面都有通向其他方式的入口，再往后有找回账号的入口
- “在此设备上不再要求”在用户勾选之前是关闭的
- 用二维码和备用验证码开启两步验证，属于设置页面

## examples-sign-in-two-step-verification--default

身份验证器应用的验证码。

## examples-sign-in-two-step-verification--text-message

通过短信发送：显示发送到哪里（号码的大部分被隐藏），并有重新发送的按钮。

## examples-sign-in-two-step-verification--wrong-code

验证码不正确或已过期。输入框重新变空，并获得焦点。

## examples-sign-in-two-step-verification--passkey-failed

浏览器的窗口被关闭，或者密钥不属于这个账号。

## examples-sign-in-two-step-verification--choose-a-way

只显示这个账号设置过的方式。

## examples-sign-in-company-sign-in

通过公司自己的页面登录（单点登录）：从公司邮箱前往那个页面，再返回。

- 只凭地址就能知道该去哪里，所以先询问地址
- 公司只允许自己的页面时，不显示可以尝试的密码框
- 公司的页面没有让用户登录就把用户送回来时，用户多半无法自己解决。页面说明该问谁，并为管理员保留那个页面的回答

## examples-sign-in-company-sign-in--email-first-of-all

先只询问地址。之后由服务器决定是前往密码还是前往公司。

## examples-sign-in-company-sign-in--only-through-company

地址属于只允许通过自己的页面登录的公司。

## examples-sign-in-password-reset

重置密码，从申请到结束：申请、邮件已发送、设置新密码、完成，以及链接已失效。

- “邮件已发送”对任何地址都显示同一句话。否则任何人只要申请就能查出谁是用户
- 新密码只输入一次。输入框中的按钮可以显示它
- 输入框是 `new-password`，地址也作为 `username` 放在表单中：密码管理器会提议生成密码，并保存到正确的账号下
- 规则只有长度，在出错之前就说明。强度在输入时显示

## examples-sign-in-password-reset--new-one-refused

服务器拒绝的时候：太短，或者已在泄露事件中出现过。

## examples-sign-in-password-reset--link-expired

链接已被使用，或超过了一小时：在申请新链接的表单上方说明。

## examples-sign-in-accounts-and-sessions

一台设备上有多个账号时的页面，以及会话发生变化时的页面：选择账号、从列表移除、登录状态下切换、
选择团队、重新登录、已退出登录、账号被暂停。

- 列表中的地址大部分被隐藏。在公用电脑上，不应让下一个人看出谁用过。在设备通常是共用的地方，不要保留列表
- 每一行只有一个按钮，名称中带有人名，例如“继续 Aoi Tanaka”
- 重新登录时只询问密码，并说明工作内容仍然保留

## examples-sign-in-accounts-and-sessions--switch

在应用中：通过栏中的账号菜单，不用退出登录就能切换到其他账号。

## examples-sign-in-accounts-and-sessions--sign-in-once-more

一段时间没有操作而退出登录之后。

## markdown-markdowneditor

用来书写 Markdown 的文本框，预览由 `Markdown` 绘制。

- 它是普通的文本框：日语、中文和其他任何输入法都像在别的文本框里一样工作，撤销、拼写检查和语音输入也一样
- 按钮在选中内容的两侧或各行的开头写上 Markdown 的符号，再按一次则去掉。粗体、斜体、代码和链接有快捷键
- 在列表中按 Enter 开始下一项；在空的项上按 Enter 结束列表
- 这一排按钮对 Tab 键来说只是一站：方向键、Home 和 End 在按钮之间移动

## markdown-markdowneditor--preview

预览按 `Markdown` 之后显示的样子显示文本：给 `viewer` 传入与那里相同的 props。预览打开时文本框被隐藏，已输入的内容会保留。

## markdown-markdowneditor--in-a-form

放在 `FormField` 里，由它给出标签、提示和错误信息。`name` 让文本随表单一起提交。

## markdown-richtexteditor

按成品的样子书写文本的编辑框：粗体就是粗体，列表就是列表。应用得到的是 Markdown，与 `MarkdownEditor` 相同，所以写下的内容可以用 `Markdown` 显示。

- 日语、中文和其他输入法都能使用：组字过程中的按键不会被处理
- 在行首输入 `#`、`-`、`1.`、`>` 或 `[ ]` 再加一个空格，会生成相应的块，与 Markdown 相同
- 按钮显示光标所在位置的格式。粗体、斜体、代码和链接有快捷键
- 按钮栏只占 Tab 键的一站，在编辑框里按 Tab 键会离开编辑框
- 它在单独的路径 `@soroe/markdown/react/rich` 上：只有需要编辑的页面才加载编辑引擎

## markdown-richtexteditor--kept-as-written

编辑器自己不会写的 Markdown（例如表格）按原样留在文本里，显示在虚线框中。在那里可以把它当作文字修改，什么都不会丢失。

## markdown-richtexteditor--in-a-form

放在 `FormField` 里，由它给出标签、提示和错误信息。`name` 让 Markdown 随表单一起提交。

## 3d-modelviewer

以应用的外观显示 3D 模型，读者可以旋转它并从近处观看。支持 GLB 和 glTF、VRM、STL、OBJ、PLY 和 3MF。

- 它来自 `@soroe/model`，是 `@soroe/ui` 之外的独立包。模型由 three.js 读取和绘制：应用一并安装 `three`，它在第一个模型出现时才加载
- 在 `label` 中写明模型是什么。读屏软件看不到图像：它会读出 `label`，并在每次旋转后读出现在从哪里看
- 拖动可以旋转，按住 Shift 或用右键拖动可以移动，在某个位置按两次可以看向那里。在按下模型之前，滚轮滚动页面；之后用于缩放
- 方向键旋转，按住 Shift 则移动，`+` 和 `-` 缩放，Home 回到最初的视角
- 文件中的动画由按钮开始。只有 VRM 中的人物会自己动，按下暂停按钮即可停止；对要求减少动态效果的人，它保持静止

## 3d-modelviewer--front

`view` 是某一侧的名称，或自定义的相机：`{ turn, tilt, distance, target }`。

## 3d-modelviewer--for-printing

STL 没有颜色和单位，并且以 z 为上。如果模型横躺着，可以用 `up` 调整。

## 3d-modelviewer--point-cloud

没有面的 PLY 是点云，扫描仪会写出这样的文件。

## 3d-modelviewer--details

工具栏末尾的按钮会显示格式、尺寸以及要绘制的数量。

## 3d-modelviewer--avatar

VRM 是人物的文件。通过 `vrm` 传入 `@pixiv/three-vrm` 后，人物会呼吸、眨眼，头发会摆动，工具栏中的列表可以改变表情。详细信息说明作者和使用条件。

## 3d-modelviewer--with-comments

传入 `comments` 后，可以对模型上的位置发表评论：先按列表中的加号，再按位置。旋转模型时标记留在原处，转到背后时会变淡。选择评论会回到发表时的视角。在较新的文件中，如果那里已没有模型的表面，评论仍留在列表中，并会加以说明。

## 3d-modelviewer--loading

模型到达之前的显示。

## 3d-modelviewer--failure

不是模型的文件。

## components-comments

对文件的评论，适用于任何类型的查看器：文件中有标记，旁边的列表里有评论和回复。

- `PdfViewer` 已内置评论功能，传入 `comments` 即可。这里的组件用于你自己的查看器
- `useComments` 保存当前选中的评论和正在书写的位置。`CommentArea` 包住文件并绘制列表，`CommentToggle` 显示列表，`CommentPin` 标记位置，`CommentOffer` 出现在选中文字的旁边
- 评论由应用保存。`comments` 的每个函数都可以返回 Promise：按钮会等待它完成，失败时文字仍留在输入框中
- 不传 `onAdd`、`onReply` 等函数时，评论只能阅读

## components-comments--on-a-picture

图片上的图钉。按下后，列表中会显示对应的评论。

## components-comments--new-comment

按下加号后，先要指定位置：按图片上的某处，或用键盘按提示旁的按钮。

## components-comments--only-to-read

只传入 `threads` 时，评论可以阅读，但不能添加任何内容。

## components-comments--beside-selected-text

在文件中选中文字后，出现在它旁边的按钮。

## pdf-pdfviewer

在页面中用应用的外观显示 PDF：可以滚动、翻页和缩放页面，可以选择并复制文字，还可以加上保存文件的按钮。

- 它来自 `@soroe/pdf`，是 `@soroe/ui` 之外的独立包。文件由 pdf.js 读取：应用一并安装 `pdfjs-dist`，它在第一个查看器出现时才加载
- 在 `label` 中写明这是什么文件。页面的文字是真正的文字，读屏软件可以读出
- 用 `className` 给它一个高度。只绘制看得见的页面，所以长文件和短文件一样轻
- PDF 里的脚本绝不会运行，表单也不能填写

## pdf-pdfviewer--download

加上 `download` 后，会出现保存文件的按钮。传入文字时，它是保存的文件名。

## pdf-pdfviewer--whole-page

`zoom="page"` 一次显示整页；数字是比例，1 为 100%。

## pdf-pdfviewer--japanese

一个没有内嵌字体的日文文件。它需要 pdf.js 的 `cmaps/`，由 `assets` 指明位置，并用读者设备上的日文字体绘制。

## pdf-pdfviewer--long-file

五百页。输入页码可以立刻跳到任何一页。

## pdf-pdfviewer--thumbnails

工具栏的第一个按钮会显示一列页面的小图；`thumbnails="open"` 让它从一开始就显示。按一下就到那一页，方向键在这一列里移动。

## pdf-pdfviewer--search

放大镜，或者在查看器里按 Ctrl+F 和 ⌘F，会查找整个文件，包括没有绘制的页面。Enter 到下一处，Shift+Enter 到上一处。

## pdf-pdfviewer--links

文件里的链接可以使用：指向文件中某一页的链接会到那一页，指向网页地址或邮件地址的链接在另一个标签页中打开。其他种类的地址，以及链接会执行的东西，都会去掉。`links={false}` 会去掉所有链接。

## pdf-pdfviewer--with-comments

传入 `comments` 后，可以对文字、某个位置或整页发表评论。选中文字后按“评论”，或按列表中的加号。评论由应用保存。换成较新的文件时，会重新查找这些文字；文字已不存在的评论仍留在列表中，并会加以说明。

## pdf-pdfviewer--loading

文件还在路上时的样子。最初的 0.3 秒什么都不显示：立刻就到的文件不会闪一下。

## pdf-pdfviewer--failure

一个不是 PDF 的文件，带有重试的按钮。

## office-docxviewer

在页面中显示 Word 文件，供人阅读：标题、正文、列表、表格、图片和注释，排在一张随可用宽度变化的长页上。

- 它来自 `@soroe/office`，是 `@soroe/ui` 之外的独立包。文件由它自己在浏览器中读取
- 它不是打印页面的副本：换行和分页的位置与 Word 不同，页眉和页脚不显示
- 在 `label` 中写明这是什么文件。标题、列表和表格都是真正的元素，读屏软件可以据此移动
- 宏绝不会运行，也不会获取文件之外的任何东西

## office-docxviewer--download

加上 `download` 后，会出现保存文件的按钮。传入文字时，它是保存的文件名。

## office-docxviewer--with-comments

传入 `comments` 后，可以对文字和整个段落发表评论。选中文字后按“评论”，或先按列表中的加号，再点按段落。评论由应用保存。换成较新的文件时，会重新查找这些文字；文字已不存在的评论仍留在列表中，并会加以说明。

## office-docxviewer--japanese

日文合同中使用的编号，以及汉字上方的注音。

## office-docxviewer--failure

一个不是 Word 的文件。再试一次也会同样失败，所以没有重试按钮。

## office-xlsxviewer

在页面中显示 Excel 文件，供人阅读：数值按 Excel 的写法显示，并保留颜色、边框、合并的单元格和冻结的行。

- 它来自 `@soroe/office`，是 `@soroe/ui` 之外的独立包。文件由它自己在浏览器中读取
- 公式显示随文件保存的结果，不做任何计算
- 不显示图表、图片和条件格式的颜色。工作表中有图表或图片时，会在下方说明
- 用方向键在单元格之间移动，用 Ctrl+C 或 ⌘C 复制选中的单元格

## office-xlsxviewer--download

加上 `download` 后，会出现保存文件的按钮。传入文字时，它是保存的文件名。

## office-xlsxviewer--with-comments

传入 `comments` 后，可以对单元格发表评论：选择单元格后按表格下方的按钮，或按列表中的加号。评论由应用保存。换成较新的文件时，会连同所在的行重新查找；值已改变的评论仍留在列表中，并会加以说明。

## office-xlsxviewer--japanese

按文件的要求，用日本年号显示日期。

## office-xlsxviewer--long-file

五万行。只绘制看得见的单元格。

## office-xlsxviewer--failure

一个不是 Excel 的文件。再试一次也会同样失败，所以没有重试按钮。

## charts-barchart--goal

`marks` 在重要的数值（如目标）处画一条线。数值轴会延伸到这条线，屏幕阅读器也会读到它。

## charts-linechart--before

带 `dashed` 的系列画成虚线：这里是用来和本周比较的上周。

## charts-donutchart

用圆环显示整体中的各个部分，旁边列出每个部分的数字和占比。

- 用于总和有意义的几个部分，最多约六个。小的部分合并为“其他”
- 要比较很多项时，请用 `BarList`：长度比角度更容易比较
- 圆环旁的列表写出了所有数字，不必把指针移上去。屏幕阅读器读的也是这个列表

## charts-donutchart--reached

`total` 在中间显示别的内容，`color` 用来选颜色：这里是目标的完成度。

## charts-donutchart--loading

获取数据期间，`loading` 的文字显示在圆环的位置上，高度相同。

## charts-barlist

排名：名称和数字，每项下面有一根用来比较的条。

- 用于按访问量排列的页面、按销售额排列的商品，名称很长或行数很多也可以
- 顺序保持传入时的样子：请自行排序，最好从大到小
- 每个数字都写出来了，不必把指针移上去

## charts-barlist--shares

把 `max` 设为 1，条的长度就是占整行的比例。用 `Link` 作名称，可以前往该行的页面。

## charts-barlist--failure

`error` 说明什么没有获取到。传入 `onRetry` 后会显示重试按钮。

## charts-scatterchart

显示两个数量之间的关系：每个事物一个点，例如拉取请求的大小和合并前经过的小时数。

- 指针靠近一个点时，显示它的名称和数字。点击会选中它，轻触会选中最近的点
- 使用键盘时，左右方向键沿一条轴经过各点，上下方向键沿另一条轴。Escape 取消选择
- 点的种类用颜色和形状区分：实心点和圆环
- 所有数字也在“数据表”中

## charts-scatterchart--highlighted

`highlight` 让一些点突出显示，并在图例中说明它们是什么。横线表示目标。

## charts-scatterchart--thousand

一千个点，绘图区更高。点重叠得越多，颜色越深。

## charts-scatterchart--linear

没有 `log` 时，相同的间隔表示相同的差。`min` 为 0 时，轴从零开始。

## charts-heatmap

用颜色显示两个维度的交叉：按星期和时段统计的订单，或第几周有多少人回来。

- 数字越大颜色越深，共五级。它用来看规律：把指针移到格子上会显示确切的数字
- 虚线格子是空缺。那里没有统计，这和零不一样
- 数字也在“数据表”中，屏幕阅读器读的就是这张表

## charts-heatmap--percent

用另一种图表颜色显示 0 到 100% 的比例：首次购买几个月后仍在下单的人。

## charts-heatmap--loading

获取新数据期间，已有的数字会保留，文字显示在下方。

## components-dashboard

并排的小组件：数字、图表、列表。在 `editing` 时，每个人可以按自己的需要排列。

- 拖动手柄移动小组件，拖动角落调整大小。按 Escape 取消
- 在手柄和角落上按方向键，效果相同
- 对于两者都不能用的人，按下手柄会出现效果相同的按钮

空间足够时有四列，然后是两列、一列，顺序始终不变。小组件是应用状态中的一个列表：`onChange` 会传回整个列表，可以直接保存。

## components-dashboard--actions

不在编辑时，`actions` 在标题行末尾放置内容。

## components-dashboard--no-widgets

所有小组件都移除后，显示 `empty`。

## examples-shop-overview

一个小商店应用的首页，可以直接复制使用。它把带快捷选项的时间段（`DateRangePicker`）、带变化的数字（`Stat`）、`@soroe/charts` 的图表和每个人可自行排列的小组件（`Dashboard`）组合在一起，没有写任何 CSS。

- 顶部的时间段对所有小组件生效，每个小组件都会与上一期比较
- “排列”进入编辑。被移除的小组件可以用“撤销”或从菜单中找回
- 为每个人只保存 id 和大小，所以更改标题或增加小组件都不需要迁移

## examples-shop-overview--arranging

排列时：每个小组件都有手柄、角落和移除按钮。

## examples-messaging-app

可以复制使用的消息应用界面。左侧是对话列表，旁边是打开的对话；在手机上只显示其中一个。回复来自定时器，不会发送到任何地方。

## maps-worldmap

按你对各国掌握的内容为国家着色的世界地图。

- 国家用 ISO 3166-1 代码（`JP`）指定。国家名称由浏览器（`Intl.DisplayNames`）按页面语言给出
- 颜色从不是唯一的标志：图例写出各级的范围，指针停在国家上时显示名称和数值，屏幕阅读器也读到同样的内容，各行还在“数据表”里
- 按 Tab 进入地图，方向键在国家之间移动，输入字母会移到下一个以该字母开头的国家
- 轮廓来自 Natural Earth（公有领域）。Natural Earth 按实际控制一个地区的一方来画边界。可以用 `map` 换成你自己的地图
- 它来自 `@soroe/maps`，是 `@soroe/ui` 之外的一个独立的包

## maps-worldmap--categories

有了 `category`，每个类别有自己的颜色。有了 `patterns`，颜色上叠加线条和圆点，不靠颜色也能区分类别。

## maps-worldmap--one-by-one

`color` 写的是为每个国家单独指定的颜色所在的键。

## maps-worldmap--select

有了 `onSelect`，国家成为选项：点击或按 Enter 选择一个。选中的国家轮廓变粗，屏幕阅读器会读出它已被选中。

## maps-worldmap--zoom

有了 `zoom`，可以用按钮、按住 Ctrl 或 ⌘ 的滚轮、拖动和双指来缩放和移动地图。
显示整张地图时，单指滚动页面；放大之后，单指移动地图。

## maps-worldmap--part-of-the-world

`focus` 写上世界某一部分的名称，就把那一部分放进画面。

## maps-worldmap--some-countries

`focus` 写上代码，就把这些国家放进画面；有了 `only`，其他国家不再绘制。

## maps-worldmap--one-country

只有一个国家。轻量地图在这个大小下显得粗糙，所以这个故事使用精细地图（`@soroe/maps/detailed`），应用只在需要的地方加载它。

## maps-worldmap--around-the-pacific

`center` 指定哪条经线在正中，这里是东经 150 度，和日本制作的地图一样。
地图在地球的另一侧切开，跨过通常边缘的国家（俄罗斯、斐济）保持完整。

## maps-worldmap--small-countries

小得看不见的国家有一个圆点（这里是马耳他、新加坡和斐济）。`markers="all"` 给每个小国都加上，`none` 则都不加。

## maps-worldmap--mercator

`projection` 用另一种方式把地球展平：这里是墨卡托投影，和网络地图一样。

## maps-worldmap--projections

`projection` 指定把地球展平的方式。没有哪张平面地图能保留一切：`equal-earth` 和 `mollweide` 保持面积，`mercator` 保持角度，
`winkel-tripel` 每一项都略有偏差。`orthographic` 和 `azimuthal-equidistant` 是圆形的，以 `center` 中的地点为正中。

## maps-worldmap--globe

从外面看地球的样子，`center` 是正中的地点。有了 `zoom`，用鼠标或手指拖动会转动它，点击会转到那个地点，双指或按钮可以缩放。
地球背面的国家在表格里。

## maps-worldmap--from-one-place

使用 `azimuthal-equidistant` 时，每个地点到中心的距离和方向都与地球上一致：这里以东京为中心。地球的另一侧沿着边缘被拉长。

## maps-worldmap--northern-territories

地图按实际控制一个地区的一方来画边界。如果应用要把择捉岛、国后岛、色丹岛和齿舞群岛画为日本的一部分，`withNorthernTerritories` 可以从两张地图中的任意一张生成这样的地图：
左边是原样的 `detailed`，右边是它生成的地图。

## maps-worldmap--prefectures

日本的 47 个都道府县：把 `@soroe/maps/japan` 的 `japan` 传给 `map`。都道府县用 ISO 3166-2 代码（`JP-13`）表示。不写 `focus` 时，画面里就是整个日本。

## maps-worldmap--region-of-japan

在日本地图上，`focus` 也可以写地方的名称：`hokkaido`、`tohoku`、`kanto`、`chubu`、`kinki`、`chugoku`、`shikoku`、`kyushu`。

## maps-streetmap

可以一直放大到街道、并标出你的地点的地图。

- 它来自 `@soroe/street-map`，是 `@soroe/ui` 之外的独立包。地图由 MapLibre 绘制：应用一并安装 `maplibre-gl`，它在第一张地图出现时才加载
- 用 `map` 指定地图的来源，不会从没有写明的地方加载任何内容。这里的小镇是虚构的，就在这个页面里
- 地图的来源始终写在角落。没有写明来源时显示 OpenStreetMap
- Tab 键在图钉上只停一次，方向键在图钉之间移动。所有图钉也在列表中，因此看不到地图也能找到地点
- 要给各国着色的世界地图，请用 `@soroe/maps` 的 `WorldMap`

## maps-streetmap--details

按下图钉会打开气泡。`details` 绘制其中的内容：这里是一句话和一个按钮。

## maps-streetmap--many-pins

两千个图钉。靠得很近的会合并成一个并显示数量，按下后地图放大。

## maps-streetmap--list-of-places

上方的按钮打开图钉列表；`list="open"` 从一开始就显示它。按下列表中的地点会移动到对应的图钉。

## maps-streetmap--where-you-are

`location` 标出使用者的位置，圆圈的大小表示误差范围，列表会写出到每个地点的距离。地图不会向浏览器询问位置：由应用在使用者需要时询问。

## maps-streetmap--refused

在 `actions` 中放入 `LocationButton`，它会向浏览器询问使用者的位置，得不到时在地图上说明原因。此示例总是被拒绝。

## maps-streetmap--in-a-long-page

加上 `polite` 后，滚轮和单指移动的是地图周围的页面。适合放在长页面中间的地图，否则只想继续往下读的人会在地图上停住。

## maps-streetmap--loading

地图加载期间。最初 0.3 秒不显示任何内容，因此马上就能显示的地图不会闪烁。

## maps-streetmap--failure

地图无法加载时。地点列表仍然可以阅读。

## maps-placefield

询问地点的字段：按下地图，图钉就放在那里。

- 也可以直接写纬度和经度，因此不需要看到地图，也不需要使用鼠标。用键盘时，方向键移动地图，Enter 键把图钉放在地图中央
- 传入 `search` 会加上按地址或名称查找的字段。地点由应用查找：本包不含地址，也不会向任何服务查询
- `onChange` 传入选中的地点，移除时传入 `null`。加上 `name` 后会随表单一起发送
- 它与 `StreetMap` 一样来自 `@soroe/street-map`，使用相同的 `map`

## maps-placefield--search

传入 `search` 后，可以按地址或名称查找地点。可以试试“图书馆”。只有按 Enter 键或按钮时才查询，不会每输入一个字就查询。

## maps-placefield--in-a-form

放在表单中的示例，带有初始地点，应用的错误信息显示在字段下方。

## maps-states-and-provinces

一个国家的州、省或地区的地图。把该国的轮廓作为 `map` 传给 `WorldMap` 来绘制。

- 每个国家单独导入，应用只加载用到的国家
- 州和省用 ISO 3166-2 代码（`US-CA`）指定，只有英国使用国家统计局的代码
- 面积比例保持不变，相距很远的部分画在单独的框里
- 轮廓来自 Natural Earth（公有领域），减少了点数

## maps-states-and-provinces--united-states

美国 50 个州和华盛顿哥伦比亚特区的地图：把 `@soroe/maps/united-states` 的 `unitedStates` 传给 `map`。阿拉斯加和夏威夷画在单独的框里，其中阿拉斯加的比例尺更小。

## maps-states-and-provinces--china

中国大陆的省、自治区、直辖市以及香港、澳门的地图：把 `@soroe/maps/china` 的 `china` 传给 `map`。同一个导入里的 `chinaWithTaiwan` 还包含台湾。

## maps-states-and-provinces--united-kingdom

苏格兰、威尔士、北爱尔兰和英格兰九个地区的地图：把 `@soroe/maps/united-kingdom` 的 `unitedKingdom` 传给 `map`。地区用英国国家统计局的代码表示。

## maps-states-and-provinces--france

法国 18 个大区的地图：把 `@soroe/maps/france` 的 `france` 传给 `map`。五个海外大区画在单独的框里，每个框的比例尺各不相同。

## maps-states-and-provinces--germany

德国 16 个州的地图：把 `@soroe/maps/germany` 的 `germany` 传给 `map`。在德语页面上，州名以德语显示。

## diagrams-diagrameditor

绘制示意图的编辑器：用线连接图形，可以有一页或多页，以 `.drawio` 文件打开和保存。

- 它来自 `@soroe/diagram`，是 `@soroe/ui` 之外的独立包
- 从选中图形旁边的箭头拖到另一个图形，就会用线连接；点按箭头会添加一个已连接的图形
- 双击图形可以写文字。键盘也能完成所有操作：Enter 选中第一个图形，Tab 选中下一个，方向键移动
- 编辑器不认识的内容，保存后仍原样留在文件里
- 在 `label` 中写明这是什么图，高度用 `className` 设置

## diagrams-diagrameditor--empty

一张新图。点按列表中的图形会放到中间，用鼠标也可以拖到要放的位置。

## diagrams-diagrameditor--finding

按 Ctrl+F 可以查找任何一页上的文字。角落里的全图显示页面的哪一部分正在显示。

## diagrams-diagrameditor--containers

容器中可以放置图形：把图形拖入或拖出，移动容器时其中的图形也会一起移动，点按标题上的标记可以折叠容器。

## diagrams-diagrameditor--own-shapes

“我的图形”可以保存常用的内容：选中后点按加号按钮，就可以放到任何一页上。

## diagrams-diagrameditor--sequence-diagram

“查找图形”会在所有类别的图形中查找。连接到生命线的消息会固定在松开时的高度。

## diagrams-diagrameditor--around-shapes

新画的线会绕过中间的图形；把图形移到线经过的位置时，线会改走另一条路。

## diagrams-diagrameditor--from-text

Mermaid 或 SQL 的文本会变成可以编辑的图形和线，用“文件”菜单中的“从文本生成图”粘贴文本。

## diagrams-diagrameditor--tables

第一次点按选中表格，第二次选中单元格。按 Tab 会接着写下一个单元格，在最后一个单元格则会添加一行。

## diagrams-diagrameditor--templates

“文件”菜单的“从模板创建”中有可以作为起点的图。`templates` 中的应用自带模板排在最前面。

## diagrams-diagrameditor--links-and-data

文字中的名称会用数据填充。使用 `readOnly` 时，点击图形会打开它的链接。

## diagrams-diagrameditor--formulas

文字中的公式由 MathJax 绘制。首次打开含有公式的页面时才会加载 MathJax。写法与 draw.io 相同。

## diagrams-diagrameditor--style-rules

页面的规则会根据数据改变图形和线条的颜色。在这个例子中，停止的服务显示为红色，其他服务按负载着色。

## diagrams-diagrameditor--office-network

办公室的设备以及连接它们的线缆。图形列表的“网络”中还有更多设备。

## diagrams-diagrameditor--bpmn-process

用 BPMN 绘制的业务流程。在右侧面板中可以更改所选事件、任务或网关的标记。

## diagrams-diagrameditor--hand-drawn-and-flow

像手绘一样的图形，以及用移动的虚线、圆点或圆环表示流向的线。可以用按钮停止移动。

## diagrams-diagrameditor--dark-paper

深色主题下纸张也会变暗，每种颜色都会换成与纸张对比度和原来相近的颜色。`paper="white"` 则保持白纸。

## diagrams-diagrameditor--read-only

加上 `readOnly` 后，图可以移动、缩放和下载，但不能修改。

## components-imagecrop

把图片放在框的后面，选择要保留的部分。

- `useImageCrop` 在浏览器中读取文件，并先把大照片缩小。`ImageCrop` 显示它，`controls.toBlob()` 把框内的部分作为新文件返回
- 用一根手指或鼠标移动图片，用两根手指或滚轮放大，用两根手指旋转。按钮和滑块也能完成全部操作，供使用键盘和不拖动的人使用
- 新文件只包含像素：照片携带的拍摄地点和时间不会写入
- 设置个人或团队的图片时，`AvatarUpload` 包含了全部步骤

## components-imagecrop--round

`round` 显示 `Avatar` 会显示的圆形范围。写出的文件仍是方形。

## components-imagecrop--ratios

传入 `ratios` 后，用户可以选择框的形状。

## components-imagecrop--save

`controls.toBlob()` 返回框内的部分：宽度按要求，格式取列表中浏览器能写出的第一个。

## components-imagecrop--file

用自己的文件试一试。文件不会离开浏览器。

## components-imagecrop--failed

文件不是图片，或者是浏览器打不开的格式时，会在框内说明。从地址读取的图片可以重试。

## components-avatarupload

设置个人或团队的图片。

- 选择文件、把文件拖到图片上、粘贴，或者拍一张照片。然后在框内移动、缩放、旋转并保存
- `onSave` 以 `Blob` 接收新图片：按要求的尺寸和格式生成的小图片，不含照片携带的拍摄地点和时间。应用把它发送到保存图片的地方。所选的原始文件不会离开浏览器
- `onSave` 的 Promise 结束之前，按钮显示等待状态。被拒绝时会告知用户，并且可以再按一次
- 在服务器上也要检查：到达服务器的可能是客户端发送的任何内容

## components-avatarupload--empty

没有图片时显示名字的首字母，也没有可删除的内容。

## components-avatarupload--square

`square` 用于团队、项目或公司。圆角保持不变。

## components-avatarupload--camera

`camera` 会增加一个拍照按钮，仅在有相机的设备上出现。

## components-avatarupload--save-fails

这里第一次保存会失败。对话框保持打开，图片保持调整后的样子，按 `Save` 可以重试。

## components-avatarupload--refused

文件太大或不是图片时，会在按钮旁边说明。

## examples-account-settings

账号和团队的设置页面，全部由组件搭成。复制 `stories/settings/` 中的文件，把应用的请求写在 `later` 的位置即可。宽窗口中页面列表位于侧边，手机上则从页面列表开始。立即生效的设置和需要按钮保存的设置分别放在不同的页面。

## examples-account-settings--profile

需要按钮保存的页面。修改姓名后会出现提示条。

## examples-account-settings--appearance

立即生效的页面。没有保存按钮，也没有提示条。

## examples-account-settings--page-list

手机上最先显示的页面。在宽窗口中，这个列表位于侧边。

## examples-account-settings--saving

保存期间无法进行任何更改，按钮显示为等待状态。

## examples-account-settings--save-failed

提示条会说明原因。已输入的内容会保留。

## examples-account-settings--leave-unsaved

有未保存的更改时前往其他页面，会先进行确认。

## examples-account-settings--delete-account

无法撤销的操作：必须输入邮箱地址才能继续。

## examples-account-settings--new-api-key

密钥只显示一次：勾选之后才能关闭。

## components-settingrow

一项设置占一行：写明是什么设置、会改变什么，并在行尾放置控件。

- 连续排列的行之间会有分隔线。请直接放入 `Card`
- 需要标签的控件用函数绘制：标题成为控件的标签，说明也会一并朗读
- 空间较窄时，控件会自动移到文字下方。加上 `below` 则始终放在下方
- 像 `Switch` 这样立即生效的设置，和需要按钮保存的字段，不要放在同一页面。后者要配上 `UnsavedBar`

## components-settingrow--rows

开关、列表、按钮和仅用于显示的值。

## components-settingrow--below

加上 `below` 后，控件位于文字下方并占满整个宽度。

## components-settingrow--unsaved

`UnsavedBar`：有更改时出现，并提交它所在的表单。保存的值与字段的值恢复一致后消失。焦点会回到原来的位置。

## components-settingrow--save-failed

传入 `error` 后，提示条会显示未能保存的原因，代替原来的文字。已输入的内容会保留。

## components-fontviewer

用来查看字体的内容：以多种字号显示可以改写的文字，列出全部字符，并显示字体自带的信息，例如许可证。

- 接受 TrueType、OpenType、WOFF 和 WOFF2，可以是地址或字节
- 可变字体的每个轴有一个滑块，还有已命名样式的列表
- 字体中没有的字符会列在文字下方，这些字符由其他字体绘制
- 字体只在查看器里使用，不影响页面的其他部分
- Chrome 不向页面提供 WOFF2 的解压。不传入 `unpack` 时，在 Chrome 中只显示示例

## components-fontviewer--default

可变字体：字重从 400 到 700。

## components-fontviewer--characters

字体能绘制的全部字符，按文字种类列出。按下一个字符会放大显示它和它的编码。

## components-fontviewer--details

字体自带的信息：由谁制作，允许怎样使用。

## components-fontviewer--with-comments

传入 `comments` 后，可以对整个字体和其中的每个字符发表评论：选择一个字符，再按它下方的“评论”。在示例和详细信息中，列表中的加号用于评论整个字体。评论由应用保存。新字体中不再有的字符，其评论仍留在列表中，并会加以说明。

## components-fontviewer--failure

不论名称如何，内容都不是字体的文件。

## code-codeviewer

按语言上色显示代码。

- 它来自 `@soroe/ui` 之外的独立包 `@soroe/code`。语言在该语言的文本第一次出现时获取，在那之前文本为单色
- 语言由 `name` 的扩展名或 `language` 决定
- 在页面中，它的高度与代码相同。用 `className` 指定高度，或用 `fill` 填满有高度的框，内容就会在内部滚动
- 行号不会随代码一起复制

## code-codeviewer--marked-lines

标出要讨论的行。传入 `line` 还会滚动到那一行。

## code-codeviewer--with-comments

行上的评论。选择一段代码，或先按列表中的加号再按某一行。

## code-codeviewer--from-the-middle

文件中间的一段。

## code-codeviewer--long-file

50,000 行。只有接近可见区域的行才会逐行绘制。

## code-codeviewer--in-markdown

在助手的回答中：`Markdown` 把代码块交给它。

## code-codeviewer--in-a-preview

`codeFiles` 在 `FilePreview` 中打开代码和纯文本文件。

## code-diffviewer

按语言上色，显示两段文本之间的更改。

- 传入两段文本，或把 `git diff` 的输出传给 `patch`
- 用户选择单列或双列。没有足够宽度时保持单列
- 没有更改的行会折叠。补丁中没有这些行，因此会说明每一段从第几行开始
- 行内更改的词会标出，除非整行已变成不同的内容
- 符号和行号不会被复制；左右并排时只复制开始选择的那一侧。屏幕阅读器会在这些行之前读出“添加”和“删除”

## code-diffviewer--a-patch

`git diff` 的输出，其中有更改的文件、新文件、移动的文件、删除的文件和一张图片。

## code-diffviewer--with-comments

像审阅时那样，在更改的行上评论。每条评论都针对更改前或更改后的文本。

## components-csvviewer

像电子表格一样显示 CSV 或 TSV 文件。文件只会被读取。

- 点击列标题按该列排序，再次点击则反转顺序。数字列按大小排序。行首的编号仍是文件中的编号
- 搜索后保留包含所有词语的行
- 用方向键在单元格之间移动，按住 Shift 可选择多个。按 Ctrl+C 复制后可粘贴到电子表格。单元格的全部内容显示在下方
- 分隔符根据开头几行判断。文件没有标题时，请传入 `header={false}`
- 只绘制可见的部分，因此几十万行也没有问题

## components-csvviewer--many-rows

50,000 行。

## components-csvviewer--without-titles

第一行也是数据：各列的名称与电子表格相同。

## components-csvviewer--with-comments

传入 `comments` 后，可以对单元格和标题发表评论：选择单元格，再按表格下方的“评论”。评论由应用保存。换成较新的文件时，会连同所在的行重新查找；单元格已不存在的评论仍留在列表中，并会加以说明。

## components-jsonviewer

把 JSON 显示为可以展开和收起的树。

- 按文件中的写法显示：长数字的所有位数、键的顺序，以及出现两次的键
- 搜索会查找键和值。按 Enter 转到下一个，按 Shift+Enter 返回
- 所选值的全部内容及其路径（`$.items[0].price`）显示在下方，两者都可以复制
- 如果文本不是 JSON，会指出出错的行和列
- 超过 100 个值的列表会分组，因此大文件也没有问题

## components-jsonviewer--many-values

一个列表中有 20,000 个值。

## components-jsonviewer--lines

每行一个值，许多日志都是这样写的（JSON Lines）。

## components-jsonviewer--mistake

不是 JSON：会指出位置。

## components-jsonviewer--with-comments

传入 `comments` 后，可以对值发表评论：选择一个值，再按树下方的“评论”。换成较新的文件时，会在相同的键下，按相邻的内容重新查找。

## components-sheetview

单独的 `CsvViewer` 表格，用于来自其他地方的行：电子表格、数据库。

- `rows` 是文本，或者行数加上一个返回单元格文本的函数
- `frozen` 的行和列始终可见，`merges` 是合并的单元格，高度或宽度为 0 会隐藏行或列
- `cell` 绘制单元格的内容，`cellStyle` 决定颜色和边框。内容不变时请保持函数不变
- 单元格只能查看。要编辑请用 `DataGrid`，较短的列表请用 `DataTable`

## components-sheetview--as-on-paper

合并的单元格、自己的颜色，以及高度不同的行。在深色主题中表格仍保持浅色。

## components-tiltcard

可以放任何内容、用手转动的卡片。

- 拖动时它跟着手指，松开后像弹簧一样回去。快速一划或按一下就会翻面
- 鼠标移到上面时会稍微倾斜，光也会移动。用 `finish` 选择材质
- 下方的按钮不用拖动也能翻面。对设置了减少动态效果的人，会立即显示另一面
- 手指上下移动时，页面照常滚动

## components-tiltcard--finishes

动起来就能看出材质的不同。

## components-tiltcard--one-side

没有背面的卡片：会倾斜并弹回，但不会翻面。

## components-tiltcard--appears

用于刚添加的卡片：转着进入。

## components-paymentcard

信用卡或借记卡：可以是已保存的，也可以是正在输入的。

- 只用于显示，不保存也不发送卡号
- 已保存的卡片请传 `last4`：应用不应知道更多
- 用 `side` 可以从外部翻面，例如输入安全码时
- Visa 等标志归各卡组织所有。请把允许使用的标志放进 `logo`

## components-paymentcard--while-typing

输入的内容会出现在卡片上。输入背面的安全码时，卡片会翻面。

## components-membercard

会员卡、学生证或员工证。

- 供扫描的内容用 `code` 放在背面：深色主题下也是白底，光不会从上面经过
- `code` 可以传入 `QrCode` 或 `Barcode`，也可以是自己的图片
- 加上 `appears` 会转着进入，适合刚入会时

## components-ticket

活动、列车或航班的票券，下方的票根在入口处撕下。

- 代码在深色主题下也是白底，光不会从上面经过，所以拿在手里倾斜时扫描器也能读取
- 加上 `used`，票根会被撕下并盖上印章
- 背面有内容时可以翻面，没有时只会倾斜

## examples-card-wallet

卡包：按一张，它就会出来，可以像拿在手里一样转动。由 `PaymentCard`、`MemberCard` 和 `Ticket` 组成：在卡包里用 `still`，取出后用 `appears`。

## components-linkcard

展示链接以及目标页面对自身的介绍，用于人们粘贴链接的地方：消息、笔记、评论。

- 由应用在服务器上请求目标页面，再把读到的内容交给组件。组件本身不发出查询
- 按下卡片的任何位置都会打开链接，标题就是链接。没有提供信息的页面显示其地址
- 始终显示主机名，因为页面可以随意自称
- 不是网页地址的内容（例如脚本）无法打开
- `ShareTags` 是另一端：您自己的页面链接被粘贴到别处时展示的内容

## components-linkcard--default

文字旁边是一张方形图片。

## components-linkcard--in-a-message

放在含有链接的消息下面。发送之前，可以用按钮移除卡片。

## components-linkcard--large

图片在文字上方，比例与多数网站准备的图片一致。

## components-linkcard--little-known

许多页面没有图片，或者什么信息都没有。无法加载的图片不会留下空位。

## components-linkcard--loading

服务器正在查询时。地址从一开始就显示。

## components-shareimage

其他网站随您的页面链接一起展示的图片，大小为 1200 × 630 像素。这里缩小显示。

- 生成 PNG 的方法：在服务器上使用 `next/og` 或 satori，或者在构建时用浏览器截图。指南中有各自的示例
- 文字会自行选择大小，过长的部分会被截断
- 图片会出现在其他网站上，因此使用 `theme` 和 `accent`，而不是页面的主题
- `ShareTags` 把图片地址、标题和说明写入页面的 `<head>`

## components-shareimage--dark

`theme` 和您自己的 `accent`。

## components-shareimage--long-title

较长的文字会缩小，仍放不下时截断。网站名称的位置不变。

## components-shareimage--tags

`ShareTags` 写入 `<head>` 的内容，以及用于 GitHub 的 Markdown 卡片。在 GitHub 上，链接只是一行文字。

## components-shareimage--with-picture

照片，或页面本身的画面。

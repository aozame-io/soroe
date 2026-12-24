# 组件（Components）

按照你想做的事查找，然后打开页面查看示例和属性。在网站上，每个页面还有根据源代码生成的属性表。

## 执行操作 {#do-something}

- `Button`、`ButtonLink`、`ButtonGroup`、`IconButton`、`ToggleButton`、`CopyButton`、`useCopy`：[按钮](./buttons.md)
- `Menu`，打开操作列表的按钮：[菜单、对话框和弹出框](./overlays.md#a-list-of-actions)
- `CommandPalette`，按名称查找所有操作：[菜单、对话框和弹出框](./overlays.md#all-actions-by-name)
- `Tool`、`ToolButton`、`ToolMenu`、`ToolSelect`、`ToolSeparator`：[工具栏](./toolbars.md)

## 输入 {#type-something}

- `TextField`、`TextArea`、`NumberField`、`SearchField`、`PasswordField`、`CodeField`、`InlineEdit`：[文本和数字](./text-fields.md)
- `FileField`、`DropZone`、`UploadList`：[文本和数字](./text-fields.md#files)
- `DateField`、`TimeField`、`TimeSelect`、`MonthSelect`、`DatePicker`、`DateRangePicker`、`Calendar`、`RangeCalendar`：[日期和时间](./dates.md)
- `FormField`、`Fieldset`、标签、提示和错误：[表单](../forms.md)
- `Chat`、`ChatMessages`、`ChatMessage`、`ChatInput`、`ChatAttachment`、`ChatSuggestions`：[聊天](./chat.md)
- `ChatReasoning`、`ChatTool`、`ChatSources`、`ChatBranch`、`ChatFeedback`、`ChatEdit`：[与助手对话](./assistant.md)
- `ConversationList`、`ChatReactions`、`ReactionButton`、`ChatQuote`、`ChatReplies`、`ChatReceipt`、`ChatTyping`、`ChatDivider`、`ChatEvent`、`ChatText`、`ChatMentions`：[消息往来](./messaging.md)
- `EmojiPicker`、`EmojiButton`、`insertAtCaret`：[表情符号选择器](./emoji.md)
- `IconPicker`、`IconPickerButton`、`PickedIcon`：[图标选择器](./icon-picker.md)
- `Recorder`、`Waveform`、`useRecorder`：[录音](./recorder.md)
- `VoiceCall`、`VoiceOrb`、`useMicrophone`、`useVoiceLevel`：[语音对话](./voice.md)
- `LocationButton`、`useCurrentLocation`：[当前位置](./location.md)
- `PhotoCamera`、`CodeScanner`、`useCamera`、`readCodes`：[相机](./camera.md)

## 选择 {#choose-something}

该用哪一个，请看[选择](./choosing.md)。

- `Choice`、`Choices`、`ChoiceCard`、`Switch`、`SegmentedControl`：选项不多，全部可见
- `Select`、`RichSelect`、`ListBox`、`ComboBox`、`MultiSelect`、`TreeSelect`：从列表或树中选择
- `Slider`、`RangeSlider`、`Rating`：选择一个值
- `ColorPicker`，以及 `ColorGroup` 和 `ColorWheel`、`ColorPlane`、`ColorDisc`、`ColorTriangle`、`ColorSlider`、`ColorSwatches`、`ColorInput`、`ColorSample`、`ColorEyeDropper`、`ColorPopover`：[颜色](./colors.md)

## 告知用户 {#tell-the-user-something}

- `Notice`、`Toasts`、`useToast`、`Toast`、`NoticeArea`、`ErrorBox`、`Empty`：[反馈](./feedback.md)
- `Progress`、`ProgressCircle`、`Spinner`、`Skeleton`、`Meter`：[反馈](./feedback.md#waiting)
- `PageProgress`：[反馈](./feedback.md#between-pages)
- `DownloadList`、`DownloadStatus`、`useDownloads`、`readFile`、`saveFile`：[反馈](./feedback.md#downloads)
- `ErrorPage`、`ErrorArt`：[反馈](./feedback.md#a-page-that-cannot-be-shown)
- `Loading`、`LoadError`：[反馈](./feedback.md#loading-and-failing-inside-a-component)
- `InstallSteps`：[可安装的网页应用](../installable.md#offer-to-install)
- `Guide`、`GuideEditor`、`GuideTips`：[屏幕上的引导](./guides.md)
- `BusyArea`：[反馈](./feedback.md#a-form-that-is-being-saved)
- `Badge`、`Dot`、`Tooltip`：[反馈](./feedback.md#a-state-in-a-word)和[菜单、对话框和弹出框](./overlays.md#a-few-words-more)

## 在页面上方打开 {#open-something-over-the-page}

- `Dialog`、`ConfirmDialog`、`Drawer`、`Popover`、`HoverCard`、`ContextMenu`：[菜单、对话框和弹出框](./overlays.md)

## 前往别处 {#go-somewhere}

- `Link`、`NavList`、`Breadcrumbs`、`Pagination`、`Steps`、`SkipLink`：[导航](./navigation.md)
- `Tabs`、`Disclosure`、`Accordion`：[导航](./navigation.md#views-of-one-page)

## 显示数据 {#show-data}

- `Table`、`DataTable`、`DataGrid`、`DataList`、`Tree`、`VirtualList`、`SortableList`、`Board`、`Tags`、`Stat`、`Timeline`、`EventTimeline`：[数据](./data.md)
- `FileBrowser`、`FilePreview`、`FileContent`、`FileThumbnail`、`SelectionBar`：[文件](./files.md)
- `FontViewer`：[字体](./fonts.md)
- `CsvViewer`、`JsonViewer`、`SheetView`：[CSV 和 JSON 查看器](./viewers.md)
- `CommentArea`、`CommentPin`、`CommentToggle`、`CommentOffer`、`useComments`、`quoteAt`、`findQuote`：[对文件的评论](./comments.md)
- `Schedule`：[日期和时间](./dates.md#a-schedule)
- `DragArea`、`DragHandle`：[拖放](./drag-and-drop.md)
- `DrawArea`、`drawingSvg`：[在照片和页面上绘制](./drawing.md)
- `PageTools`：[检查页面的工具](./page-tools.md)
- `PictureButton`：[将页面的一部分保存为图片](./picture-button.md)
- `Dashboard`：[仪表盘](./dashboards.md)
- `TiltCard`、`PaymentCard`、`MemberCard`、`Ticket`：[卡片和票券](./cards.md)
- `Avatar`、`AvatarGroup`、`Code`、`CodeBlock`、`Kbd`、`Highlight`、`RelativeTime`：[数据](./data.md#people-code-and-keys)
- `AvatarUpload`、`ImageCrop`、`useImageCrop`：[裁剪和头像](./cropping.md)
- `Image`、`Gallery`、`Carousel`、`Video`、`MiniWindowHost`：[图片和视频](./media.md)
- `QrCode`、`Barcode`、`qrCodeSvg`、`barcodeSvg`、`codeImage`、`qrCodeError`、`barcodeError`：[二维码和条形码](./codes.md)
- `Keyboard`：[屏幕键盘](./keyboard.md)

## 组织页面 {#arrange-the-page}

- `AppLayout`、`Splitter`、`Stack`、`Grid`、`Card`、`AspectRatio`、`Heading`、`Separator`、`Muted`、`VisuallyHidden`：[布局](./layout.md)
- `Frame`、`useFrameLink`、`connectParent`：[内嵌框架](./frames.md)
- `DeviceFrame`、`devices`：[设备边框](./devices.md)
- `CodeRunner`、`runCode`：[运行代码](./code-runner.md)
- `LinkCard`、`ShareTags`、`ShareImage`、`shareTags`、`shareTagsHtml`、`shareMarkdown`：[链接预览](./links.md)
- `SettingRow`、`UnsavedBar`：[设置页面](../screens/settings.md#a-row-for-each-setting)

## 播放 {#play-something}

- `useMedia`、`MediaSeek`、`MediaVolume`、`formatTime`：[播放](./playback.md)
- `usePlayer`、`PlayerBar`、`NowPlaying`、`TrackList`、`Lyrics`、`AlbumCard`、`Cover`、`useCoverBackdrop`、`parseLyrics`：[音乐](./music.md)

## 计时 {#keep-the-time}

- `Clock`、`Countdown`、`Stopwatch`、`Timer`、`useStopwatch`、`useTimer`、`formatElapsed`：[时钟与计时器](./time.md)

## 计算一个数 {#work-out-a-number}

- `Calculator`：[计算器](./calculator.md)

## 用于游戏 {#play-a-game}

- `Dice`、`rollDice`、`parseDice`：[骰子](./dice.md)

<!-- translated from: a49b5f8aa2c5 -->

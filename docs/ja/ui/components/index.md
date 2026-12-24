# 部品の一覧（Components）

したいことから探して、ページを開いてください。各ページに見本があり、サイトではソースから作った props の表も出ます。

## 何かをする {#do-something}

- `Button`、`ButtonLink`、`ButtonGroup`、`IconButton`、`ToggleButton`、`CopyButton`、`useCopy`: [ボタン](./buttons.md)
- `Menu`（操作の一覧が開くボタン）: [メニュー、ダイアログ、ポップオーバー](./overlays.md#a-list-of-actions)
- `CommandPalette`（すべての操作を名前で探す）: [メニュー、ダイアログ、ポップオーバー](./overlays.md#all-actions-by-name)
- `Tool`、`ToolButton`、`ToolMenu`、`ToolSelect`、`ToolSeparator`: [ツールバー](./toolbars.md)

## 入力する {#type-something}

- `TextField`、`TextArea`、`NumberField`、`SearchField`、`PasswordField`、`CodeField`、`InlineEdit`: [文字と数](./text-fields.md)
- `FileField`、`DropZone`、`UploadList`: [文字と数](./text-fields.md#files)
- `DateField`、`TimeField`、`TimeSelect`、`MonthSelect`、`DatePicker`、`DateRangePicker`、`Calendar`、`RangeCalendar`: [日付と時刻](./dates.md)
- `FormField`、`Fieldset`、ラベル、説明、エラー: [フォーム](../forms.md)
- `Chat`、`ChatMessages`、`ChatMessage`、`ChatInput`、`ChatAttachment`、`ChatSuggestions`: [チャット](./chat.md)
- `ChatReasoning`、`ChatTool`、`ChatSources`、`ChatBranch`、`ChatFeedback`、`ChatEdit`: [アシスタントとのチャット](./assistant.md)
- `ConversationList`、`ChatReactions`、`ReactionButton`、`ChatQuote`、`ChatReplies`、`ChatReceipt`、`ChatTyping`、`ChatDivider`、`ChatEvent`、`ChatText`、`ChatMentions`: [メッセージのやり取り](./messaging.md)
- `EmojiPicker`、`EmojiButton`、`insertAtCaret`: [絵文字ピッカー](./emoji.md)
- `IconPicker`、`IconPickerButton`、`PickedIcon`: [アイコンピッカー](./icon-picker.md)
- `Recorder`、`Waveform`、`useRecorder`: [録音](./recorder.md)
- `VoiceCall`、`VoiceOrb`、`useMicrophone`、`useVoiceLevel`: [声での会話](./voice.md)
- `LocationButton`、`useCurrentLocation`: [現在地](./location.md)
- `PhotoCamera`、`CodeScanner`、`useCamera`、`readCodes`: [カメラ](./camera.md)

## 選ぶ {#choose-something}

どれが合うかは、[選ぶ](./choosing.md)にまとめてあります。

- `Choice`、`Choices`、`ChoiceCard`、`Switch`、`SegmentedControl`: 少しのものを、全部見せて選ぶ
- `Select`、`RichSelect`、`ListBox`、`ComboBox`、`MultiSelect`、`TreeSelect`: 一覧やツリーから選ぶ
- `Slider`、`RangeSlider`、`Rating`: 値を選ぶ
- `ColorPicker`、`ColorGroup` と `ColorWheel`、`ColorPlane`、`ColorDisc`、`ColorTriangle`、`ColorSlider`、`ColorSwatches`、`ColorInput`、`ColorSample`、`ColorEyeDropper`、`ColorPopover`: [色](./colors.md)

## 知らせる {#tell-the-user-something}

- `Notice`、`Toasts`、`useToast`、`Toast`、`NoticeArea`、`ErrorBox`、`Empty`: [知らせる](./feedback.md)
- `Progress`、`ProgressCircle`、`Spinner`、`Skeleton`、`Meter`: [知らせる](./feedback.md#waiting)
- `PageProgress`: [知らせる](./feedback.md#between-pages)
- `DownloadList`、`DownloadStatus`、`useDownloads`、`readFile`、`saveFile`: [知らせる](./feedback.md#downloads)
- `ErrorPage`、`ErrorArt`: [知らせる](./feedback.md#a-page-that-cannot-be-shown)
- `Loading`、`LoadError`: [知らせる](./feedback.md#loading-and-failing-inside-a-component)
- `InstallSteps`: [インストールできる Web アプリ](../installable.md#offer-to-install)
- `Guide`、`GuideEditor`、`GuideTips`: [画面の上のガイド](./guides.md)
- `BusyArea`: [知らせる](./feedback.md#a-form-that-is-being-saved)
- `Badge`、`Dot`、`Tooltip`: [知らせる](./feedback.md#a-state-in-a-word)と
  [メニュー、ダイアログ、ポップオーバー](./overlays.md#a-few-words-more)

## ページの上に開く {#open-something-over-the-page}

- `Dialog`、`ConfirmDialog`、`Drawer`、`Popover`、`HoverCard`、`ContextMenu`: [メニュー、ダイアログ、ポップオーバー](./overlays.md)

## 移動する {#go-somewhere}

- `Link`、`NavList`、`Breadcrumbs`、`Pagination`、`Steps`、`SkipLink`: [ナビゲーション](./navigation.md)
- `Tabs`、`Disclosure`、`Accordion`: [ナビゲーション](./navigation.md#views-of-one-page)

## データを見せる {#show-data}

- `Table`、`DataTable`、`DataGrid`、`DataList`、`Tree`、`VirtualList`、`SortableList`、`Board`、`Tags`、`Stat`、`Timeline`、`EventTimeline`: [データ](./data.md)
- `FileBrowser`、`FilePreview`、`FileContent`、`FileThumbnail`、`SelectionBar`: [ファイル](./files.md)
- `FontViewer`: [フォント](./fonts.md)
- `CsvViewer`、`JsonViewer`、`SheetView`: [CSV と JSON のビューアー](./viewers.md)
- `CommentArea`、`CommentPin`、`CommentToggle`、`CommentOffer`、`useComments`、`quoteAt`、`findQuote`: [ファイルへのコメント](./comments.md)
- `Schedule`: [日付と時刻](./dates.md#a-schedule)
- `DragArea`、`DragHandle`: [ドラッグ&ドロップ](./drag-and-drop.md)
- `DrawArea`、`drawingSvg`: [写真やページへの書き込み](./drawing.md)
- `PageTools`: [ページを調べる道具](./page-tools.md)
- `PictureButton`: [画面の一部を画像で保存する](./picture-button.md)
- `Dashboard`: [ダッシュボード](./dashboards.md)
- `TiltCard`、`PaymentCard`、`MemberCard`、`Ticket`: [カードとチケット](./cards.md)
- `Avatar`、`AvatarGroup`、`Code`、`CodeBlock`、`Kbd`、`Highlight`、`RelativeTime`: [データ](./data.md#people-code-and-keys)
- `AvatarUpload`、`ImageCrop`、`useImageCrop`: [切り抜きとプロフィール画像](./cropping.md)
- `Image`、`Gallery`、`Carousel`、`Video`、`MiniWindowHost`: [画像と動画](./media.md)
- `QrCode`、`Barcode`、`qrCodeSvg`、`barcodeSvg`、`codeImage`、`qrCodeError`、`barcodeError`: [QR コードとバーコード](./codes.md)
- `Keyboard`: [画面内キーボード](./keyboard.md)

## ページを組み立てる {#arrange-the-page}

- `AppLayout`、`Splitter`、`Stack`、`Grid`、`Card`、`AspectRatio`、`Heading`、`Separator`、`Muted`、`VisuallyHidden`: [レイアウト](./layout.md)
- `Frame`、`useFrameLink`、`connectParent`: [フレーム](./frames.md)
- `DeviceFrame`、`devices`: [端末の枠](./devices.md)
- `CodeRunner`、`runCode`: [コードを実行する](./code-runner.md)
- `LinkCard`、`ShareTags`、`ShareImage`、`shareTags`、`shareTagsHtml`、`shareMarkdown`: [リンクのプレビュー](./links.md)
- `SettingRow`、`UnsavedBar`: [設定画面](../screens/settings.md#a-row-for-each-setting)

## 再生する {#play-something}

- `useMedia`、`MediaSeek`、`MediaVolume`、`formatTime`: [再生](./playback.md)
- `usePlayer`、`PlayerBar`、`NowPlaying`、`TrackList`、`Lyrics`、`AlbumCard`、`Cover`、`useCoverBackdrop`、`parseLyrics`: [音楽](./music.md)

## 時間を数える {#keep-the-time}

- `Clock`、`Countdown`、`Stopwatch`、`Timer`、`useStopwatch`、`useTimer`、`formatElapsed`: [時計とタイマー](./time.md)

## 数を計算する {#work-out-a-number}

- `Calculator`: [電卓](./calculator.md)

## ゲームで使う {#play-a-game}

- `Dice`、`rollDice`、`parseDice`: [ダイス](./dice.md)

<!-- translated from: a49b5f8aa2c5 -->

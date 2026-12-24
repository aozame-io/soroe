# Components

Look for what you want to do, and open the page for examples and props. On the website, each page
also has a table of the props, made from the source.

## Do something

- `Button`, `ButtonLink`, `ButtonGroup`, `IconButton`, `ToggleButton`, `CopyButton`, `useCopy`: [Buttons](./buttons.md)
- `Menu`, a button with a list of actions: [Menus, dialogs and popovers](./overlays.md#a-list-of-actions)
- `CommandPalette`, all actions by name: [Menus, dialogs and popovers](./overlays.md#all-actions-by-name)
- `Tool`, `ToolButton`, `ToolMenu`, `ToolSelect`, `ToolSeparator`: [Toolbars](./toolbars.md)

## Type something

- `TextField`, `TextArea`, `NumberField`, `SearchField`, `PasswordField`, `CodeField`, `InlineEdit`: [Text and numbers](./text-fields.md)
- `FileField`, `DropZone`, `UploadList`: [Text and numbers](./text-fields.md#files)
- `DateField`, `TimeField`, `TimeSelect`, `MonthSelect`, `DatePicker`, `DateRangePicker`, `Calendar`, `RangeCalendar`: [Dates and times](./dates.md)
- `FormField`, `Fieldset`, labels, hints and errors: [Forms](../forms.md)
- `Chat`, `ChatMessages`, `ChatMessage`, `ChatInput`, `ChatAttachment`, `ChatSuggestions`: [Chat](./chat.md)
- `ChatReasoning`, `ChatTool`, `ChatSources`, `ChatBranch`, `ChatFeedback`, `ChatEdit`:
  [Chat with an assistant](./assistant.md)
- `ConversationList`, `ChatReactions`, `ReactionButton`, `ChatQuote`, `ChatReplies`, `ChatReceipt`, `ChatTyping`, `ChatDivider`, `ChatEvent`, `ChatText`, `ChatMentions`: [Messaging](./messaging.md)
- `EmojiPicker`, `EmojiButton`, `insertAtCaret`: [Emoji picker](./emoji.md)
- `IconPicker`, `IconPickerButton`, `PickedIcon`: [Icon picker](./icon-picker.md)
- `Recorder`, `Waveform`, `useRecorder`: [Recorder](./recorder.md)
- `VoiceCall`, `VoiceOrb`, `useMicrophone`, `useVoiceLevel`: [Voice conversation](./voice.md)
- `LocationButton`, `useCurrentLocation`: [Location](./location.md)
- `PhotoCamera`, `CodeScanner`, `useCamera`, `readCodes`: [Camera](./camera.md)

## Choose something

[Choosing](./choosing.md) says which one fits.

- `Choice`, `Choices`, `ChoiceCard`, `Switch`, `SegmentedControl`: a few things, all in sight
- `Select`, `RichSelect`, `ListBox`, `ComboBox`, `MultiSelect`, `TreeSelect`: out of a list or a tree
- `Slider`, `RangeSlider`, `Rating`: a value
- `ColorPicker`, and `ColorGroup` with `ColorWheel`, `ColorPlane`, `ColorDisc`, `ColorTriangle`, `ColorSlider`, `ColorSwatches`, `ColorInput`, `ColorSample`, `ColorEyeDropper`, `ColorPopover`: [Colors](./colors.md)

## Tell the user something

- `Notice`, `Toasts`, `useToast`, `Toast`, `NoticeArea`, `ErrorBox`, `Empty`: [Feedback](./feedback.md)
- `Progress`, `ProgressCircle`, `Spinner`, `Skeleton`, `Meter`: [Feedback](./feedback.md#waiting)
- `PageProgress`: [Feedback](./feedback.md#between-pages)
- `DownloadList`, `DownloadStatus`, `useDownloads`, `readFile`, `saveFile`: [Feedback](./feedback.md#downloads)
- `ErrorPage`, `ErrorArt`: [Feedback](./feedback.md#a-page-that-cannot-be-shown)
- `Loading`, `LoadError`: [Feedback](./feedback.md#loading-and-failing-inside-a-component)
- `InstallSteps`: [Installable web apps](../installable.md#offer-to-install)
- `Guide`, `GuideEditor`, `GuideTips`: [Guides on the screen](./guides.md)
- `BusyArea`: [Feedback](./feedback.md#a-form-that-is-being-saved)
- `Badge`, `Dot`, `Tooltip`: [Feedback](./feedback.md#a-state-in-a-word) and
  [Menus, dialogs and popovers](./overlays.md#a-few-words-more)

## Open something over the page

- `Dialog`, `ConfirmDialog`, `Drawer`, `Popover`, `HoverCard`, `ContextMenu`: [Menus, dialogs and popovers](./overlays.md)

## Go somewhere

- `Link`, `NavList`, `Breadcrumbs`, `Pagination`, `Steps`, `SkipLink`: [Navigation](./navigation.md)
- `Tabs`, `Disclosure`, `Accordion`: [Navigation](./navigation.md#views-of-one-page)

## Show data

- `Table`, `DataTable`, `DataGrid`, `DataList`, `Tree`, `VirtualList`, `SortableList`, `Board`, `Tags`, `Stat`, `Timeline`, `EventTimeline`: [Data](./data.md)
- `FileBrowser`, `FilePreview`, `FileContent`, `FileThumbnail`, `SelectionBar`: [Files](./files.md)
- `FontViewer`: [Fonts](./fonts.md)
- `CsvViewer`, `JsonViewer`, `SheetView`: [Viewers for CSV and JSON](./viewers.md)
- `CommentArea`, `CommentPin`, `CommentToggle`, `CommentOffer`, `useComments`, `quoteAt`, `findQuote`: [Comments on files](./comments.md)
- `Schedule`: [Dates and times](./dates.md#a-schedule)
- `DragArea`, `DragHandle`: [Drag and drop](./drag-and-drop.md)
- `DrawArea`, `drawingSvg`: [Drawing on photos and pages](./drawing.md)
- `PageTools`: [Tools for looking at a page](./page-tools.md)
- `PictureButton`: [Save a part of the page as a picture](./picture-button.md)
- `Dashboard`: [Dashboards](./dashboards.md)
- `TiltCard`, `PaymentCard`, `MemberCard`, `Ticket`: [Cards and tickets](./cards.md)
- `Avatar`, `AvatarGroup`, `Code`, `CodeBlock`, `Kbd`, `Highlight`, `RelativeTime`: [Data](./data.md#people-code-and-keys)
- `AvatarUpload`, `ImageCrop`, `useImageCrop`: [Cropping and profile pictures](./cropping.md)
- `Image`, `Gallery`, `Carousel`, `Video`, `MiniWindowHost`: [Pictures and video](./media.md)
- `QrCode`, `Barcode`, `qrCodeSvg`, `barcodeSvg`, `codeImage`, `qrCodeError`, `barcodeError`: [QR codes and barcodes](./codes.md)
- `Keyboard`: [On-screen keyboard](./keyboard.md)

## Arrange the page

- `AppLayout`, `Splitter`, `Stack`, `Grid`, `Card`, `AspectRatio`, `Heading`, `Separator`, `Muted`, `VisuallyHidden`: [Layout](./layout.md)
- `Frame`, `useFrameLink`, `connectParent`: [Frames](./frames.md)
- `DeviceFrame`, `devices`: [Device frames](./devices.md)
- `CodeRunner`, `runCode`: [Running code](./code-runner.md)
- `LinkCard`, `ShareTags`, `ShareImage`, `shareTags`, `shareTagsHtml`, `shareMarkdown`: [Link previews](./links.md)
- `SettingRow`, `UnsavedBar`: [Settings](../screens/settings.md#a-row-for-each-setting)

## Play something

- `useMedia`, `MediaSeek`, `MediaVolume`, `formatTime`: [Playback](./playback.md)
- `usePlayer`, `PlayerBar`, `NowPlaying`, `TrackList`, `Lyrics`, `AlbumCard`, `Cover`, `useCoverBackdrop`, `parseLyrics`: [Music](./music.md)

## Keep the time

- `Clock`, `Countdown`, `Stopwatch`, `Timer`, `useStopwatch`, `useTimer`, `formatElapsed`: [Clocks and timers](./time.md)

## Work out a number

- `Calculator`: [Calculator](./calculator.md)

## Play a game

- `Dice`, `rollDice`, `parseDice`: [Dice](./dice.md)

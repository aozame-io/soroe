/**
 * 「部品の一覧」のページの中身。React Aria Components と Mantine の部品の一覧（2026-12-22 に見たもの）を並べ、
 * 両方にあるか、たいていの web アプリで要るものを選んだ。作ったら `have` に名前を書く（tests/componentList.test.ts が、
 * 本当に出しているかを見る）。
 */
export type Planned = {
  title: string;
  /** Soroe UI での名前。まだ無いものには書かない */
  have?: string;
  aria?: string;
  mantine?: string;
  /** 作るのがむずかしいもの（キー操作・日付の計算・多い行など） */
  hard?: true;
};

export const GROUPS: Record<string, Planned[]> = {
  '1. フォーム': [
    { title: 'ボタン', have: 'Button', aria: 'Button', mantine: 'Button' },
    { title: 'アイコンのボタン', have: 'IconButton', mantine: 'ActionIcon' },
    { title: '1 行の入力欄', have: 'TextField', aria: 'TextField', mantine: 'TextInput' },
    { title: '何行も書く入力欄', have: 'TextArea', aria: 'TextField', mantine: 'Textarea' },
    { title: '選ぶ欄（ブラウザーのもの）', have: 'Select', mantine: 'NativeSelect' },
    { title: 'ラベル・説明・エラー', have: 'FormField', aria: 'TextField', mantine: 'Input' },
    { title: 'チェックボックス・ラジオ', have: 'Choice', aria: 'Checkbox', mantine: 'Checkbox' },
    { title: 'その並び', have: 'Choices', aria: 'CheckboxGroup / RadioGroup', mantine: 'Radio' },
    { title: 'スイッチ', have: 'Switch', aria: 'Switch', mantine: 'Switch' },
    { title: '項目のまとまり', have: 'Fieldset', aria: 'Group', mantine: 'Fieldset' },
    { title: '数の入力欄', have: 'NumberField', aria: 'NumberField', mantine: 'NumberInput' },
    { title: '検索の入力欄', have: 'SearchField', aria: 'SearchField' },
    { title: 'パスワードの入力欄', have: 'PasswordField', mantine: 'PasswordInput' },
    { title: '確認コードの入力欄', have: 'CodeField', mantine: 'PinInput' },
    { title: 'スライダー', have: 'Slider', aria: 'Slider', mantine: 'Slider / RangeSlider' },
    { title: '押したままのボタン', have: 'ToggleButton', aria: 'ToggleButton', mantine: 'Toggle' },
    {
      title: '1 つ選ぶボタンの並び',
      have: 'SegmentedControl',
      aria: 'ToggleButtonGroup',
      mantine: 'SegmentedControl',
    },
    { title: 'ファイルを選ぶ', have: 'FileField', aria: 'FileTrigger', mantine: 'FileInput' },
  ],
  '2. 知らせる': [
    { title: 'お知らせ', have: 'Notice', mantine: 'Alert' },
    { title: '進み具合', have: 'Progress', aria: 'ProgressBar', mantine: 'Progress' },
    { title: '待っている印', have: 'Spinner', aria: 'ProgressBar', mantine: 'Loader' },
    { title: '空のとき', have: 'Empty', mantine: 'EmptyState' },
    { title: 'エラーの箱', have: 'ErrorBox' },
    { title: '短い印', have: 'Badge', mantine: 'Badge' },
    {
      title: '少しの間出るお知らせ',
      have: 'Toast',
      aria: 'Toast',
      mantine: 'Notifications system',
    },
    { title: 'どこからでも出すお知らせ', have: 'Toasts', mantine: 'Notifications system' },
    { title: '量のメーター', have: 'Meter', aria: 'Meter', mantine: 'Progress' },
    { title: '読み込み中の形', have: 'Skeleton', mantine: 'Skeleton' },
  ],
  '3. 行き先と段階': [
    { title: 'リンク', have: 'Link', aria: 'Link', mantine: 'Anchor' },
    { title: 'タブ', have: 'Tabs', aria: 'Tabs', mantine: 'Tabs' },
    { title: '開閉', have: 'Disclosure', aria: 'Disclosure', mantine: 'Spoiler / Collapse' },
    { title: '開閉の並び', have: 'Accordion', aria: 'DisclosureGroup', mantine: 'Accordion' },
    { title: 'パンくず', have: 'Breadcrumbs', aria: 'Breadcrumbs', mantine: 'Breadcrumbs' },
    { title: 'ページ送り', have: 'Pagination', mantine: 'Pagination' },
    { title: '段階の表示', have: 'Steps', aria: 'Wizard', mantine: 'Stepper' },
    { title: '行き先の並び', have: 'NavList', aria: 'NavigationTree', mantine: 'NavLink' },
    { title: '本文へ飛ぶリンク', have: 'SkipLink' },
  ],
  '4. 重ねて出す': [
    { title: 'ダイアログ', have: 'Dialog', aria: 'Modal', mantine: 'Modal' },
    { title: 'メニュー', have: 'Menu', aria: 'Menu', mantine: 'Menu' },
    { title: '言葉の補足', have: 'Tooltip', aria: 'Tooltip', mantine: 'Tooltip' },
    { title: 'ボタンの横の小さい面', have: 'Popover', aria: 'Popover', mantine: 'Popover' },
    { title: '端から出る面', have: 'Drawer', aria: 'Sheet', mantine: 'Drawer' },
    { title: '確認のダイアログ', have: 'ConfirmDialog', aria: 'Modal', mantine: 'Modals manager' },
  ],
  '5. 並べて見せる': [
    { title: 'アプリの枠', have: 'AppLayout', mantine: 'AppShell' },
    { title: '並べる', have: 'Stack', aria: 'Group', mantine: 'Stack / Group / Flex' },
    { title: 'カード', have: 'Card', mantine: 'Card / Paper' },
    { title: '見出し', have: 'Heading', mantine: 'Title' },
    { title: '表', have: 'Table', aria: 'Table', mantine: 'Table' },
    { title: 'キーの名前', have: 'Kbd', mantine: 'Kbd' },
    { title: 'ツールバー', have: 'Tool', aria: 'Toolbar', mantine: 'Toolbar' },
    { title: '格子', have: 'Grid', mantine: 'Grid / SimpleGrid' },
    { title: '区切り線', have: 'Separator', aria: 'Separator', mantine: 'Divider' },
    { title: '人の絵か頭文字', have: 'Avatar', mantine: 'Avatar' },
    { title: '外せるタグ', have: 'Tags', aria: 'TagGroup', mantine: 'Pill' },
    { title: '項目と値', have: 'DataList', mantine: 'DataList' },
    { title: 'コピーのボタン', have: 'CopyButton', mantine: 'CopyButton' },
    { title: 'コード', have: 'CodeBlock', mantine: 'Code' },
    {
      title: '目に見えない言葉',
      have: 'VisuallyHidden',
      aria: 'VisuallyHidden',
      mantine: 'VisuallyHidden',
    },
  ],
  '6. むずかしいもの': [
    { title: '選ぶ欄（絵や説明入り）', have: 'RichSelect', aria: 'Select', mantine: 'Select' },
    { title: '並びから選ぶ', have: 'ListBox', aria: 'ListBox', mantine: 'Combobox' },
    { title: '打って選ぶ', have: 'ComboBox', aria: 'ComboBox', mantine: 'Autocomplete / Select' },
    {
      title: 'いくつも選ぶ',
      have: 'MultiSelect',
      aria: 'TokenField',
      mantine: 'MultiSelect / TagsInput',
    },
    { title: 'コマンドの検索', have: 'CommandPalette', aria: 'Autocomplete', mantine: 'Spotlight' },
    { title: 'カレンダー', have: 'Calendar', aria: 'Calendar', mantine: 'Calendar' },
    { title: '日付の入力欄', have: 'DateField', aria: 'DateField', mantine: 'DateInput' },
    { title: '日付を選ぶ', have: 'DatePicker', aria: 'DatePicker', mantine: 'DatePickerInput' },
    {
      title: '期間を選ぶ',
      have: 'DateRangePicker',
      aria: 'DateRangePicker',
      mantine: 'DatePickerInput',
    },
    { title: '時刻の入力欄', have: 'TimeField', aria: 'TimeField', mantine: 'TimeInput' },
    { title: '並べ替え・選択のある表', have: 'DataTable', aria: 'Table', mantine: 'Table' },
    { title: '木', have: 'Tree', aria: 'Tree', mantine: 'Tree' },
    { title: 'ファイルを落とす場所', have: 'DropZone', aria: 'DropZone', mantine: 'Dropzone' },
    { title: 'つかんで並べ替える', have: 'SortableList', aria: 'Drag and Drop' },
    { title: 'とても長い並び', have: 'VirtualList', aria: 'Virtualizer' },
    { title: '色を選ぶ', have: 'ColorPicker', aria: 'ColorPicker', mantine: 'ColorPicker' },
  ],
};

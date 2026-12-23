/**
 * What the page "All components" shows: the components of React Aria Components and Mantine (as seen on
 * 2026-12-22), chosen because both have them or because most web apps need them. Once it is made, its name
 * goes in `have` (tests/componentList.test.ts looks whether it is really exported). The titles have
 * their translations in componentTitles.ts.
 */
export type Planned = {
  title: string;
  /** The name in Soroe UI. None while it is not there yet. */
  have?: string;
  aria?: string;
  mantine?: string;
  /** Hard to make: keys, dates, many rows. */
  hard?: true;
};

export const GROUPS: Record<string, Planned[]> = {
  '1. Forms': [
    { title: 'Button', have: 'Button', aria: 'Button', mantine: 'Button' },
    { title: 'Button with an icon', have: 'IconButton', mantine: 'ActionIcon' },
    { title: 'Field with one line', have: 'TextField', aria: 'TextField', mantine: 'TextInput' },
    { title: 'Field with many lines', have: 'TextArea', aria: 'TextField', mantine: 'Textarea' },
    { title: 'Text that turns into a field', have: 'InlineEdit' },
    { title: 'One out of a tree', have: 'TreeSelect' },
    { title: 'Time from a list', have: 'TimeSelect', mantine: 'TimePicker' },
    { title: 'Month of a year', have: 'MonthSelect', mantine: 'MonthPickerInput' },
    { title: "Select (the browser's)", have: 'Select', mantine: 'NativeSelect' },
    { title: 'Label, hint and error', have: 'FormField', aria: 'TextField', mantine: 'Input' },
    { title: 'Checkbox and radio', have: 'Choice', aria: 'Checkbox', mantine: 'Checkbox' },
    { title: 'Choice as a card', have: 'ChoiceCard', mantine: 'Checkbox.Card' },
    {
      title: 'A group of them',
      have: 'Choices',
      aria: 'CheckboxGroup / RadioGroup',
      mantine: 'Radio',
    },
    { title: 'Switch', have: 'Switch', aria: 'Switch', mantine: 'Switch' },
    { title: 'Group of fields', have: 'Fieldset', aria: 'Group', mantine: 'Fieldset' },
    { title: 'Number field', have: 'NumberField', aria: 'NumberField', mantine: 'NumberInput' },
    { title: 'Search field', have: 'SearchField', aria: 'SearchField' },
    { title: 'Password field', have: 'PasswordField', mantine: 'PasswordInput' },
    { title: 'Field for a code', have: 'CodeField', mantine: 'PinInput' },
    { title: 'Slider', have: 'Slider', aria: 'Slider', mantine: 'Slider / RangeSlider' },
    {
      title: 'Button that stays pressed',
      have: 'ToggleButton',
      aria: 'ToggleButton',
      mantine: 'Toggle',
    },
    {
      title: 'Buttons to choose one',
      have: 'SegmentedControl',
      aria: 'ToggleButtonGroup',
      mantine: 'SegmentedControl',
    },
    { title: 'File field', have: 'FileField', aria: 'FileTrigger', mantine: 'FileInput' },
    {
      title: 'Buttons joined together',
      have: 'ButtonGroup',
      aria: 'Group',
      mantine: 'Button.Group',
    },
    { title: 'Rating in stars', have: 'Rating', mantine: 'Rating' },
  ],
  '2. Telling': [
    { title: 'Notice', have: 'Notice', mantine: 'Alert' },
    { title: 'Progress', have: 'Progress', aria: 'ProgressBar', mantine: 'Progress' },
    { title: 'Sign of waiting', have: 'Spinner', aria: 'ProgressBar', mantine: 'Loader' },
    { title: 'Nothing here', have: 'Empty', mantine: 'EmptyState' },
    { title: 'Box for an error', have: 'ErrorBox' },
    { title: 'Badge', have: 'Badge', mantine: 'Badge' },
    {
      title: 'Notice that goes away',
      have: 'Toast',
      aria: 'Toast',
      mantine: 'Notifications system',
    },
    { title: 'Notices from anywhere', have: 'Toasts', mantine: 'Notifications system' },
    { title: 'Meter for an amount', have: 'Meter', aria: 'Meter', mantine: 'Progress' },
    { title: 'Shape while loading', have: 'Skeleton', mantine: 'Skeleton' },
    {
      title: 'Progress as a ring',
      have: 'ProgressCircle',
      aria: 'ProgressBar',
      mantine: 'RingProgress',
    },
  ],
  '3. Places and steps': [
    { title: 'Link', have: 'Link', aria: 'Link', mantine: 'Anchor' },
    { title: 'Tabs', have: 'Tabs', aria: 'Tabs', mantine: 'Tabs' },
    {
      title: 'Part that opens',
      have: 'Disclosure',
      aria: 'Disclosure',
      mantine: 'Spoiler / Collapse',
    },
    { title: 'Several of them', have: 'Accordion', aria: 'DisclosureGroup', mantine: 'Accordion' },
    { title: 'Breadcrumbs', have: 'Breadcrumbs', aria: 'Breadcrumbs', mantine: 'Breadcrumbs' },
    { title: 'Pagination', have: 'Pagination', mantine: 'Pagination' },
    { title: 'Steps', have: 'Steps', aria: 'Wizard', mantine: 'Stepper' },
    { title: 'List of places to go', have: 'NavList', aria: 'NavigationTree', mantine: 'NavLink' },
    { title: 'Link to the main content', have: 'SkipLink' },
  ],
  '4. On top of the page': [
    { title: 'Dialog', have: 'Dialog', aria: 'Modal', mantine: 'Modal' },
    { title: 'Menu', have: 'Menu', aria: 'Menu', mantine: 'Menu' },
    { title: 'Tooltip', have: 'Tooltip', aria: 'Tooltip', mantine: 'Tooltip' },
    { title: 'Card below a link', have: 'HoverCard', mantine: 'HoverCard' },
    { title: 'Menu on a right click', have: 'ContextMenu' },
    {
      title: 'Small surface beside a button',
      have: 'Popover',
      aria: 'Popover',
      mantine: 'Popover',
    },
    { title: 'Surface from the edge', have: 'Drawer', aria: 'Sheet', mantine: 'Drawer' },
    { title: 'Dialog to confirm', have: 'ConfirmDialog', aria: 'Modal', mantine: 'Modals manager' },
  ],
  '5. Showing things': [
    { title: 'Page around an app', have: 'AppLayout', mantine: 'AppShell' },
    { title: 'Two parts with a line to drag', have: 'Splitter' },
    { title: 'Arranging', have: 'Stack', aria: 'Group', mantine: 'Stack / Group / Flex' },
    { title: 'Card', have: 'Card', mantine: 'Card / Paper' },
    { title: 'Heading', have: 'Heading', mantine: 'Title' },
    { title: 'Table', have: 'Table', aria: 'Table', mantine: 'Table' },
    { title: 'Name of a key', have: 'Kbd', mantine: 'Kbd' },
    { title: 'Toolbar', have: 'Tool', aria: 'Toolbar', mantine: 'Toolbar' },
    { title: 'Grid', have: 'Grid', mantine: 'Grid / SimpleGrid' },
    { title: 'Separator', have: 'Separator', aria: 'Separator', mantine: 'Divider' },
    { title: 'Picture or initials of a person', have: 'Avatar', mantine: 'Avatar' },
    { title: 'Tags that can be removed', have: 'Tags', aria: 'TagGroup', mantine: 'Pill' },
    { title: 'Names and values', have: 'DataList', mantine: 'DataList' },
    { title: 'Button to copy', have: 'CopyButton', mantine: 'CopyButton' },
    { title: 'Code', have: 'CodeBlock', mantine: 'Code' },
    {
      title: 'Words for screen readers only',
      have: 'VisuallyHidden',
      aria: 'VisuallyHidden',
      mantine: 'VisuallyHidden',
    },
    { title: 'Several people', have: 'AvatarGroup', mantine: 'Avatar.Group' },
    { title: 'Number that matters', have: 'Stat', mantine: 'Stat' },
    { title: 'What happened, in order', have: 'Timeline', mantine: 'Timeline' },
    { title: 'Box that keeps its shape', have: 'AspectRatio', mantine: 'AspectRatio' },
    { title: 'Words that were searched for', have: 'Highlight', mantine: 'Highlight' },
    { title: 'How long ago', have: 'RelativeTime' },
  ],
  '6. The hard ones': [
    { title: 'Select with icons and text', have: 'RichSelect', aria: 'Select', mantine: 'Select' },
    { title: 'List to choose from', have: 'ListBox', aria: 'ListBox', mantine: 'Combobox' },
    {
      title: 'Type to choose',
      have: 'ComboBox',
      aria: 'ComboBox',
      mantine: 'Autocomplete / Select',
    },
    {
      title: 'Choose several',
      have: 'MultiSelect',
      aria: 'TokenField',
      mantine: 'MultiSelect / TagsInput',
    },
    {
      title: 'Search for commands',
      have: 'CommandPalette',
      aria: 'Autocomplete',
      mantine: 'Spotlight',
    },
    { title: 'Calendar', have: 'Calendar', aria: 'Calendar', mantine: 'Calendar' },
    { title: 'Date field', have: 'DateField', aria: 'DateField', mantine: 'DateInput' },
    { title: 'Date picker', have: 'DatePicker', aria: 'DatePicker', mantine: 'DatePickerInput' },
    {
      title: 'Period picker',
      have: 'DateRangePicker',
      aria: 'DateRangePicker',
      mantine: 'DatePickerInput',
    },
    { title: 'Time field', have: 'TimeField', aria: 'TimeField', mantine: 'TimeInput' },
    { title: 'Table to sort and select', have: 'DataTable', aria: 'Table', mantine: 'Table' },
    { title: 'Table to edit', have: 'DataGrid' },
    { title: 'Tree', have: 'Tree', aria: 'Tree', mantine: 'Tree' },
    { title: 'Place to drop files', have: 'DropZone', aria: 'DropZone', mantine: 'Dropzone' },
    { title: 'Drag to reorder', have: 'SortableList', aria: 'Drag and Drop' },
    { title: 'Cards in columns', have: 'Board' },
    { title: 'Schedule', have: 'Schedule' },
    { title: 'Very long list', have: 'VirtualList', aria: 'Virtualizer' },
    { title: 'Color picker', have: 'ColorPicker', aria: 'ColorPicker', mantine: 'ColorPicker' },
  ],
};

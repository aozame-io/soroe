/** @jsxImportSource #jsx */
/** The components of the library that TaskApp has no use for, with what they report. */
import { LinkIcon } from '@soroe/icons';

import {
  Accordion,
  Avatar,
  Breadcrumbs,
  CodeBlock,
  CodeField,
  ComboBox,
  CommandPalette,
  ConfirmDialog,
  CopyButton,
  DataList,
  DatePicker,
  DateField,
  DateRangePicker,
  Disclosure,
  Drawer,
  Fieldset,
  FileField,
  Grid,
  IconButton,
  ListBox,
  Meter,
  MultiSelect,
  NavList,
  NumberField,
  Pagination,
  PasswordField,
  Popover,
  RangeSlider,
  RichSelect,
  SearchField,
  SegmentedControl,
  Separator,
  Skeleton,
  SkipLink,
  Slider,
  Steps,
  Tags,
  TimeField,
  Toast,
  ToggleButton,
  Tooltip,
  VisuallyHidden,
  type DateRange,
  type ListItem,
} from '../../jsx/index';

type UseState = <T>(first: T) => [T, (next: T) => void];
const valueOf = (event: unknown) => (event as { target: HTMLInputElement }).target.value;

const FRUITS = ['Apple', 'Banana', 'Cherry'].map((title) => ({ id: title, title }));
const found = { items: FRUITS, countText: String, openLabel: 'Open the list' };

const calendar = {
  locale: 'en',
  today: '2026-12-22',
  previousLabel: 'Previous month',
  nextLabel: 'Next month',
  openLabel: 'Open the calendar',
};

export function createGallery(useState: UseState) {
  return function Gallery() {
    const [words, setWords] = useState('tabs');
    const [copies, setCopies] = useState('1');
    const [volume, setVolume] = useState(40);
    const [price, setPrice] = useState<[number, number]>([20, 60]);
    const [size, setSize] = useState('s');
    const [bold, setBold] = useState(false);
    const [page, setPage] = useState(2);
    const [tags, setTags] = useState(['new', 'docs']);
    const [toast, setToast] = useState(true);
    const [one, setOne] = useState<ListItem | undefined>(undefined);
    const [some, setSome] = useState<ListItem[]>([]);
    const [rich, setRich] = useState('Apple');
    const [listed, setListed] = useState<string[]>([]);
    const [day, setDay] = useState<string | undefined>('2026-12-31');
    const [time, setTime] = useState<string | undefined>('09:30');
    const [native, setNative] = useState<string | undefined>('2026-12-15');
    const [stay, setStay] = useState<DateRange>({ start: undefined, end: undefined });
    const names = [{ title: 'Home', href: '#home' }, { title: 'Docs' }];
    return (
      <section id="gallery">
        <SkipLink to="content">Skip</SkipLink>
        <SearchField
          aria-label="Search"
          clearLabel="Clear"
          value={words}
          onInput={(e: unknown) => setWords(valueOf(e))}
        />
        <PasswordField aria-label="Password" showLabel="Show password" />
        <CodeField aria-label="Code" />
        <NumberField
          aria-label="Copies"
          decreaseLabel="Less"
          increaseLabel="More copies"
          min={0}
          max={2}
          value={copies}
          onInput={(e: unknown) => setCopies(valueOf(e))}
        />
        <ComboBox aria-label="Fruit" {...found} value={one} onChange={setOne} />
        <MultiSelect
          aria-label="Fruits"
          {...found}
          chosenLabel="Chosen fruits"
          removeLabel={(title) => `Take away ${title}`}
          value={some}
          onChange={setSome}
        />
        <RichSelect
          placeholder="Choose"
          aria-label="Rich"
          items={FRUITS}
          value={rich}
          onChange={setRich}
        />
        <ListBox label="Listed" items={FRUITS} multiple selected={listed} onSelect={setListed} />
        <DatePicker aria-label="Day" {...calendar} value={day} onChange={setDay} />
        <DateRangePicker
          {...calendar}
          openLabel="Open the stay"
          endLabels={['From', 'To']}
          hints={['First day', 'Last day']}
          value={stay}
          onChange={setStay}
        />
        <TimeField aria-label="Time" locale="en-US" value={time} onChange={setTime} />
        <DateField aria-label="Native" value={native} onChange={setNative} />
        <CommandPalette
          id="palette"
          title="Commands"
          searchLabel="Find a command"
          countText={String}
          commands={[{ id: 'size', title: 'Large', onRun: () => setSize('l') }]}
        />
        <Fieldset legend="Files" hint="PNG">
          <FileField aria-label="Pictures" />
        </Fieldset>
        <Slider aria-label="Volume" value={volume} onChange={setVolume} />
        <RangeSlider label="Price" endLabels={['From', 'To']} value={price} onChange={setPrice} />
        <SegmentedControl
          label="Size"
          items={[
            { id: 's', title: 'S' },
            { id: 'm', title: 'M' },
          ]}
          selected={size}
          onSelect={setSize}
        />
        <ToggleButton pressed={bold} onChange={setBold}>
          Bold
        </ToggleButton>
        <Meter label="Disk" value={3} max={4} text="3 of 4" tone="warning" />
        <Skeleton lines={2} />
        <Breadcrumbs label="Trail" items={names} />
        <NavList label="Pages" items={[{ title: 'Docs', href: '#docs', current: true }]} />
        <Steps
          label="Order"
          doneLabel="Done"
          current="b"
          items={['a', 'b'].map((id) => ({ id, title: id }))}
        />
        <Pagination
          label="Results"
          previousLabel="Previous"
          nextLabel="Next"
          page={page}
          count={9}
          href={(n) => `#page-${String(n)}`}
          onChange={setPage}
        />
        <Accordion>
          <Disclosure title="Why?" level={3} name="faq">
            So.
          </Disclosure>
        </Accordion>
        <Separator />
        <Tooltip text="Everyone sees it.">
          {(control) => <IconButton {...control} icon={<LinkIcon />} label="Share" />}
        </Tooltip>
        <Popover label="Size…" title="Size">
          In the popover
        </Popover>
        <Drawer id="drawer" title="Pages" closeLabel="Close the drawer">
          In the drawer
        </Drawer>
        <ConfirmDialog
          id="confirm"
          title="Delete it?"
          description="For good."
          cancelLabel="No"
          confirmLabel="Delete"
          onConfirm={() => setToast(false)}
        />
        <Tags
          label="Filters"
          items={tags.map((id) => ({ id, title: id }))}
          removeLabel={(title) => `Remove ${title}`}
          onRemove={(id) => setTags(tags.filter((tag) => tag !== id))}
        />
        <Grid column="s">
          <Avatar name="Ada Lovelace" size="l" />
          <DataList items={[{ name: 'Owner', value: 'Ada' }]} />
        </Grid>
        <CodeBlock label="Install">bun install</CodeBlock>
        <CopyButton text="x" label="Copy" copiedLabel="Copied" />
        <VisuallyHidden>Hidden</VisuallyHidden>
        {toast ? (
          <Toast tone="danger" closeLabel="Close the toast" onClose={() => setToast(false)}>
            It failed.
          </Toast>
        ) : null}
        <output>
          {JSON.stringify({ words, copies, volume, price, size, bold, page, tags, toast })}
        </output>
        <output id="chosen">
          {JSON.stringify([one?.id ?? null, some.map(({ id }) => id), rich, listed])}
        </output>
        <output id="days">
          {JSON.stringify([
            day ?? null,
            stay.start ?? null,
            stay.end ?? null,
            time ?? null,
            native ?? null,
          ])}
        </output>
      </section>
    );
  };
}

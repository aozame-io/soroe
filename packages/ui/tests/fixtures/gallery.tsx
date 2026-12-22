/** @jsxImportSource #jsx */
/** The components of the library that TaskApp has no use for, with what they report. */
import {
  Accordion,
  Avatar,
  Breadcrumbs,
  CodeBlock,
  CodeField,
  ConfirmDialog,
  CopyButton,
  DataList,
  Disclosure,
  Drawer,
  Fieldset,
  FileField,
  Grid,
  IconButton,
  Meter,
  NavList,
  NumberField,
  Pagination,
  PasswordField,
  Popover,
  RangeSlider,
  SearchField,
  SegmentedControl,
  Separator,
  Skeleton,
  SkipLink,
  Slider,
  Steps,
  Tags,
  Toast,
  ToggleButton,
  Tooltip,
  VisuallyHidden,
} from '../../jsx/index';

type UseState = <T>(first: T) => [T, (next: T) => void];
const valueOf = (event: unknown) => (event as { target: HTMLInputElement }).target.value;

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
          {(control) => <IconButton {...control} icon="link" label="Share" />}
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
      </section>
    );
  };
}

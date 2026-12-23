/** @jsxImportSource #jsx */
/** A small app with a pale accent: its layout, its toasts, its links, and forms that send what was chosen. */
import {
  AppLayout,
  Button,
  Choice,
  ColorPicker,
  ComboBox,
  ConfirmDialog,
  DataTable,
  DateRangePicker,
  FormField,
  ListBox,
  Menu,
  MenuItem,
  MultiSelect,
  NavList,
  Pagination,
  Progress,
  RichSelect,
  Slider,
  Stack,
  Switch,
  Toasts,
  UiProvider,
  useToast,
  type Column,
} from '../../jsx/index';

type UseState = <T>(first: T) => [T, (next: T) => void];
/** The three frameworks all take a function too, which the type of the page does not say. */
type Update = (change: (before: string[]) => string[]) => void;

const nothing = (): void => undefined;
const THINGS = ['Tea', 'Milk'].map((title) => ({ id: title.toLowerCase(), title }));
const [TEA] = THINGS;
const TOKENS = { accent: '#fff3a0' };
type Row = { id: string };
const ROWS: Row[] = [{ id: 'first' }, { id: 'last' }];
const COLUMNS: Column<Row>[] = [
  { id: 'id', title: 'Id', cell: ({ id }) => id },
  { id: 'words', title: 'Words', nowrap: true, cell: () => 'Some words that stay on one line' },
  {
    id: 'more',
    title: 'More',
    end: true,
    cell: ({ id }) => (
      <Menu label={`Actions for ${id}`} align="end">
        <MenuItem title="Copy" onClick={nothing} />
        <MenuItem title="Remove…" opens="app-remove" />
      </Menu>
    ),
  },
];

function Greet({ onUndo }: { onUndo: () => void }) {
  const toast = useToast();
  return (
    <Stack row>
      <Button onClick={() => toast('Archived', { action: { label: 'Undo', onPress: onUndo } })}>
        Archive
      </Button>
      <Button onClick={() => toast('Gone soon', { tone: 'success', seconds: 0.2 })}>Greet</Button>
    </Stack>
  );
}

const valuesOf = (form: unknown): string[][] =>
  form instanceof HTMLFormElement
    ? [...new FormData(form)].map(([name, value]) => [
        name,
        typeof value === 'string' ? value : value.name,
      ])
    : [];

export function createAppGallery(useState: UseState) {
  return function AppGallery() {
    const [went, setWent] = useState<string[]>([]);
    const [sent, setSent] = useState<string[][]>([]);
    const [busy, setBusy] = useState(false);
    const [undone, setUndone] = useState(0);
    return (
      <section id="app">
        <UiProvider
          tokens={TOKENS}
          navigate={(href) => (setWent as unknown as Update)((before) => [...before, href])}
        >
          <Toasts>
            <AppLayout
              title="Shop"
              nav={
                <NavList
                  label="App"
                  items={[
                    { title: 'Orders', href: '/orders', current: true },
                    { title: 'Below', href: '#below' },
                  ]}
                />
              }
            >
              <Stack>
                <Greet onUndo={() => setUndone(undone + 1)} />
                <Pagination label="App pages" page={1} count={3} href="/orders?page={page}" />
                <DataTable label="Rows" columns={COLUMNS} rows={ROWS} />
                <ConfirmDialog
                  id="app-remove"
                  title="Remove it?"
                  description="For good."
                  confirmLabel="Remove"
                  action="/remove"
                >
                  <input type="hidden" name="id" value="last" />
                </ConfirmDialog>
                <Switch checked onChange={nothing}>
                  Pale switch
                </Switch>
                <Progress label="Pale progress" value={1} max={2} />
                <form
                  id="app-form"
                  onSubmit={(e: { preventDefault: () => void; currentTarget: unknown }) => {
                    e.preventDefault();
                    setSent(valuesOf(e.currentTarget));
                  }}
                >
                  <FormField label="Strength" error="Too strong">
                    {(control) => (
                      <Slider {...control} name="strength" value={40} onChange={nothing} />
                    )}
                  </FormField>
                  <ComboBox
                    aria-label="One"
                    name="one"
                    items={THINGS}
                    value={TEA}
                    onChange={nothing}
                  />
                  <MultiSelect
                    aria-label="All"
                    name="all"
                    items={THINGS}
                    value={THINGS}
                    onChange={nothing}
                  />
                  <RichSelect
                    aria-label="Off"
                    placeholder="Choose"
                    name="off"
                    disabled
                    items={THINGS}
                    value="tea"
                    onChange={nothing}
                  />
                  <ListBox
                    label="Box"
                    name="box"
                    items={THINGS}
                    selected={['milk']}
                    onSelect={nothing}
                  />
                  <ColorPicker label="Paint" name="paint" value="#102030" onChange={nothing} />
                  <DateRangePicker
                    names={['from', 'to']}
                    endLabels={['App from', 'App to']}
                    openLabel="App stay"
                    value={{ start: '2026-12-22', end: '2026-12-24' }}
                    onChange={nothing}
                  />
                  <Choice type="checkbox" name="gift" value="yes">
                    A gift
                  </Choice>
                  <Button type="submit" busy={busy}>
                    Send
                  </Button>
                  <Button onClick={() => setBusy(!busy)}>Wait</Button>
                </form>
              </Stack>
            </AppLayout>
          </Toasts>
        </UiProvider>
        <output id="app-says">{JSON.stringify({ went, sent, undone })}</output>
      </section>
    );
  };
}

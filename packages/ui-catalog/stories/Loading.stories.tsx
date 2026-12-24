/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import {
  Board,
  Card,
  ComboBox,
  DataGrid,
  FormField,
  Grid,
  ListBox,
  LoadError,
  Loading,
  SegmentedControl,
  Skeleton,
  Stack,
  Tree,
  VisuallyHidden,
  type GridColumn,
  type ListItem,
  type LoadingProps,
} from '@soroe/ui/preact';

import { useRef, useState } from '#jsx';

import { COUNTRIES } from './countries';
import { inEnglish } from './language';

/**
 * Content that is on its way, and content that did not come, inside a part of the page.
 *
 * - `Loading` goes where the content will be. It waits 0.3 seconds before it shows, so a quick
 *   answer does not flicker, and screen readers hear it at once
 * - `LoadError` says what could not be fetched, with a button to try again. The rest of the page
 *   goes on working. For a whole page use `ErrorPage`
 * - Components that show fetched content take the same three props: `loading`, `error` and
 *   `onRetry`. What is already there stays, and an error counts before loading
 * - For what the user did, such as saving, use the `busy` of the `Button`
 */
const meta: Meta<LoadingProps> = {
  title: 'Components/Loading',
  component: Loading,
  subcomponents: { LoadError },
  args: { now: true },
};
export default meta;

export const Default: StoryObj<LoadingProps> = {
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Loading');
  }),
};

function Cards() {
  const [tries, setTries] = useState(0);
  return (
    <Grid>
      <Card title="Orders">
        <Loading now block>
          Loading the orders
        </Loading>
      </Card>
      <Card title="Members">
        <LoadError block onRetry={() => setTries(tries + 1)}>
          {tries === 0
            ? 'The members could not be loaded.'
            : 'The members still could not be loaded.'}
        </LoadError>
      </Card>
    </Grid>
  );
}

/** `block` puts it in the middle of a card or a panel that has nothing else yet. */
export const WithError: StoryObj<LoadingProps> = {
  render: () => <Cards />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }));
    await expect(canvas.getByText('The members still could not be loaded.')).toBeVisible();
  }),
};

type Product = { id: string; name: string; price: string };
const COLUMNS: GridColumn<Product>[] = [
  { id: 'name', title: 'Name', value: ({ name }) => name, edit: 'text' },
  { id: 'price', title: 'Price', value: ({ price }) => price, edit: 'number', end: true },
];
const PRODUCTS: Product[] = [
  { id: 'a', name: 'Coffee beans', price: '8' },
  { id: 'b', name: 'Paper filters', price: '3' },
];
const PEOPLE: ListItem[] = [
  { id: 'aoki', title: 'Aoki' },
  { id: 'sato', title: 'Sato' },
];
const FILES = [{ id: 'docs', title: 'Docs', children: [{ id: 'guide', title: 'guide.md' }] }];
const STEPS = [
  { id: 'todo', title: 'To do' },
  { id: 'done', title: 'Done' },
];
const TASKS = [{ id: 'milk', title: 'Buy milk', column: 'todo' }];
const STATES = [
  { id: 'loading', title: 'Loading' },
  { id: 'error', title: 'Failed' },
  { id: 'empty', title: 'Empty' },
  { id: 'ready', title: 'Ready' },
];
const AMOUNTS = [
  { id: 'none', title: 'Nothing there yet' },
  { id: 'some', title: 'Some already there' },
];

function InParts() {
  const [state, setState] = useState('error');
  const [amount, setAmount] = useState('none');
  const [selected, setSelected] = useState<string[]>([]);
  const [expanded, setExpanded] = useState<string[]>(['docs']);
  const hasItems = state === 'ready' || (amount === 'some' && state !== 'empty');
  const load = {
    loading: state === 'loading',
    error: state === 'error' ? 'This could not be loaded.' : undefined,
    onRetry: () => setState('loading'),
  };
  return (
    <Stack gap="l">
      <Stack row gap="l">
        <SegmentedControl label="State" items={STATES} selected={state} onSelect={setState} />
        <SegmentedControl label="Content" items={AMOUNTS} selected={amount} onSelect={setAmount} />
      </Stack>
      <Grid>
        <ListBox
          {...load}
          label="Members"
          items={hasItems ? PEOPLE : []}
          selected={selected}
          onSelect={setSelected}
          empty="No members yet"
        />
        <DataGrid
          {...load}
          label="Products"
          columns={COLUMNS}
          rows={hasItems ? PRODUCTS : []}
          onEdit={() => undefined}
          empty="No products yet"
        />
      </Grid>
      <Tree
        {...load}
        label="Files"
        items={hasItems ? FILES : []}
        expanded={expanded}
        onExpand={setExpanded}
        empty="No files yet"
      />
      <Board
        {...load}
        label="Tasks"
        columns={STEPS}
        items={hasItems ? TASKS : []}
        onMove={() => undefined}
      />
    </Stack>
  );
}

/**
 * The same props in every component. With nothing there yet, the line takes the place of the
 * content. With some already there, they stay as they are and the line follows them. `empty` only
 * shows when nothing is loading and nothing failed.
 */
export const InComponents: StoryObj<LoadingProps> = {
  render: () => <InParts />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await expect(canvas.getAllByText('This could not be loaded.').length).toBeGreaterThan(1);
    const [first] = canvas.getAllByRole('button', { name: 'Try again' });
    if (first !== undefined) await userEvent.click(first);
    await expect(canvas.getByRole('listbox', { name: 'Members' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
    await userEvent.click(canvas.getByRole('radio', { name: 'Empty' }));
    await expect(canvas.getByText('No members yet')).toBeVisible();
  }),
};

function Profile() {
  const [state, setState] = useState('loading');
  return (
    <Stack gap="l">
      <SegmentedControl
        label="State"
        items={STATES.filter((s) => s.id === 'loading' || s.id === 'ready')}
        selected={state}
        onSelect={setState}
      />
      <Card title="Profile">
        {state === 'loading' ? (
          <Stack row gap="m" aria-busy="true">
            <Skeleton shape="circle" width="40px" />
            <Skeleton lines={2} />
            <VisuallyHidden status>Loading the profile</VisuallyHidden>
          </Stack>
        ) : (
          <Stack gap="s">
            <strong>Aoki</strong>
            <span>Design team</span>
          </Stack>
        )}
      </Card>
    </Stack>
  );
}

/**
 * Where the shape of the content is known, a `Skeleton` holds its place, so that nothing moves when
 * it comes. A `Skeleton` says nothing: put the words in a `VisuallyHidden` with `status` beside it,
 * once for the whole part.
 */
export const Shapes: StoryObj<LoadingProps> = {
  render: () => <Profile />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Loading the profile');
    await userEvent.click(canvas.getByRole('radio', { name: 'Ready' }));
    await expect(canvas.getByText('Aoki')).toBeVisible();
  }),
};

function Search() {
  const [items, setItems] = useState<readonly ListItem[]>([]);
  const [value, setValue] = useState<ListItem | undefined>(undefined);
  const [state, setState] = useState<'ready' | 'loading' | 'failed'>('ready');
  const [text, setText] = useState('');
  /** Searches fail, as a network does, until one is tried again: letters typed slowly are a search each. */
  const triedRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const find = (words: string, fails: boolean): void => {
    setText(words);
    setState('loading');
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      if (fails) setItems([]);
      else setItems(COUNTRIES.filter(({ title }) => title.toLowerCase().includes(words)));
      setState(fails ? 'failed' : 'ready');
    }, 400);
  };
  return (
    <FormField label="Country" hint="The first search fails. Press Enter to try again.">
      {(control) => (
        <ComboBox
          {...control}
          items={items}
          value={value}
          onChange={setValue}
          onSearch={(words) => find(words.toLowerCase(), !triedRef.current)}
          loading={state === 'loading' ? 'Searching' : false}
          error={state === 'failed' ? 'The search did not get through.' : undefined}
          onRetry={() => {
            triedRef.current = true;
            find(text, false);
          }}
        />
      )}
    </FormField>
  );
}

/**
 * In a `ComboBox` the line shows in the list. The focus stays in the field, so Enter tries again
 * while nothing is under the arrows.
 */
export const InAField: StoryObj<LoadingProps> = {
  render: () => <Search />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    const field = canvas.getByRole('combobox', { name: 'Country' });
    await userEvent.type(field, 'ja');
    // Twice: the line in the list, and the same words for screen readers
    await waitFor(() =>
      expect(canvas.getAllByText('The search did not get through.')[0]).toBeVisible(),
    );
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(canvas.getByRole('option', { name: 'Japan' })).toBeVisible());
  }),
};

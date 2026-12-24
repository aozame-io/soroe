/** @jsxImportSource #jsx */
import { PencilIcon } from '@soroe/icons';
import {
  AppLayout,
  Button,
  Dashboard,
  DateRangePicker,
  Empty,
  Heading,
  Menu,
  MenuItem,
  NavList,
  Stack,
  Toasts,
  UiProvider,
  useToast,
  type DateRange,
} from '@soroe/ui/preact';

import { useState } from '#jsx';

import { translated } from '../language';
import { lastDays, lengthOf, thisMonth, TODAY, type Period } from './shopNumbers';
import { WIDGETS } from './widgetList';

/** What the app keeps for a person: which widgets, in which order, how large. Never their titles. */
type Placed = { id: string; width?: number; height?: number };

const placed = (id: string): Placed => {
  const { width = 1, height = 1 } = WIDGETS[id] ?? {};
  return { id, width, height };
};
const FIRST: readonly Placed[] = [
  'revenue',
  'orders',
  'visits',
  'returns',
  'days',
  'sources',
  'hours',
  'products',
].map(placed);

const PRESETS = [
  { label: 'Last 7 days', value: lastDays(7) },
  { label: 'Last 30 days', value: lastDays(30) },
  { label: 'This month', value: thisMonth() },
  { label: 'Last 90 days', value: lastDays(90) },
];

/** While a date is being typed there is no whole period: the numbers stay those of the last one. */
function usePeriod(first: Period) {
  const [typed, setTyped] = useState<DateRange>(first);
  const [period, setPeriod] = useState(first);
  const change = (range: DateRange): void => {
    setTyped(range);
    const { start, end } = range;
    if (start !== undefined && end !== undefined && lengthOf({ start, end }) > 0)
      setPeriod({ start, end });
  };
  return { typed, period, change };
}

function Overview({ isEditing: isFirstEditing }: { isEditing: boolean }) {
  const toast = useToast();
  const { typed, period, change } = usePeriod(lastDays(30));
  // An app saves this for each person, in `localStorage` or on its server
  const [widgets, setWidgets] = useState(FIRST);
  const [isEditing, setIsEditing] = useState(isFirstEditing);
  const items = widgets.flatMap((one) => {
    const known = WIDGETS[one.id];
    if (known === undefined) return [];
    const { title, titleHidden = false } = known;
    return [{ ...one, title: translated(title), titleHidden }];
  });
  const left = Object.keys(WIDGETS).filter((id) => !widgets.some((one) => one.id === id));
  const save = (next: readonly Placed[]): void => {
    setWidgets(next.map(({ id, width = 1, height = 1 }) => ({ id, width, height })));
    if (next.length < widgets.length)
      toast(translated('The widget is removed.'), {
        action: { label: translated('Undo'), onPress: () => setWidgets(widgets) },
      });
  };
  const add = (
    <Menu label="Add a widget">
      {left.map((id) => (
        <MenuItem
          key={id}
          title={WIDGETS[id]?.title ?? id}
          onClick={() => setWidgets((all) => [...all, placed(id)])}
        />
      ))}
    </Menu>
  );
  return (
    <Stack gap="xl">
      <Stack row align="between">
        <Heading level={1}>Overview</Heading>
        <Stack row>
          <DateRangePicker
            value={typed}
            onChange={change}
            presets={PRESETS}
            max={TODAY}
            today={TODAY}
          />
          {isEditing && left.length > 0 ? add : null}
          {isEditing ? <Button onClick={() => setWidgets(FIRST)}>Start over</Button> : null}
          <Button tone={isEditing ? 'primary' : 'neutral'} onClick={() => setIsEditing(!isEditing)}>
            {isEditing ? null : <PencilIcon />}
            {isEditing ? 'Done' : 'Arrange'}
          </Button>
        </Stack>
      </Stack>
      <Dashboard
        label={translated('Overview')}
        items={items}
        editing={isEditing}
        onChange={save}
        empty={<Empty title="No widgets yet">Add the first one.</Empty>}
      >
        {({ id }) => WIDGETS[id]?.draw(period)}
      </Dashboard>
    </Stack>
  );
}

/** The dashboard of a small shop: a period on top, and widgets that each person arranges. */
export function ShopDashboard({ editing = false }: { editing?: boolean }) {
  return (
    <UiProvider>
      <Toasts>
        <AppLayout
          title="Our shop"
          width="full"
          nav={
            <NavList
              label="Pages"
              items={[
                { title: 'Overview', href: '#overview', current: true },
                { title: 'Orders', href: '#orders' },
                { title: 'Products', href: '#products' },
                { title: 'Customers', href: '#customers' },
              ]}
            />
          }
        >
          <Overview isEditing={editing} />
        </AppLayout>
      </Toasts>
    </UiProvider>
  );
}

/** @jsxImportSource #jsx */
import { EllipsisIcon } from '@soroe/icons';
import {
  AppLayout,
  Badge,
  Button,
  Card,
  ComboBox,
  ConfirmDialog,
  DataTable,
  DatePicker,
  Dialog,
  DialogActions,
  FormField,
  Heading,
  Link,
  Menu,
  MenuItem,
  NavList,
  Slider,
  SortableList,
  Stack,
  Switch,
  TextField,
  Toasts,
  UiProvider,
  useToast,
  type Column,
  type ListItem,
} from '@soroe/ui/preact';

import { useMemo, useState } from '#jsx';

type Member = { id: string; name: string; team: string; joined: string };

const TEAMS: ListItem[] = ['Design', 'Development', 'Sales'].map((title) => ({ id: title, title }));
const FIRST: readonly Member[] = [
  { id: 'aoi', name: 'Aoi Tanaka', team: 'Design', joined: '2026-04-01' },
  { id: 'ben', name: 'Ben Okafor', team: 'Development', joined: '2026-06-15' },
  { id: 'chloe', name: 'Chloé Martin', team: 'Sales', joined: '2026-10-01' },
];

function Invite({ id, onInvite }: { id: string; onInvite: (member: Member) => void }) {
  const [team, setTeam] = useState<ListItem>();
  const [joined, setJoined] = useState<string>();
  const [error, setError] = useState('');
  return (
    <Dialog id={id} title="Invite a member">
      <form
        noValidate
        onSubmit={(event: { preventDefault: () => void; currentTarget: unknown }) => {
          event.preventDefault();
          const form = event.currentTarget;
          if (!(form instanceof HTMLFormElement)) return;
          const data = new FormData(form);
          const text = (name: string): string => {
            const value = data.get(name);
            return typeof value === 'string' ? value.trim() : '';
          };
          if (text('name') === '') {
            setError('Write a name.');
            form.querySelector<HTMLElement>('[name="name"]')?.focus();
            return;
          }
          onInvite({
            id: String(Date.now()),
            name: text('name'),
            team: text('team'),
            joined: text('joined'),
          });
          form.reset();
          setTeam(undefined);
          setJoined(undefined);
          setError('');
          form.closest('dialog')?.close();
        }}
      >
        <Stack>
          <FormField label="Name" required="Required" error={error}>
            {(control) => <TextField {...control} name="name" autoComplete="off" />}
          </FormField>
          <FormField label="Team">
            {(control) => (
              <ComboBox {...control} name="team" items={TEAMS} value={team} onChange={setTeam} />
            )}
          </FormField>
          <FormField label="First day">
            {(control) => (
              <DatePicker {...control} name="joined" value={joined} onChange={setJoined} />
            )}
          </FormField>
          <DialogActions>
            <Button closes={id}>Cancel</Button>
            <Button type="submit" tone="primary">
              Invite
            </Button>
          </DialogActions>
        </Stack>
      </form>
    </Dialog>
  );
}

const COLUMNS: Column<Member>[] = [
  { id: 'name', title: 'Name', nowrap: true, cell: ({ name }) => name },
  { id: 'team', title: 'Team', cell: ({ team }) => <Badge>{team}</Badge> },
  { id: 'joined', title: 'First day', nowrap: true, cell: ({ joined }) => joined },
];

function Actions({ member, onAsk }: { member: Member; onAsk: (member: Member) => void }) {
  const toast = useToast();
  return (
    <Menu label={`Actions for ${member.name}`} icon={<EllipsisIcon />} align="end">
      <MenuItem title="Copy the name" onClick={() => toast('Copied.', { seconds: 1 })} />
      <MenuItem title="Remove…" opens="remove-member" onClick={() => onAsk(member)} />
    </Menu>
  );
}

function Members() {
  const toast = useToast();
  const [members, setMembers] = useState(FIRST);
  const [asked, setAsked] = useState<Member>();
  const more: Column<Member> = {
    id: 'more',
    title: 'More',
    end: true,
    // oxlint-disable-next-line react/no-unstable-nested-components -- `cell` is called as a function, not drawn as a component
    cell: (member) => <Actions member={member} onAsk={setAsked} />,
  };
  const remove = (): void => {
    const at = members.findIndex(({ id }) => id === asked?.id);
    const next = members[at + 1] ?? members[at - 1];
    // The button that opened the dialog goes with its row. The focus would fall to the top of the
    // page, so it goes to the row that takes its place, or to the button above the empty table
    document.querySelector('#remove-member')?.addEventListener(
      'close',
      () => {
        const name = next === undefined ? 'Invite…' : `Actions for ${next.name}`;
        const to = [...document.querySelectorAll<HTMLElement>('main button, main summary')].find(
          (one) => (one.ariaLabel ?? one.textContent) === name,
        );
        to?.focus();
      },
      { once: true },
    );
    setMembers((all) => all.filter(({ id }) => id !== asked?.id));
    toast('The member is removed.', {
      action: { label: 'Undo', onPress: () => setMembers(members) },
    });
  };
  return (
    <Stack gap="xl">
      <Stack row align="between">
        <Heading level={1}>Members</Heading>
        <Button tone="primary" opens="invite-member">
          Invite…
        </Button>
      </Stack>
      <DataTable label="Members" columns={[...COLUMNS, more]} rows={members} />
      <Link href="/settings">Change the order of the teams</Link>
      <Invite
        id="invite-member"
        onInvite={(member) => {
          setMembers((all) => [...all, member]);
          toast('The invitation is sent.', { tone: 'success' });
        }}
      />
      <ConfirmDialog
        id="remove-member"
        title="Remove the member?"
        description={asked?.name ?? ''}
        confirmLabel="Remove"
        onConfirm={remove}
      />
    </Stack>
  );
}

function Settings() {
  const [teams, setTeams] = useState(TEAMS);
  const [size, setSize] = useState(100);
  return (
    <Stack gap="xl">
      <Heading level={1}>Settings</Heading>
      <Card>
        <Stack>
          <Switch defaultChecked>Tell me about new members</Switch>
          <FormField label="Text size">
            {(control) => (
              <Slider
                {...control}
                min={50}
                max={150}
                step={10}
                value={size}
                format={(value) => `${String(value)}%`}
                onChange={setSize}
              />
            )}
          </FormField>
        </Stack>
      </Card>
      <SortableList label="Teams" items={teams} onOrder={setTeams} />
    </Stack>
  );
}

/** A small app of two pages: its frame, a table with menus, dialogs, a form, toasts and settings. */
export function TeamApp() {
  const [page, setPage] = useState('/members');
  const nav = useMemo(
    () => (
      <NavList
        label="Pages"
        items={[
          { title: 'Members', href: '/members', current: page === '/members' },
          { title: 'Settings', href: '/settings', current: page === '/settings' },
        ]}
      />
    ),
    [page],
  );
  return (
    <UiProvider navigate={setPage}>
      <Toasts>
        <AppLayout title="Our team" nav={nav}>
          {page === '/settings' ? <Settings /> : <Members />}
        </AppLayout>
      </Toasts>
    </UiProvider>
  );
}

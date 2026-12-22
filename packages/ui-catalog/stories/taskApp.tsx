/** @jsxImportSource #jsx */
import { CheckIcon, CloseIcon, ResetIcon } from '@soroe/icons';
import {
  Badge,
  Button,
  Card,
  Dialog,
  DialogActions,
  Empty,
  FormField,
  Heading,
  IconButton,
  Notice,
  NoticeArea,
  Progress,
  Select,
  Stack,
  Table,
  TabPanel,
  Tabs,
  TextField,
} from '@soroe/ui/preact';

import { useState } from '#jsx';

type Task = { id: number; title: string; kind: string; done: boolean };

const FIRST: readonly Task[] = [
  { id: 1, title: 'Buy milk', kind: 'Home', done: true },
  { id: 2, title: 'Send the invoice', kind: 'Work', done: false },
];
const VIEWS = [
  { id: 'open', title: 'Open' },
  { id: 'done', title: 'Done' },
] as const;

const toggled = (task: Task): Task => ({ ...task, done: !task.done });

const valueOf = (event: { target: EventTarget | null }): string =>
  event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement
    ? event.target.value
    : '';

/** The field that the focus goes to when it is wrong. */
const TITLE = 'task-title';

function NewTask({ onAdd }: { onAdd: (title: string, kind: string) => void }) {
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState('Home');
  const [error, setError] = useState('');
  const add = (): void => {
    if (title.trim() === '') {
      setError('Write what to do.');
      document.querySelector<HTMLElement>(`#${TITLE}`)?.focus();
      return;
    }
    onAdd(title.trim(), kind);
    setTitle('');
    setError('');
  };
  return (
    <Card>
      <Stack>
        <Heading level={2}>New task</Heading>
        <FormField id={TITLE} label="Title" required="Required" error={error}>
          {(control) => (
            <TextField
              {...control}
              value={title}
              onInput={(event: { target: EventTarget | null }) => setTitle(valueOf(event))}
            />
          )}
        </FormField>
        <FormField id="task-kind" label="Kind">
          {(control) => (
            <Select
              {...control}
              value={kind}
              onChange={(event: { target: EventTarget | null }) => setKind(valueOf(event))}
            >
              <option>Home</option>
              <option>Work</option>
            </Select>
          )}
        </FormField>
        <Stack row>
          <Button tone="primary" onClick={add}>
            Add
          </Button>
        </Stack>
      </Stack>
    </Card>
  );
}

function TaskTable({ tasks, onToggle }: { tasks: Task[]; onToggle: (id: number) => void }) {
  if (tasks.length === 0) return <Empty>Nothing here. Add a task above.</Empty>;
  return (
    <Table label="Tasks">
      <thead>
        <tr>
          <th scope="col">Task</th>
          <th scope="col">Kind</th>
          <th scope="col">State</th>
        </tr>
      </thead>
      <tbody>
        {tasks.map(({ id, title, kind, done }) => (
          <tr key={id}>
            <th scope="row">{title}</th>
            <td>
              <Badge>{kind}</Badge>
            </td>
            <td>
              <IconButton
                icon={done ? <ResetIcon /> : <CheckIcon />}
                label={done ? `Reopen: ${title}` : `Finish: ${title}`}
                onClick={() => onToggle(id)}
              />
            </td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

/** A list of tasks: a form, tabs, a table, a dialog and a notice, with no CSS of its own. */
export function TaskApp() {
  const [tasks, setTasks] = useState<readonly Task[]>(FIRST);
  const [view, setView] = useState<'open' | 'done'>('open');
  const [said, setSaid] = useState('');
  const done = tasks.filter((task) => task.done);
  const clear = (): void => {
    setTasks((all) => all.filter((task) => !task.done));
    setSaid('Deleted.');
  };
  return (
    <Stack gap="xl">
      <Stack row align="between">
        <Heading level={1}>Tasks</Heading>
        <Button opens="clear" disabled={done.length === 0}>
          Delete done tasks…
        </Button>
      </Stack>
      <Progress label="Done" value={done.length} max={Math.max(tasks.length, 1)} />
      <NewTask
        onAdd={(title, kind) => {
          setTasks((all) => [...all, { id: Date.now(), title, kind, done: false }]);
          setView('open');
          setSaid('Added.');
        }}
      />
      <div>
        <Tabs id="views" label="Tasks" items={VIEWS} selected={view} onSelect={setView} />
        <TabPanel tabs="views" selected={view}>
          <TaskTable
            tasks={tasks.filter((task) => task.done === (view === 'done'))}
            onToggle={(id) =>
              setTasks((all) => all.map((task) => (task.id === id ? toggled(task) : task)))
            }
          />
        </TabPanel>
      </div>
      <Dialog id="clear" title="Delete the done tasks?" description="You cannot get them back.">
        <DialogActions>
          <Button closes="clear">Cancel</Button>
          <Button closes="clear" tone="danger" onClick={clear}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>
      <NoticeArea>
        {said === '' ? null : (
          <Notice
            tone="success"
            actions={<IconButton icon={<CloseIcon />} label="Close" onClick={() => setSaid('')} />}
          >
            {said}
          </Notice>
        )}
      </NoticeArea>
    </Stack>
  );
}

/** @jsxImportSource #jsx */
import {
  Badge,
  Button,
  Card,
  Choice,
  Code,
  CodeBlock,
  ConfirmDialog,
  CopyButton,
  Dialog,
  DialogActions,
  Empty,
  ErrorBox,
  FormField,
  Heading,
  Notice,
  Select,
  SettingRow,
  Stack,
  TextField,
  useToast,
} from '@soroe/ui/preact';

import { useState } from '#jsx';

import { translated } from '../language';
import { focusOn, dialog, later, valueOf, type FieldEvent, type SubmitEvent } from './shared';

type Key = { id: string; name: string; start: string; made: string; used: string };

const KEYS: readonly Key[] = [
  {
    id: '1',
    name: 'Deploy script',
    start: 'exk_live_9f2c',
    made: 'Made on November 4, 2026.',
    used: 'Last used today.',
  },
  {
    id: '2',
    name: 'Local testing',
    start: 'exk_test_41ab',
    made: 'Made on August 19, 2026.',
    used: 'Never used.',
  },
];

/** Made up. A real key comes from the server once, and only its start is kept to show in the list. */
const NEW_KEY = 'exk_live_example_example_example_example';

/**
 * A key is shown once, right after it is made: the dialog says so, the key is one press to copy,
 * and it closes only once the user says it is kept. The list shows only how each key starts.
 */
function NewKey({ shown, onMade }: { shown: boolean; onMade: (name: string) => void }) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [isMade, setIsMade] = useState(shown);
  const [isKept, setIsKept] = useState(false);
  const [keptError, setKeptError] = useState('');
  const submit = (event: SubmitEvent): void => {
    event.preventDefault();
    if (name.trim() === '') {
      setError('Write what the key is for.');
      focusOn('key-name');
      return;
    }
    setError('');
    setIsBusy(true);
    later(() => {
      setIsBusy(false);
      setIsMade(true);
      onMade(name);
    });
  };
  const done = (): void => {
    if (!isKept) {
      setKeptError('Copy the key first, then tick the box.');
      return;
    }
    dialog('new-key')?.close();
    setIsMade(false);
    setIsKept(false);
    setKeptError('');
    setName('');
  };
  return (
    <Dialog
      id="new-key"
      title={isMade ? 'Copy the key now' : 'New API key'}
      onCancel={(event: SubmitEvent) => {
        if (isMade) event.preventDefault();
      }}
    >
      {isMade ? (
        <Stack>
          <Notice tone="warning">
            This is the only time the key is shown. If you lose it, delete it and make a new one.
          </Notice>
          <CodeBlock label="API key">{NEW_KEY}</CodeBlock>
          <Stack row>
            <CopyButton text={NEW_KEY} label="Copy the key" />
          </Stack>
          <Choice type="checkbox" checked={isKept} onChange={setIsKept}>
            I have copied the key
          </Choice>
          {keptError === '' ? null : <ErrorBox alert>{keptError}</ErrorBox>}
          <DialogActions>
            <Button tone="primary" onClick={done}>
              All done
            </Button>
          </DialogActions>
        </Stack>
      ) : (
        <form noValidate onSubmit={submit}>
          <Stack>
            <FormField
              id="key-name"
              label="Name"
              hint="What uses the key: a script, a server."
              required="Required"
              error={error}
            >
              {(control) => (
                <TextField
                  {...control}
                  autoComplete="off"
                  value={name}
                  onInput={(event: FieldEvent) => setName(valueOf(event))}
                />
              )}
            </FormField>
            <FormField label="What it may do" hint="Give a key no more than it needs.">
              {(control) => (
                <Select {...control} defaultValue="read">
                  <option value="read">Read only</option>
                  <option value="write">Read and write</option>
                </Select>
              )}
            </FormField>
            <FormField label="Expires">
              {(control) => (
                <Select {...control} defaultValue="90">
                  <option value="30">After 30 days</option>
                  <option value="90">After 90 days</option>
                  <option value="365">After 1 year</option>
                  <option value="never">Never</option>
                </Select>
              )}
            </FormField>
            <DialogActions>
              <Button closes="new-key">Cancel</Button>
              <Button type="submit" tone="primary" busy={isBusy}>
                Make the key
              </Button>
            </DialogActions>
          </Stack>
        </form>
      )}
    </Dialog>
  );
}

function Apps() {
  const [isLinked, setIsLinked] = useState(true);
  return (
    <Card title="Connected apps" level={2}>
      <SettingRow
        title={
          <Stack row gap="s">
            Calendar
            {isLinked ? <Badge tone="success">Connected</Badge> : null}
          </Stack>
        }
        description="Reads your events to show when you are busy. It cannot change them."
      >
        {isLinked ? (
          <Button opens="disconnect">Disconnect…</Button>
        ) : (
          <Button onClick={() => setIsLinked(true)}>Connect</Button>
        )}
      </SettingRow>
      <SettingRow
        title="Team chat"
        description="Posts a message to a channel when someone joins the team."
      >
        <Button>Connect</Button>
      </SettingRow>
      <ConfirmDialog
        id="disconnect"
        title="Disconnect the calendar?"
        description="Your events are no longer read. You can connect it again at any time."
        confirmLabel="Disconnect"
        onConfirm={() => setIsLinked(false)}
      />
    </Card>
  );
}

export function Keys({ shown = false }: { shown?: boolean | undefined }) {
  const toast = useToast();
  const [keys, setKeys] = useState(KEYS);
  const [asked, setAsked] = useState<Key>();
  return (
    <Stack gap="xl">
      <Heading level={1}>Apps and API keys</Heading>
      <Apps />
      <Stack row align="between">
        <Heading level={2}>API keys</Heading>
        <Button tone="primary" opens="new-key">
          New key…
        </Button>
      </Stack>
      {keys.length === 0 ? (
        <Empty title="No API keys">Make one to use the API from a script.</Empty>
      ) : (
        <Card>
          {keys.map((key) => (
            <SettingRow
              key={key.id}
              title={key.name}
              description={
                <Stack row gap="s">
                  {/* Only the start: enough to tell the keys apart, useless to someone who reads the screen */}
                  <Code>{`${key.start}…`}</Code>
                  <span>{key.made}</span>
                  <span>{key.used}</span>
                </Stack>
              }
            >
              <Button
                aria-label={`${translated('Delete…')} ${key.name}`}
                opens="delete-key"
                onClick={() => setAsked(key)}
              >
                Delete…
              </Button>
            </SettingRow>
          ))}
        </Card>
      )}
      <NewKey
        shown={shown}
        onMade={(name) =>
          setKeys((all) => [
            ...all,
            {
              id: String(Date.now()),
              name,
              start: 'exk_live_exam',
              made: 'Made today.',
              used: 'Never used.',
            },
          ])
        }
      />
      <ConfirmDialog
        id="delete-key"
        title="Delete the key?"
        description="What uses this key stops working at once. This cannot be undone."
        confirmLabel="Delete the key"
        tone="danger"
        onConfirm={() => {
          setKeys((all) => all.filter(({ id }) => id !== asked?.id));
          toast('The key is deleted.');
        }}
      />
    </Stack>
  );
}

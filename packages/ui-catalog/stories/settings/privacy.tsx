/** @jsxImportSource #jsx */
import {
  Button,
  Card,
  Heading,
  Muted,
  Notice,
  Progress,
  Select,
  SettingRow,
  Stack,
  Switch,
} from '@soroe/ui/preact';

import { useState } from '#jsx';

import { later, useInstant, valueOf, type FieldEvent } from './shared';

/** Takes a while on a server: the page says that it is going on, and then where the file comes. */
function Export() {
  const [state, setState] = useState<'idle' | 'working' | 'sent'>('idle');
  return (
    <Card title="Export your data" level={2}>
      <Stack>
        <SettingRow
          title="Download a copy"
          description="Your profile, your settings and what you wrote, as a ZIP file of JSON files."
        >
          <Button
            busy={state === 'working'}
            onClick={() => {
              setState('working');
              later(() => setState('sent'));
            }}
          >
            Prepare the file
          </Button>
        </SettingRow>
        {state === 'working' ? <Progress label="Preparing the file" value={40} max={100} /> : null}
        {state === 'sent' ? (
          <Notice tone="success" onClose={() => setState('idle')}>
            We are putting the file together. You get an email with a link when it is ready. The
            link works for 7 days.
          </Notice>
        ) : null}
      </Stack>
    </Card>
  );
}

export function Privacy() {
  const [seen, setSeen] = useInstant('members');
  const [usage, setUsage] = useInstant(true);
  const [search, setSearch] = useInstant(false);
  return (
    <Stack gap="xl">
      <Heading level={1}>Privacy and data</Heading>
      <Muted>Changes on this page apply at once.</Muted>
      <Card>
        <SettingRow title="Who sees your profile">
          {(control) => (
            <Select
              {...control}
              value={seen}
              onChange={(event: FieldEvent) => setSeen(valueOf(event))}
            >
              <option value="everyone">Everyone</option>
              <option value="members">Members of your teams</option>
              <option value="nobody">Only you</option>
            </Select>
          )}
        </SettingRow>
        <SettingRow
          title="Let search engines find your profile"
          description="It can take some weeks until a search engine follows a change."
        >
          {(control) => (
            <Switch {...control} checked={search} onChange={() => setSearch(!search)} />
          )}
        </SettingRow>
        <SettingRow
          title="Share usage data"
          description="Which pages are opened and how long they take. Never what you write."
        >
          {(control) => <Switch {...control} checked={usage} onChange={() => setUsage(!usage)} />}
        </SettingRow>
      </Card>
      <Export />
    </Stack>
  );
}

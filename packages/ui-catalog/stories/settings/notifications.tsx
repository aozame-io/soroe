/** @jsxImportSource #jsx */
import { Card, Heading, Muted, Select, SettingRow, Stack, Switch } from '@soroe/ui/preact';

import { useInstant, valueOf, type FieldEvent } from './shared';

type Topic = { id: string; title: string; description: string; email: boolean; push: boolean };

const TOPICS: readonly Topic[] = [
  {
    id: 'mentions',
    title: 'Mentions',
    description: 'Someone writes your name in a comment.',
    email: true,
    push: true,
  },
  {
    id: 'replies',
    title: 'Replies',
    description: 'Someone answers what you wrote.',
    email: false,
    push: true,
  },
  {
    id: 'invitations',
    title: 'Invitations',
    description: 'Someone invites you to a team.',
    email: true,
    push: false,
  },
];

/** One row with two switches. Each names itself: the title of the row alone would name both the same. */
function TopicRow({ topic, paused }: { topic: Topic; paused: boolean }) {
  const [email, setEmail] = useInstant(topic.email);
  const [push, setPush] = useInstant(topic.push);
  return (
    <SettingRow title={topic.title} description={topic.description}>
      {/* The group names what the two switches are about: each one alone only says `Email` */}
      <Stack row role="group" aria-label={topic.title}>
        <Switch checked={email} disabled={paused} onChange={() => setEmail(!email)}>
          By email
        </Switch>
        <Switch checked={push} disabled={paused} onChange={() => setPush(!push)}>
          On your devices
        </Switch>
      </Stack>
    </SettingRow>
  );
}

/** Switches that work at once. One that fails goes back, and a toast says so (story `Save Failed`). */
export function Notifications() {
  const [paused, setPaused] = useInstant(false);
  const [summary, setSummary] = useInstant('weekly');
  return (
    <Stack gap="xl">
      <Heading level={1}>Notifications</Heading>
      <Muted>Changes on this page apply at once.</Muted>
      <Card>
        <SettingRow
          title="Pause all notifications"
          description="Nothing is sent until you turn this off. Messages about the safety of your account still come."
        >
          {(control) => (
            <Switch {...control} checked={paused} onChange={() => setPaused(!paused)} />
          )}
        </SettingRow>
      </Card>
      <Card title="What to tell you about" level={2}>
        {TOPICS.map((topic) => (
          <TopicRow key={topic.id} topic={topic} paused={paused} />
        ))}
      </Card>
      <Card>
        <SettingRow title="Summary by email" description="What happened, in one message.">
          {(control) => (
            <Select
              {...control}
              value={summary}
              disabled={paused}
              onChange={(event: FieldEvent) => setSummary(valueOf(event))}
            >
              <option value="daily">Every day</option>
              <option value="weekly">Every week</option>
              <option value="never">Never</option>
            </Select>
          )}
        </SettingRow>
      </Card>
    </Stack>
  );
}

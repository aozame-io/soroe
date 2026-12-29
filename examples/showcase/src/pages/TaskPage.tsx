import { Card, DataList, Stack, TabPanel, Tabs } from '@najimu/ui/react';
import { useTranslation } from 'react-i18next';
import { useLoaderData, useSearchParams } from 'react-router';

import { AppBar, type AppBarProps } from '../components/AppBar';
import { StatusBadge } from '../components/StatusBadge';
import { hours } from '../lib/projects';
import type { Task } from '../lib/tasks';

export type TaskPageProps = { onOpen?: AppBarProps['onOpen'] };

/** Ties the tabs to the view below them */
const VIEW = 'task-view';
const TABS = ['details', 'activity'] as const;

/** `/tasks/:taskId`: the task comes from the route's loader, the open tab from the URL. */
export function TaskPage({ onOpen }: TaskPageProps) {
  const { t, i18n } = useTranslation();
  const task = useLoaderData<Task>();
  const [search, setSearch] = useSearchParams();
  const open = TABS.find((tab) => tab === search.get('tab')) ?? 'details';
  const day = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'long', timeZone: 'UTC' });
  const facts = [
    { name: t('assignee'), value: task.assignee },
    { name: t('date'), value: day.format(new Date(task.date)) },
    { name: t('hours'), value: hours(task.hours, i18n.language) },
  ];
  return (
    <div className="admin">
      <AppBar appName={t('app')} current="tasks" onOpen={onOpen} />
      <main className="admin__main">
        <div>
          <p className="task__id">{task.id}</p>
          <div className="task__title">
            <h1>{t(task.title)}</h1>
            <StatusBadge status={task.status} />
          </div>
        </div>
        <Card>
          <Stack gap="l">
            <Tabs
              id={VIEW}
              label={t('task')}
              items={TABS.map((id) => ({ id, title: t(id) }))}
              selected={open}
              onSelect={(tab) => {
                setSearch({ tab });
              }}
            />
            <TabPanel tabs={VIEW} selected={open}>
              {open === 'details' ? (
                <DataList items={facts} />
              ) : (
                <p>{t(`${task.status}Activity`, { name: task.assignee })}</p>
              )}
            </TabPanel>
          </Stack>
        </Card>
      </main>
    </div>
  );
}

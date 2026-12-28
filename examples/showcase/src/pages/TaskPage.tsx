import { Link, useLoaderData, useParams, useSearchParams } from 'react-router';

export type TaskData = { title: string; assignee: string; activity: string };

const TABS = ['details', 'activity'] as const;

/** `/tasks/:taskId`: the task comes from the route's loader, the open tab from the URL. */
export function TaskPage() {
  const { taskId } = useParams();
  const task = useLoaderData<TaskData>();
  const [search] = useSearchParams();
  const open = search.get('tab') ?? 'details';
  return (
    <section className="task" aria-label="Task">
      <h2>{`Task ${taskId ?? ''}`}</h2>
      <nav aria-label="Task">
        {TABS.map((tab) => (
          <Link key={tab} to={`?tab=${tab}`} aria-current={open === tab ? 'page' : undefined}>
            {tab === 'details' ? 'Details' : 'Activity'}
          </Link>
        ))}
      </nav>
      <p>{open === 'details' ? `${task.title} · ${task.assignee}` : task.activity}</p>
    </section>
  );
}

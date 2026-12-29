import { Badge, Empty, List, LoadError, Skeleton } from '@najimu/ui/react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { FreeTime } from '../lib/projects';
import { currentRole } from '../lib/session';
import { Button } from './Button';

type State = 'loading' | { error: number } | FreeTime[];

function TimeLeft({ left }: { left: number }) {
  const { t } = useTranslation();
  return (
    <Badge tone={left === 0 ? 'danger' : left < 8 ? 'warning' : 'neutral'}>
      {left === 0 ? t('booked') : t('free', { left })}
    </Badge>
  );
}
const timeLeft = ({ left }: FreeTime) => <TimeLeft left={left} />;
const nameOf = ({ name }: FreeTime): string => name;

async function load(init?: RequestInit): Promise<State> {
  const res = await fetch('/api/workload', init);
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the app's own API
  return res.ok ? ((await res.json()) as FreeTime[]) : { error: res.status };
}

/** Who still has time this week, from `GET /api/workload`. Managers can share the work out again. */
export function Workload() {
  const { t } = useTranslation();
  const [state, setState] = useState<State>('loading');
  useEffect(() => {
    const page = new AbortController();
    void (async () => {
      const next = await load();
      if (!page.signal.aborted) setState(next);
    })();
    return () => {
      page.abort();
    };
  }, []);

  if (state === 'loading') {
    return (
      <div aria-busy="true" role="status" aria-label={t('loadingWorkload')}>
        <Skeleton lines={4} />
      </div>
    );
  }
  if ('error' in state) {
    return <LoadError alert>{t('serverOffline', { error: state.error })}</LoadError>;
  }
  if (state.length === 0) return <Empty>{t('nobody')}</Empty>;
  return (
    <>
      <List label={t('workload')} items={state} actions={timeLeft}>
        {nameOf}
      </List>
      {currentRole() === 'manager' ? (
        <div className="workload__action">
          <Button
            label={t('rebalance')}
            variant="primary"
            onClick={() => {
              void (async () => {
                setState(await load({ method: 'POST' }));
              })();
            }}
          />
        </div>
      ) : null}
    </>
  );
}

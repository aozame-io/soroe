import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { FreeTime } from '../lib/projects';
import { currentRole } from '../lib/session';
import { Button } from './Button';

type State = 'loading' | { error: number } | FreeTime[];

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
      <div className="workload" aria-busy="true" role="status" aria-label={t('loadingWorkload')}>
        <div className="skeleton" />
        <div className="skeleton" />
        <div className="skeleton" />
      </div>
    );
  }
  if ('error' in state) {
    return (
      <p className="workload notice" role="alert">
        {t('serverOffline', { error: state.error })}
      </p>
    );
  }
  if (state.length === 0) return <p className="workload">{t('nobody')}</p>;
  return (
    <div className="workload">
      <ul>
        {state.map(({ id, name, left }) => (
          <li key={id}>
            <span>{name}</span>
            <strong className={left < 8 ? 'low' : undefined}>
              {left === 0 ? t('booked') : t('free', { left })}
            </strong>
          </li>
        ))}
      </ul>
      {currentRole() === 'manager' ? (
        <Button
          label={t('rebalance')}
          variant="primary"
          onClick={() => {
            void (async () => {
              setState(await load({ method: 'POST' }));
            })();
          }}
        />
      ) : null}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { currentRole } from '../lib/session';
import type { StockItem } from '../lib/shop';
import { Button } from './Button';

type State = 'loading' | { error: number } | StockItem[];

async function load(init?: RequestInit): Promise<State> {
  const res = await fetch('/api/stock', init);
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the shop's own API
  return res.ok ? ((await res.json()) as StockItem[]) : { error: res.status };
}

/** What is left in the store room, from `GET /api/stock`. Managers can restock. */
export function StockList() {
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
      <div className="stock" aria-busy="true" role="status" aria-label={t('loadingStock')}>
        <div className="skeleton" />
        <div className="skeleton" />
        <div className="skeleton" />
      </div>
    );
  }
  if ('error' in state) {
    return (
      <p className="stock notice" role="alert">
        {t('stockOffline', { error: state.error })}
      </p>
    );
  }
  if (state.length === 0) return <p className="stock">{t('noStock')}</p>;
  return (
    <div className="stock">
      <ul>
        {state.map(({ id, name, left }) => (
          <li key={id}>
            <span>{t(id, name)}</span>
            <strong className={left < 10 ? 'low' : undefined}>
              {left === 0 ? t('soldOut') : t('left', { left })}
            </strong>
          </li>
        ))}
      </ul>
      {currentRole() === 'manager' ? (
        <Button
          label={t('restock')}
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

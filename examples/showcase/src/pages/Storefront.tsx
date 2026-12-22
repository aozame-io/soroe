import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { CoffeeCard } from '../components/CoffeeCard';
import { ROASTS, type Coffee, type Roast } from '../lib/shop';

export type StorefrontProps = { coffees: Coffee[]; onAdd?: (id: Coffee['id']) => void };

/** The shop's first page: filter the coffees, add them to the cart. */
export function Storefront({ coffees, onAdd }: StorefrontProps) {
  const { t } = useTranslation();
  const [roast, setRoast] = useState<Roast | 'all'>('all');
  const [inCart, setInCart] = useState(0);
  return (
    <div className="shop">
      <header className="shop__bar">
        <strong>{t('shop')}</strong>
        <span role="status">{`${t('cart')} (${String(inCart)})`}</span>
      </header>
      <main>
        <div className="shop__hero">
          <h1>{t('headline')}</h1>
          <div>
            <p>{t('lead')}</p>
            <div className="shop__filter" role="group" aria-label={t('filter')}>
              {(['all', ...ROASTS] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  className="button button--small"
                  aria-pressed={roast === value}
                  onClick={() => {
                    setRoast(value);
                  }}
                >
                  {t(value)}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="shop__grid">
          {coffees
            .filter((coffee) => roast === 'all' || coffee.roast === roast)
            .map((coffee) => (
              <CoffeeCard
                key={coffee.id}
                coffee={coffee}
                onAdd={(id) => {
                  setInCart((n) => n + 1);
                  onAdd?.(id);
                }}
              />
            ))}
        </div>
      </main>
    </div>
  );
}

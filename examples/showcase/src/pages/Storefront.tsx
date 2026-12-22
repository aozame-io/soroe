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
        <strong className="shop__name">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <ellipse
              cx="12"
              cy="12"
              rx="8"
              ry="11"
              fill="currentColor"
              transform="rotate(35 12 12)"
            />
            <path d="M18 4C9 8 15 16 6 20" fill="none" stroke="var(--page)" strokeWidth="2.4" />
          </svg>
          {t('shop')}
        </strong>
        <span className="shop__cart" role="status">{`${t('cart')} (${String(inCart)})`}</span>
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

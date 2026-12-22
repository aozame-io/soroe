import { useTranslation } from 'react-i18next';

import { money, type Coffee } from '../lib/shop';
import { Button } from './Button';
import { CoffeeBag } from './CoffeeBag';

export type CoffeeCardProps = { coffee: Coffee; onAdd?: (id: Coffee['id']) => void };

/** One coffee in the shop, in the language of the Locale menu. */
export function CoffeeCard({ coffee, onAdd }: CoffeeCardProps) {
  const { t, i18n } = useTranslation();
  const soldOut = coffee.stock === 0;
  return (
    <article className="card" aria-label={t(coffee.id)}>
      <CoffeeBag color={coffee.color} />
      <h2>{t(coffee.id)}</h2>
      <p className="card__meta">
        <span>{t(coffee.roast)}</span>
        <strong>{money(coffee.price, i18n.language)}</strong>
      </p>
      <Button
        label={soldOut ? t('soldOut') : t('add')}
        variant="primary"
        disabled={soldOut}
        onClick={() => onAdd?.(coffee.id)}
      />
    </article>
  );
}

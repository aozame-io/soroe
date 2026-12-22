import { useTranslation } from 'react-i18next';

import { money, ROASTS, type Coffee } from '../lib/shop';
import { Button } from './Button';
import { CoffeeBag } from './CoffeeBag';

export type CoffeeCardProps = { coffee: Coffee; onAdd?: (id: Coffee['id']) => void };

/** One coffee in the shop, in the language of the Locale menu. */
export function CoffeeCard({ coffee, onAdd }: CoffeeCardProps) {
  const { t, i18n } = useTranslation();
  const soldOut = coffee.stock === 0;
  return (
    <article className="card" aria-label={t(coffee.id)}>
      <div className="card__picture">
        <CoffeeBag art={coffee.id} color={coffee.color} />
        <p className="card__roast" data-roast={coffee.roast}>
          {ROASTS.map((roast) => (
            <i key={roast} />
          ))}
          {t(coffee.roast)}
        </p>
      </div>
      <h2>{t(coffee.id)}</h2>
      <p className="card__notes">{t(`${coffee.id}Notes`)}</p>
      <div className="card__buy">
        <strong>{money(coffee.price, i18n.language)}</strong>
        <Button
          label={soldOut ? t('soldOut') : t('add')}
          variant="primary"
          size="small"
          disabled={soldOut}
          onClick={() => onAdd?.(coffee.id)}
        />
      </div>
    </article>
  );
}

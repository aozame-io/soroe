/** @jsxImportSource #jsx */
import { Heading, Muted } from '@soroe/ui/preact';

import s from './deviceFrame.module.css';

const COFFEES = [
  { name: 'House blend', price: '$12', hue: 60 },
  { name: 'Dark roast', price: '$14', hue: 25 },
  { name: 'Decaf', price: '$13', hue: 140 },
  { name: 'Reserve', price: '$18', hue: 300 },
];

/** What the app looks like on the screen of a device: more columns where the screen is wider. */
export function ShopScreen() {
  return (
    <div className={s['shop']}>
      <Heading level={2}>Coffee shop</Heading>
      <Muted>Roasted this morning</Muted>
      <div className={s['shelf']}>
        {COFFEES.map(({ name, price, hue }) => (
          <div
            key={name}
            className={s['bag']}
            style={{
              background: `light-dark(oklch(90% 0.07 ${String(hue)}), oklch(35% 0.07 ${String(hue)}))`,
            }}
          >
            <strong>{name}</strong>
            {price}
          </div>
        ))}
      </div>
    </div>
  );
}

import type { ReactNode } from 'react';

import type { Coffee } from '../lib/shop';

export type CoffeeBagProps = {
  /** Which picture is on the label */
  art: Coffee['id'];
  /** Color of the bag */
  color: string;
};

/** The label's picture, in the accent color, 60 wide */
const LABELS: Record<Coffee['id'], ReactNode> = {
  sunrise: <path d="M12 34a18 18 0 0 1 36 0zM4 42h52M14 50h32M30 4v6M8 14l4 4M52 14l-4 4" />,
  harbor: (
    <path d="M4 22q6.5-8 13 0t13 0t13 0t13 0M4 34q6.5-8 13 0t13 0t13 0t13 0M4 46q6.5-8 13 0t13 0t13 0t13 0" />
  ),
  midnight: <path d="M36 8a22 22 0 1 0 16 32a19 19 0 0 1-16-32z" />,
  meadow: <path d="M12 48Q8 12 50 10Q52 50 16 46M8 54Q20 34 38 24" />,
};

/** A bag of coffee. The darker the roast, the darker the bag. */
export function CoffeeBag({ art, color }: CoffeeBagProps) {
  return (
    <svg className="bag" viewBox="0 0 200 180" aria-hidden="true">
      <path d="M58 22h84l8 134q0 8-8 8H58q-8 0-8-8z" fill={color} />
      <path d="M58 22h84l1 14H57z" opacity="0.14" />
      <rect x="64" y="60" width="72" height="80" rx="4" fill="#fff" />
      <g className="bag__label" transform="translate(70 71)">
        {LABELS[art]}
      </g>
    </svg>
  );
}

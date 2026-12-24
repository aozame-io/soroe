/** @jsxImportSource #jsx */
import { Button } from '@soroe/ui/preact';

import { useLayoutEffect, useRef, useState, type ReactElement } from '#jsx';

import { Bank, Club, Concert, type Shown } from './samples';

import s from './cards.module.css';

const CARDS: readonly { name: string; Card: (shown: Shown) => ReactElement }[] = [
  { name: 'Northlight Bank', Card: Bank },
  { name: 'Harbor Climbing', Card: Club },
  { name: 'Northern Lights Live', Card: Concert },
];

/** Cards in a pocket: pressed, one comes out, and can be turned in the hand. */
export function Wallet() {
  const [out, setOut] = useState<string | undefined>(undefined);
  const walletRef = useRef<HTMLDivElement>(null);
  const cameFromRef = useRef<string>(undefined);
  // The focus goes with the card, and back to where it was in the pocket
  useLayoutEffect(() => {
    if (out === undefined && cameFromRef.current === undefined) return;
    const at = out === undefined ? `[data-name="${cameFromRef.current ?? ''}"]` : '[data-back]';
    walletRef.current?.querySelector<HTMLElement>(at)?.focus({ preventScroll: true });
    cameFromRef.current = out;
  }, [out]);
  const chosen = CARDS.find(({ name }) => name === out);
  return (
    <div className={s['wallet']} ref={walletRef}>
      {chosen === undefined ? (
        <ul className={s['pile']}>
          {CARDS.map(({ name, Card }) => (
            <li key={name}>
              <Card still />
              {/* Beside the card, not around it: what is on the card stays text that can be read */}
              <button
                type="button"
                className={s['pocket']}
                data-name={name}
                aria-label={name}
                onClick={() => setOut(name)}
              />
            </li>
          ))}
        </ul>
      ) : (
        <div className={s['stage']}>
          <chosen.Card appears />
          <Button data-back onClick={() => setOut(undefined)}>
            Back to the wallet
          </Button>
        </div>
      )}
    </div>
  );
}

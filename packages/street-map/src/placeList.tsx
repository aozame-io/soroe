/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useMemo, useState, type ReactNode } from '#jsx';
import { Button } from '#soroe-ui';

import type { MapLocation, MapPin } from './mapTypes';
import { metersBetween } from './point';
import { distanceOf, type MapWords } from './words';

import s from './map.module.css';

/** So many are drawn at a time: a list of thousands would hold the page up. */
const STEP = 50;

export type PlaceListProps = {
  pins: readonly MapPin[];
  /** Only these, by their place in `pins`. Left out, all. */
  members?: readonly number[];
  /** The nearest first, with how far it is. */
  location: MapLocation | undefined;
  words: MapWords;
  locale: string;
  open: number | undefined;
  onPick: (index: number) => void;
  /** Drawn under the chosen one, where there is no map to show it on. */
  details?: (pin: MapPin) => ReactNode;
};

/** The pins as a list: the way to them for who does not see the map. */
export function PlaceList(props: PlaceListProps) {
  const { pins, members, location, words, locale, open, onPick, details } = props;
  const [shown, setShown] = useState(STEP);
  const rows = useMemo(() => {
    const all = (members ?? pins.map((_, index) => index)).flatMap((index) => {
      const pin = pins[index];
      if (pin === undefined) return [];
      return [{ index, pin, away: location && metersBetween(location, pin) }];
    });
    return location === undefined ? all : all.toSorted((a, b) => (a.away ?? 0) - (b.away ?? 0));
  }, [pins, members, location]);
  const left = rows.length - shown;
  return (
    <>
      {/* oxlint-disable-next-line jsx-a11y/no-redundant-roles -- Safari does not call a list without marks a list */}
      <ul className={s['list']} role="list">
        {rows.slice(0, shown).map(({ index, pin, away }) => {
          const isOpen = open === index;
          return (
            <li key={index}>
              <button
                type="button"
                className={s['row']}
                aria-current={isOpen && details === undefined ? 'true' : undefined}
                aria-expanded={details === undefined ? undefined : isOpen ? 'true' : 'false'}
                onClick={() => onPick(index)}
              >
                <span>{pin.title}</span>
                {away === undefined ? null : (
                  <span className={s['away']}>{distanceOf(away, locale)}</span>
                )}
              </button>
              {isOpen && details !== undefined ? details(pin) : null}
            </li>
          );
        })}
      </ul>
      {left > 0 ? (
        <Button quiet onClick={() => setShown(shown + STEP)}>
          {words.more(Math.min(STEP, left))}
        </Button>
      ) : null}
    </>
  );
}

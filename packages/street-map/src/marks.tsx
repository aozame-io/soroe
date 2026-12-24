/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
/** What lies over the map: the pins, those that are one for now, and where the person is. */
import { useState } from '#jsx';

import { cx, styleOf } from './cx';
import type { PinGroup } from './groups';
import type { KeyEvent, MapLocation, MapPin } from './mapTypes';
import { atOf, circleSize, translateOf } from './placing';
import { worldOf } from './point';
import type { StageState } from './stageTypes';
import { distanceOf, type MapWords } from './words';

import s from './map.module.css';

type PinMarkProps = {
  pin: MapPin;
  index: number;
  state: StageState;
  open: boolean;
  stop: boolean;
  onFocus: () => void;
  onPress: () => void;
};

export function PinMark({ pin, index, state, open, stop, onFocus, onPress }: PinMarkProps) {
  const at = worldOf(pin);
  return (
    <button
      type="button"
      className={cx(s['pin'], open && s['is-open'])}
      style={styleOf({
        translate: translateOf(at, state),
        ...(pin.color === undefined ? {} : { '--pin': pin.color }),
      })}
      data-at={atOf(at)}
      data-pin={index}
      aria-label={pin.title}
      title={pin.title}
      aria-expanded={open ? 'true' : 'false'}
      tabIndex={stop ? 0 : -1}
      onFocus={onFocus}
      onClick={onPress}
    >
      <svg className={s['drop']} viewBox="0 0 24 32" aria-hidden="true">
        <path d="M12 31C12 31 23 19.5 23 12A11 11 0 0 0 1 12C1 19.5 12 31 12 31Z" />
        <circle cx="12" cy="12" r="4" />
      </svg>
    </button>
  );
}

const STEPS: Readonly<Record<string, 1 | -1>> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};

/** The arrow keys go from one mark to the next, round and round. */
const step = (event: KeyEvent): void => {
  const by = STEPS[event.key];
  const { target } = event;
  if (by === undefined || !(target instanceof HTMLElement)) return;
  const marks = [
    ...(target.closest('[role="group"]')?.querySelectorAll<HTMLElement>('[data-pin]') ?? []),
  ];
  const next = marks[(marks.indexOf(target) + by + marks.length) % marks.length];
  event.preventDefault();
  next?.focus();
};

export type PinMarksProps = {
  pins: readonly MapPin[];
  state: StageState;
  words: MapWords;
  /** The pin whose bubble is open, by its place in the list. */
  open: number | undefined;
  onPin: (index: number) => void;
  onGroup: (group: PinGroup) => void;
};

/** All of them are one stop of the Tab key; the arrow keys go from one to the next. */
export function PinMarks({ pins, state, words, open, onPin, onGroup }: PinMarksProps) {
  const [chosen, setChosen] = useState('');
  const { groups } = state;
  const stop = groups.some(({ key }) => key === chosen) ? chosen : groups[0]?.key;
  if (groups.length === 0) return null;
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- the arrow keys go between the pins in it, which take the focus
    <div className={s['pins']} role="group" aria-label={words.pins} onKeyDown={step}>
      {groups.map((group) => {
        const [first = 0] = group.members;
        const pin = pins[first];
        if (pin === undefined) return null;
        const focus = (): void => setChosen(group.key);
        if (group.members.length === 1)
          return (
            <PinMark
              key={group.key}
              pin={pin}
              index={first}
              state={state}
              open={open === first}
              stop={stop === group.key}
              onFocus={focus}
              onPress={() => onPin(first)}
            />
          );
        const count = group.members.length;
        // The name holds what is drawn, so that a person who speaks to the computer can press it by what they see
        const drawn = count > 999 ? '999+' : `${count}`;
        const name = count > 999 ? `${drawn} (${words.group(count)})` : words.group(count);
        return (
          <button
            key={group.key}
            type="button"
            className={s['group']}
            style={styleOf({ translate: translateOf(group.at, state) })}
            data-at={atOf(group.at)}
            data-pin={first}
            aria-label={name}
            title={name}
            tabIndex={stop === group.key ? 0 : -1}
            onFocus={focus}
            onClick={() => onGroup(group)}
          >
            <span>{drawn}</span>
          </button>
        );
      })}
    </div>
  );
}

export type HereProps = {
  location: MapLocation;
  state: StageState;
  words: MapWords;
  locale: string;
};

/** Where the person is, in a circle as wide as it is uncertain. */
export function Here({ location, state, words, locale }: HereProps) {
  const at = worldOf(location);
  const { accuracy } = location;
  const isKnown = accuracy !== undefined && Number.isFinite(accuracy) && accuracy > 0;
  const wide = isKnown ? circleSize(accuracy, location, state.view, state.size) : 0;
  return (
    <div
      className={s['here']}
      style={styleOf({ translate: translateOf(at, state), '--wide': `${wide}px` })}
      data-at={atOf(at)}
      data-meters={isKnown ? accuracy : undefined}
      role="img"
      aria-label={isKnown ? words.hereWithin(distanceOf(accuracy, locale)) : words.here}
    />
  );
}

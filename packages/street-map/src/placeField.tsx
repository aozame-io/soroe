/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { SearchIcon } from '#icons';
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from '#jsx';
import { Button, TextField, useLocale } from '#soroe-ui';

import { readPoint, writePoint } from './coordinates';
import { MapCore } from './mapCore';
import type { StreetMapProps } from './mapTypes';
import { isPoint, type GeoPoint } from './point';
import { STREET } from './stage';
import type { Stage } from './stageTypes';
import { usePlaceSearch, type FoundPlace, type PlaceSearch } from './usePlaceSearch';
import { wordsOf } from './words';

import s from './placeField.module.css';

export type PlaceFieldProps = Pick<
  StreetMapProps,
  | 'actions'
  | 'center'
  | 'className'
  | 'darkMap'
  | 'engine'
  | 'locale'
  | 'location'
  | 'map'
  | 'maxZoom'
  | 'minZoom'
  | 'onError'
  | 'polite'
  | 'words'
  | 'worker'
  | 'zoom'
> & {
  /** What the place is for, such as `Delivery address`: the name of the field. */
  label: string;
  /** The chosen place; `null` for none. Left out, the field keeps it. */
  value?: GeoPoint | null;
  /** The place at the start, where the field keeps it. */
  defaultValue?: GeoPoint;
  /** A place was chosen, or `null` when it was taken away. `found` is the result of the search it came from. */
  onChange?: (value: GeoPoint | null, found?: FoundPlace) => void;
  /**
   * Finds places by an address or a name. The app asks a service for them, as this package knows none. Left
   * out, there is no search. It is called when the person asks for it, not while they write.
   */
  search?: PlaceSearch;
  /** The name of the value in a form: it is sent as `35.6812, 139.7671`. */
  name?: string;
  /** What to do, before the person gets it wrong. */
  hint?: ReactNode;
  /** Why the place cannot be used, and what to do. */
  error?: ReactNode;
};

/** What the map in the field takes as it is: what the field alone knows of is left out. */
function lookOf(props: PlaceFieldProps) {
  const { value: _v, defaultValue: _d, onChange: _c, search: _s, ...rest } = props;
  const { label: _l, name: _n, hint: _h, error: _e, ...look } = rest;
  return look;
}

/** What is used of an event, which each framework types in its own way. */
type FieldEvent = { currentTarget: EventTarget | null };
type SearchKey = {
  key: string;
  preventDefault: () => void;
  /** React keeps the event of the browser here. */
  nativeEvent?: unknown;
};

const textOf = ({ currentTarget }: FieldEvent): string =>
  currentTarget instanceof HTMLInputElement ? currentTarget.value : '';

/** The Enter that ends the choice of Japanese or Chinese characters does not start the search. */
const isComposing = (event: SearchKey): boolean => {
  const own = event.nativeEvent ?? event;
  if (!(own instanceof KeyboardEvent)) return false;
  // Safari has ended the choice already when it tells of this Enter: only the number says so there
  const key: { isComposing: boolean; keyCode: number } = own;
  return key.isComposing || key.keyCode === 229;
};

/**
 * Asks for a place: press the map, search for an address, or write the latitude and the longitude. Each
 * way works without the others, so nobody has to see the map or to use a pointer.
 */
export function PlaceField(props: PlaceFieldProps) {
  const { label, value, defaultValue, onChange, search, name, hint, error } = props;
  const { center, zoom } = props;
  const locale = useLocale(props.locale);
  const words = wordsOf(locale, props.words);
  const [own, setOwn] = useState<GeoPoint | null>(defaultValue ?? null);
  const given = value === undefined ? own : value;
  const point = given !== null && isPoint(given) ? given : null;
  /** Where the map opens. After that a new place moves it only when it did not come from the map. */
  const { current: start } = useRef(point);
  const written = point === null ? '' : writePoint(point);
  /** What is being written, until it is a place. */
  const [draft, setDraft] = useState<string | undefined>(undefined);
  const [shownWrong, setShownWrong] = useState(false);
  const [query, setQuery] = useState('');
  const found = usePlaceSearch(search);
  const stageRef = useRef<Stage | undefined>(undefined);
  /** The place the map knows of: one that came from it needs no move. */
  const seenRef = useRef(written);
  const id = useId();

  const choose = (next: GeoPoint | null, from?: FoundPlace): void => {
    setDraft(undefined);
    setOwn(next);
    if (from === undefined) onChange?.(next);
    else onChange?.(next, from);
  };
  const goTo = (to: GeoPoint): void => {
    seenRef.current = writePoint(to);
    stageRef.current?.goTo(to, Math.max(STREET, stageRef.current.now().zoom));
  };
  // Another place from the app, such as where the person is: the map goes there
  useEffect(() => {
    if (seenRef.current === written) return;
    seenRef.current = written;
    const next = readPoint(written);
    if (next !== undefined)
      stageRef.current?.goTo(next, Math.max(STREET, stageRef.current.now().zoom));
  }, [written]);

  const isWrong = draft !== undefined && draft.trim() !== '' && readPoint(draft) === undefined;
  /** Takes what was written, once it is done: half a number is a place as well, but not the one meant. */
  const take = (): void => {
    if (draft === undefined) return;
    setShownWrong(isWrong);
    if (isWrong) return;
    const next = readPoint(draft) ?? null;
    if (next !== null) goTo(next);
    if ((next === null ? '' : writePoint(next)) === written) setDraft(undefined);
    else choose(next);
  };
  const ask = (): void => {
    void found.run(query, stageRef.current?.now().center);
  };
  const pick = (place: FoundPlace): void => {
    const next = { latitude: place.latitude, longitude: place.longitude };
    found.clear();
    setQuery(place.title);
    goTo(next);
    choose(next, place);
  };

  const [latitude, longitude] = [point?.latitude, point?.longitude];
  const pins = useMemo(
    () =>
      latitude === undefined || longitude === undefined
        ? []
        : [{ id: 'chosen', title: words.chosen, latitude, longitude }],
    [latitude, longitude, words.chosen],
  );
  const says = {
    idle: '',
    searching: words.searching,
    failed: words.searchFailed,
    done: found.found.length === 0 ? words.foundNothing : words.found(found.found.length),
  }[found.status];
  const hasError = error !== undefined && error !== null && error !== false && error !== '';

  return (
    <div
      className={s['field']}
      role="group"
      aria-labelledby={`${id}-label`}
      aria-describedby={`${id}-hint ${id}-error`}
    >
      <span className={s['label']} id={`${id}-label`}>
        {label}
      </span>
      <p className={s['hint']} id={`${id}-hint`}>
        {hint ?? words.press}
      </p>
      {search === undefined ? null : (
        <div className={s['search']}>
          <TextField
            className={s['query']}
            type="search"
            aria-label={words.searchField}
            placeholder={words.searchField}
            autoComplete="off"
            value={query}
            onInput={(event: FieldEvent) => setQuery(textOf(event))}
            onKeyDown={(event: SearchKey) => {
              if (event.key !== 'Enter' || isComposing(event)) return;
              // Not the form around it
              event.preventDefault();
              ask();
            }}
          />
          <Button busy={found.status === 'searching'} onClick={ask}>
            <SearchIcon />
            {words.search}
          </Button>
        </div>
      )}
      {search === undefined ? null : (
        <p className={s['says']} role="status">
          {says}
        </p>
      )}
      {found.found.length === 0 ? null : (
        // oxlint-disable-next-line jsx-a11y/no-redundant-roles -- Safari does not call a list without marks a list
        <ul className={s['results']} role="list">
          {found.found.map((place) => (
            <li key={`${place.title} ${writePoint(place)}`}>
              <button type="button" className={s['result']} onClick={() => pick(place)}>
                {place.title}
              </button>
            </li>
          ))}
        </ul>
      )}
      <MapCore
        {...lookOf(props)}
        className={props.className ?? s['map']}
        center={center ?? start ?? undefined}
        zoom={zoom ?? (start === null ? undefined : STREET)}
        pins={pins}
        selected={null}
        list={false}
        pressKeys={words.pressKeys}
        stageRef={stageRef}
        onPress={(next) => {
          seenRef.current = writePoint(next);
          choose(readPoint(writePoint(next)) ?? next);
        }}
      />
      <div className={s['numbers']}>
        <label className={s['coordinates']} htmlFor={`${id}-numbers`}>
          {words.coordinates}
        </label>
        <TextField
          id={`${id}-numbers`}
          className={s['pair']}
          inputMode="text"
          autoComplete="off"
          placeholder="35.6812, 139.7671"
          value={draft ?? written}
          invalid={hasError || (isWrong && shownWrong)}
          aria-describedby={`${id}-wrong`}
          onInput={(event: FieldEvent) => {
            setShownWrong(false);
            setDraft(textOf(event));
          }}
          onKeyDown={(event: SearchKey) => {
            if (event.key !== 'Enter' || draft === undefined || isComposing(event)) return;
            // Takes the numbers first; the next one sends the form
            event.preventDefault();
            take();
          }}
          onBlur={take}
        />
        {point === null ? null : (
          <Button quiet onClick={() => choose(null)}>
            {words.clear}
          </Button>
        )}
      </div>
      <p className={s['wrong']} id={`${id}-wrong`} aria-live="polite">
        {isWrong && shownWrong ? words.wrongCoordinates : null}
      </p>
      <div className={s['wrong']} id={`${id}-error`} aria-live="polite">
        {error}
      </div>
      {name === undefined ? null : <input type="hidden" name={name} value={written} />}
    </div>
  );
}
